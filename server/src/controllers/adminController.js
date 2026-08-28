import { prisma } from "../prisma.js";
import { serializeProduct } from "./productController.js";
import { getPagination, buildMeta } from "../utils/pagination.js";
import { toNumber, round2 } from "../utils/pricing.js";
import { notFoundErr, conflict, unprocessable } from "../middleware/errorHandler.js";

export async function dashboard(_req, res, next) {
  try {
    const [totalUsers, totalSellers, totalProducts, totalOrders, pendingOrders, revenueAgg, recentOrders] =
      await Promise.all([
        prisma.user.count(),
        prisma.seller.count(),
        prisma.product.count(),
        prisma.order.count(),
        prisma.order.count({ where: { status: "PENDING" } }),
        prisma.order.aggregate({ _sum: { total: true }, where: { status: { not: "CANCELLED" } } }),
        prisma.order.findMany({
          take: 6,
          orderBy: { createdAt: "desc" },
          include: { items: true, user: { select: { id: true, name: true, email: true } } },
        }),
      ]);
    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalSellers,
          totalProducts,
          totalOrders,
          pendingOrders,
          revenue: round2(toNumber(revenueAgg._sum.total) || 0),
        },
        recentOrders: recentOrders.map((o) => ({
          id: o.id,
          code: o.code,
          status: o.status,
          total: toNumber(o.total),
          createdAt: o.createdAt,
          fullName: o.fullName,
          customer: o.user ? { name: o.user.name } : null,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const where = req.query.search
      ? {
          OR: [
            { name: { contains: req.query.search, mode: "insensitive" } },
            { email: { contains: req.query.search, mode: "insensitive" } },
          ],
        }
      : {};
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: { id: true, name: true, email: true, role: true, createdAt: true, seller: true },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.user.count({ where }),
    ]);
    res.json({
      success: true,
      data: {
        users: users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          createdAt: u.createdAt,
          seller: u.seller ? { id: u.seller.id, storeName: u.seller.storeName } : null,
        })),
        pagination: buildMeta(total, page, limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listSellers(req, res, next) {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const [sellers, total] = await Promise.all([
      prisma.seller.findMany({
        include: { user: { select: { name: true, email: true } }, _count: { select: { products: true } } },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.seller.count(),
    ]);
    res.json({
      success: true,
      data: {
        sellers: sellers.map((s) => ({
          id: s.id,
          storeName: s.storeName,
          description: s.description,
          location: s.location,
          createdAt: s.createdAt,
          ownerName: s.user?.name || "—",
          ownerEmail: s.user?.email || "—",
          productCount: s._count.products,
        })),
        pagination: buildMeta(total, page, limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listProducts(req, res, next) {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const where = req.query.search
      ? { name: { contains: req.query.search, mode: "insensitive" } }
      : {};
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true, image: true } },
          seller: { select: { id: true, storeName: true, location: true } },
        },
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

export async function listOrders(req, res, next) {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const and = [];
    if (req.query.search) {
      const q = req.query.search;
      and.push({
        OR: [
          { code: { contains: q, mode: "insensitive" } },
          { fullName: { contains: q, mode: "insensitive" } },
          { user: { email: { contains: q, mode: "insensitive" } } },
        ],
      });
    }
    if (req.query.status && req.query.status !== "ALL") and.push({ status: req.query.status });
    const where = and.length ? { AND: and } : {};
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: { items: true, user: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.order.count({ where }),
    ]);
    res.json({
      success: true,
      data: {
        orders: orders.map((o) => ({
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
          items: o.items.map((i) => ({ id: i.id, name: i.name, price: toNumber(i.price), image: i.image, quantity: i.quantity })),
        })),
        pagination: buildMeta(total, page, limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUserRole(req, res, next) {
  try {
    if (req.params.id === req.user.id) throw conflict("You cannot change your own role");
    const role = String(req.body?.role || "").toUpperCase();
    if (!["CUSTOMER", "SELLER", "ADMIN"].includes(role)) throw unprocessable("Invalid role");
    const target = await prisma.user.findUnique({ where: { id: req.params.id }, include: { seller: true } });
    if (!target) throw notFoundErr("User not found");

    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { id: target.id }, data: { role }, include: { seller: true } });
      if (role === "SELLER" && !updated.seller) {
        const seller = await tx.seller.create({
          data: { userId: updated.id, storeName: `${updated.name}'s Store` },
        });
        return { ...updated, seller };
      }
      return updated;
    });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          seller: user.seller ? { id: user.seller.id, storeName: user.seller.storeName } : null,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(req, res, next) {
  try {
    if (req.params.id === req.user.id) throw conflict("You cannot delete your own account");
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) throw notFoundErr("User not found");
    // Schema cascades handle favorites, cart, seller → products; orders keep
    // history via SetNull on userId.
    await prisma.user.delete({ where: { id: target.id } });
    res.json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
}
