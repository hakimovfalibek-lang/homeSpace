import { prisma } from "../prisma.js";
import { getOrCreateCart } from "./cartController.js";
import { toNumber, round2, deliveryFeeFor } from "../utils/pricing.js";
import { conflict, notFoundErr, forbidden, unprocessable } from "../middleware/errorHandler.js";

const VALID_STATUSES = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

const ORDER_INCLUDE = { items: true };

function serializeOrder(o, { includeCustomer = false } = {}) {
  return {
    id: o.id,
    code: o.code,
    userId: o.userId,
    items: o.items.map((i) => ({
      id: i.id,
      productId: i.productId,
      sellerId: i.sellerId,
      name: i.name,
      price: toNumber(i.price),
      image: i.image,
      quantity: i.quantity,
    })),
    subtotal: toNumber(o.subtotal),
    deliveryFee: toNumber(o.deliveryFee),
    total: toNumber(o.total),
    fullName: o.fullName,
    phone: o.phone,
    city: o.city,
    address: o.address,
    notes: o.notes,
    paymentMethod: o.paymentMethod,
    status: o.status,
    paymentStatus: o.paymentStatus,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    ...(includeCustomer && {
      customer: o.user ? { id: o.user.id, name: o.user.name, email: o.user.email } : null,
    }),
  };
}

/**
 * Checkout — a single Prisma transaction:
 * verify products → verify stock → read REAL prices → compute totals →
 * create order + items → decrement stock (guarded) → clear cart.
 * Client-supplied prices are ignored entirely.
 */
export async function createOrder(req, res, next) {
  try {
    const { shipping } = req.body;
    const cart = await getOrCreateCart(req.user.id);
    if (cart.items.length === 0) throw conflict("Your cart is empty");

    const order = await prisma.$transaction(async (tx) => {
      const lines = [];
      for (const item of cart.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product) throw conflict("A product in your cart is no longer available");
        if (product.stock < item.quantity)
          throw conflict(`"${product.name}" has only ${product.stock} left in stock`);
        lines.push({
          productId: product.id,
          sellerId: product.sellerId,
          name: product.name,
          price: product.price, // price of record — from the database
          image: product.images[0] || "",
          quantity: item.quantity,
        });
      }

      // Guarded stock decrement — fails the whole transaction on any race.
      for (const line of lines) {
        const updated = await tx.product.updateMany({
          where: { id: line.productId, stock: { gte: line.quantity } },
          data: { stock: { decrement: line.quantity } },
        });
        if (updated.count === 0) throw conflict(`"${line.name}" just sold out — please review your cart`);
      }

      const subtotal = round2(lines.reduce((s, l) => s + toNumber(l.price) * l.quantity, 0));
      const delivery = deliveryFeeFor(subtotal);

      const created = await tx.order.create({
        data: {
          code: `HS-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 36).toString(36).toUpperCase()}`,
          userId: req.user.id,
          subtotal,
          deliveryFee: delivery,
          total: round2(subtotal + delivery),
          fullName: shipping.fullName,
          phone: shipping.phone,
          city: shipping.city,
          address: shipping.address,
          notes: shipping.notes || "",
          paymentMethod: "COD",
          status: "PENDING",
          paymentStatus: "PENDING",
          items: { create: lines },
        },
        include: ORDER_INCLUDE,
      });

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    });

    res.status(201).json({ success: true, data: { order: serializeOrder(order) } });
  } catch (err) {
    next(err);
  }
}

export async function listMyOrders(req, res, next) {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: { orders: orders.map((o) => serializeOrder(o)) } });
  } catch (err) {
    next(err);
  }
}

export async function getOrder(req, res, next) {
  try {
    const order = await prisma.order.findFirst({
      where: { OR: [{ id: req.params.id }, { code: req.params.id }] },
      include: { ...ORDER_INCLUDE, user: { select: { id: true, name: true, email: true } } },
    });
    if (!order) throw notFoundErr("Order not found");
    const involved =
      order.userId === req.user.id ||
      req.user.role === "ADMIN" ||
      (req.user.role === "SELLER" && order.items.some((i) => i.sellerId === req.user.seller?.id));
    if (!involved) throw forbidden("You don't have permission to view this order");
    res.json({ success: true, data: { order: serializeOrder(order, { includeCustomer: req.user.role !== "CUSTOMER" }) } });
  } catch (err) {
    next(err);
  }
}

/** Admin or the involved seller can move an order through its lifecycle. */
export async function updateOrderStatus(req, res, next) {
  try {
    const status = String(req.body?.status || "").toUpperCase();
    if (!VALID_STATUSES.includes(status)) throw unprocessable("Invalid order status");

    const order = await prisma.order.findUnique({ where: { id: req.params.id }, include: ORDER_INCLUDE });
    if (!order) throw notFoundErr("Order not found");
    if (req.user.role === "CUSTOMER") throw forbidden("You don't have permission to update order status");
    if (req.user.role === "SELLER" && !order.items.some((i) => i.sellerId === req.user.seller?.id))
      throw forbidden("You can only update orders that contain your products");

    const updated = await prisma.$transaction(async (tx) => {
      const wasCancelled = order.status === "CANCELLED";
      const data = { status };

      if (status === "DELIVERED" && order.paymentMethod === "COD") data.paymentStatus = "PAID";
      if (status === "CANCELLED" && !wasCancelled) {
        for (const item of order.items)
          await tx.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
      }
      if (wasCancelled && status !== "CANCELLED") {
        for (const item of order.items) {
          const p = await tx.product.findUnique({ where: { id: item.productId }, select: { stock: true } });
          if (p) await tx.product.update({ where: { id: item.productId }, data: { stock: Math.max(0, p.stock - item.quantity) } });
        }
      }
      return tx.order.update({ where: { id: order.id }, data, include: { ...ORDER_INCLUDE, user: { select: { id: true, name: true, email: true } } } });
    });

    res.json({ success: true, data: { order: serializeOrder(updated, { includeCustomer: true }) } });
  } catch (err) {
    next(err);
  }
}
