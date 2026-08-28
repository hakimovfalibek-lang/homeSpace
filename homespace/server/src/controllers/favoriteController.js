import { prisma } from "../prisma.js";
import { serializeProduct } from "./productController.js";
import { notFoundErr } from "../middleware/errorHandler.js";

export async function listFavorites(req, res, next) {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user.id },
      include: {
        product: {
          include: {
            category: { select: { id: true, name: true, slug: true, image: true } },
            seller: { select: { id: true, storeName: true, location: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({
      success: true,
      data: { favorites: favorites.map((f) => ({ ...serializeProduct(f.product), favoritedAt: f.createdAt })) },
    });
  } catch (err) {
    next(err);
  }
}

export async function addFavorite(req, res, next) {
  try {
    const product = await prisma.product.findFirst({
      where: { OR: [{ id: req.params.productId }, { slug: req.params.productId }] },
    });
    if (!product) throw notFoundErr("Product not found");
    await prisma.favorite.upsert({
      where: { userId_productId: { userId: req.user.id, productId: product.id } },
      create: { userId: req.user.id, productId: product.id },
      update: {},
    });
    res.status(201).json({ success: true, data: { productId: product.id } });
  } catch (err) {
    next(err);
  }
}

export async function removeFavorite(req, res, next) {
  try {
    const product = await prisma.product.findFirst({
      where: { OR: [{ id: req.params.productId }, { slug: req.params.productId }] },
    });
    await prisma.favorite.deleteMany({
      where: { userId: req.user.id, productId: product?.id || req.params.productId },
    });
    res.json({ success: true, data: { productId: product?.id || req.params.productId } });
  } catch (err) {
    next(err);
  }
}
