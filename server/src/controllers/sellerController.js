import { prisma } from "../prisma.js";
import { serializeProduct } from "./productController.js";
import { getPagination, buildMeta } from "../utils/pagination.js";
import { toNumber, round2 } from "../utils/pricing.js";
import { forbidden } from "../middleware/errorHandler.js";

function requireSellerProfile(req) {
  if (!req.user.seller?.id) throw forbidden("Seller profile not found");
  return req.user.seller.id;
}

const orderSelect = {
  include: {
    items: true,
    user: { select: { id: true, name: true, email: true } },
  },
};

export async function dashboard(req, res, next) {
  try {
    const sellerId = requireSellerProfile(req);
    const [totalProducts, myOrders, pendingOrders] = await Promise.all([
      prisma.product.count({ where: { sellerId } }),
      prisma.order.findMany({ where: { items: { some: { sellerId } } }, include: { items: true } }),
      prisma.order.count({ where: { status: "PENDING", items: { some: { sellerId } } } }),
    ]);
    const revenue = myOrders
      .filter((o) => o.status !== "CANCELLED")
      .reduce(
        (sum, o) =>
          sum + o.items.filter((i) => i.sellerId === sellerId).reduce((s, i) => s + toNumber(i.price) * i.quantity, 0),
        0
      );
    const lowStock = await prisma.product.count({ where: { sellerId, stock: { lte: 5 } } });
    res.json({
      success: true,
      data: {
        stats: { totalProducts, totalOrders: myOrders.length, revenue: round2(revenue), pendingOrders, lowStock },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listSellerProducts(req, res, next) {
  try {
    const sellerId = requireSellerProfile(req);
    const { page, limit, skip, take } = getPagination(req.query);
    const where = {
      sellerId,
      ...(req.query.search && { name: { contains: req.query.search, mode: "insensitive" } }),
    };
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: { select: { id: true, name: true, slug: true, image: true } } },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.product.count({ where }),
    ]);
    res.json({
      success: true,
      data: { products: products.map(serializeProduct), pagination: buildMeta(total, page, limit) },
    });
  } catch (err) {
    next(err);
  }
}

export async function listSellerOrders(req, res, next) {
  try {
    const sellerId = requireSellerProfile(req);
    const orders = await prisma.order.findMany({
      where: { items: { some: { sellerId } } },
      ...orderSelect,
      orderBy: { createdAt: "desc" },
    });
    res.json({
      success: true,
      data: {
        orders: orders.map((o) => {
          const myItems = o.items.filter((i) => i.sellerId === sellerId);
          return {
            id: o.id,
            code: o.code,
            status: o.status,
            paymentStatus: o.paymentStatus,
            paymentMethod: o.paymentMethod,
            total: toNumber(o.total),
            city: o.city,
            createdAt: o.createdAt,
            customer: o.user ? { id: o.user.id, name: o.user.name, email: o.user.email } : null,
            items: o.items.map((i) => ({ id: i.id, name: i.name, price: toNumber(i.price), image: i.image, quantity: i.quantity, sellerId: i.sellerId })),
            myItems: myItems.map((i) => ({ id: i.id, name: i.name, price: toNumber(i.price), image: i.image, quantity: i.quantity, sellerId: i.sellerId })),
            myRevenue: round2(myItems.reduce((s, i) => s + toNumber(i.price) * i.quantity, 0)),
          };
        }),
      },
    });
  } catch (err) {
    next(err);
  }
}
