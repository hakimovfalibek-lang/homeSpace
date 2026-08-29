import { prisma } from "../prisma.js";
import { serializeProduct } from "./productController.js";
import { toNumber, round2 } from "../utils/pricing.js";

const PRODUCT_INCLUDE = {
  category: { select: { id: true, name: true, slug: true, image: true } },
  seller: { select: { id: true, storeName: true, location: true } },
};

/** Orders that contain at least one of the seller's items. */
async function ordersForSeller(sellerId) {
  return prisma.order.findMany({
    where: { items: { some: { sellerId } } },
    include: { items: true, user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function dashboard(req, res, next) {
  try {
    const sellerId = req.user.seller.id;
    const [totalProducts, orders, pendingOrders] = await Promise.all([
      prisma.product.count({ where: { sellerId } }),
      ordersForSeller(sellerId),
      prisma.order.count({ where: { status: "PENDING", items: { some: { sellerId } } } }),
    ]);
    const revenue = round2(
      orders
        .filter((o) => o.status !== "CANCELLED")
        .reduce(
          (sum, o) =>
            sum +
            o.items
              .filter((i) => i.sellerId === sellerId)
              .reduce((s, i) => s + toNumber(i.price) * i.quantity, 0),
          0
        )
    );
    res.json({
      success: true,
      data: { stats: { totalProducts, totalOrders: orders.length, revenue, pendingOrders } },
    });
  } catch (err) {
    next(err);
  }
}

export async function listSellerProducts(req, res, next) {
  try {
    const sellerId = req.user.seller.id;
    const where = {
      sellerId,
      ...(req.query.search ? { name: { contains: req.query.search, mode: "insensitive" } } : {}),
    };
    const [products, total] = await Promise.all([
      prisma.product.findMany({ where, include: PRODUCT_INCLUDE, orderBy: { createdAt: "desc" }, take: 48 }),
      prisma.product.count({ where }),
    ]);
    res.json({
      success: true,
      data: {
        products: products.map(serializeProduct),
        pagination: { total, page: 1, limit: 48, pages: 1 },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listSellerOrders(req, res, next) {
  try {
    const sellerId = req.user.seller.id;
    const orders = await ordersForSeller(sellerId);
    res.json({
      success: true,
      data: {
        orders: orders.map((o) => {
          const myItems = o.items
            .filter((i) => i.sellerId === sellerId)
            .map((i) => ({
              id: i.id,
              productId: i.productId,
              name: i.name,
              price: toNumber(i.price),
              image: i.image,
              quantity: i.quantity,
            }));
          return {
            id: o.id,
            code: o.code,
            status: o.status,
            paymentStatus: o.paymentStatus,
            paymentMethod: o.paymentMethod,
            subtotal: toNumber(o.subtotal),
            deliveryFee: toNumber(o.deliveryFee),
            total: toNumber(o.total),
            fullName: o.fullName,
            city: o.city,
            createdAt: o.createdAt,
            customer: o.user ? { id: o.user.id, name: o.user.name, email: o.user.email } : null,
            myItems,
            myRevenue: round2(myItems.reduce((s, i) => s + i.price * i.quantity, 0)),
          };
        }),
      },
    });
  } catch (err) {
    next(err);
  }
}
