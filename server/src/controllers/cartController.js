import { prisma } from "../prisma.js";
import { serializeProduct } from "./productController.js";
import { toNumber, round2, deliveryFeeFor } from "../utils/pricing.js";
import { notFoundErr, conflict, unprocessable } from "../middleware/errorHandler.js";

export async function getOrCreateCart(userId) {
  return prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
    include: { items: { include: { product: { include: { category: { select: { id: true, name: true, slug: true, image: true } }, seller: { select: { id: true, storeName: true, location: true } } } } } } },
  });
}

export function serializeCart(cart) {
  const items = cart.items
    .filter((i) => i.product)
    .map((i) => ({
      id: i.id,
      productId: i.productId,
      quantity: i.quantity,
      lineTotal: round2(toNumber(i.product.price) * i.quantity),
      product: serializeProduct(i.product),
    }));
  const subtotal = round2(items.reduce((s, i) => s + i.lineTotal, 0));
  const delivery = deliveryFeeFor(subtotal);
  return {
    id: cart.id,
    items,
    count: items.reduce((s, i) => s + i.quantity, 0),
    subtotal,
    deliveryFee: delivery,
    total: round2(subtotal + delivery),
  };
}

export async function getCart(req, res, next) {
  try {
    const cart = await getOrCreateCart(req.user.id);
    res.json({ success: true, data: { cart: serializeCart(cart) } });
  } catch (err) {
    next(err);
  }
}

export async function addItem(req, res, next) {
  try {
    const product = await prisma.product.findFirst({
      where: { OR: [{ id: req.body?.productId }, { slug: req.body?.productId }] },
    });
    if (!product) throw notFoundErr("Product not found");
    const qty = parseInt(req.body?.quantity, 10) || 1;
    if (qty < 1) throw unprocessable("Quantity must be at least 1");
    if (product.stock < 1) throw conflict("This product is out of stock");

    const cart = await getOrCreateCart(req.user.id);
    const existing = cart.items.find((i) => i.productId === product.id);
    const nextQty = (existing?.quantity || 0) + qty;
    if (nextQty > product.stock)
      throw conflict(`Only ${product.stock} in stock — you already have ${existing?.quantity || 0} in your cart`);

    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId: product.id } },
      create: { cartId: cart.id, productId: product.id, quantity: qty },
      update: { quantity: nextQty },
    });
    const fresh = await getOrCreateCart(req.user.id);
    res.status(201).json({ success: true, data: { cart: serializeCart(fresh) } });
  } catch (err) {
    next(err);
  }
}

/** Merges a guest (localStorage) cart after login — sums quantities, capped at stock. */
export async function mergeCart(req, res, next) {
  try {
    const entries = Array.isArray(req.body?.items) ? req.body.items : [];
    const cart = await getOrCreateCart(req.user.id);
    for (const entry of entries) {
      const product = await prisma.product.findUnique({ where: { id: String(entry.productId) } });
      if (!product || product.stock < 1) continue;
      const qty = Math.max(1, parseInt(entry.quantity, 10) || 1);
      const existing = cart.items.find((i) => i.productId === product.id);
      const merged = Math.min((existing?.quantity || 0) + qty, product.stock);
      await prisma.cartItem.upsert({
        where: { cartId_productId: { cartId: cart.id, productId: product.id } },
        create: { cartId: cart.id, productId: product.id, quantity: Math.min(qty, product.stock) },
        update: { quantity: merged },
      });
    }
    const fresh = await getOrCreateCart(req.user.id);
    res.json({ success: true, data: { cart: serializeCart(fresh) } });
  } catch (err) {
    next(err);
  }
}

export async function updateItem(req, res, next) {
  try {
    const item = await prisma.cartItem.findUnique({
      where: { id: req.params.id },
      include: { cart: true, product: true },
    });
    if (!item || item.cart.userId !== req.user.id) throw notFoundErr("Cart item not found");
    const qty = parseInt(req.body?.quantity, 10);
    if (!Number.isInteger(qty) || qty < 1) throw unprocessable("Quantity must be at least 1");
    if (qty > item.product.stock) throw conflict(`Only ${item.product.stock} in stock`);
    await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: qty } });
    const fresh = await getOrCreateCart(req.user.id);
    res.json({ success: true, data: { cart: serializeCart(fresh) } });
  } catch (err) {
    next(err);
  }
}

export async function removeItem(req, res, next) {
  try {
    const item = await prisma.cartItem.findUnique({ where: { id: req.params.id }, include: { cart: true } });
    if (!item || item.cart.userId !== req.user.id) throw notFoundErr("Cart item not found");
    await prisma.cartItem.delete({ where: { id: item.id } });
    const fresh = await getOrCreateCart(req.user.id);
    res.json({ success: true, data: { cart: serializeCart(fresh) } });
  } catch (err) {
    next(err);
  }
}

export async function clearCart(req, res, next) {
  try {
    const cart = await getOrCreateCart(req.user.id);
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    const fresh = await getOrCreateCart(req.user.id);
    res.json({ success: true, data: { cart: serializeCart(fresh) } });
  } catch (err) {
    next(err);
  }
}
