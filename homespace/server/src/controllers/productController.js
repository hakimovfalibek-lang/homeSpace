import { prisma } from "../prisma.js";
import { getPagination, buildMeta } from "../utils/pagination.js";
import { uniqueProductSlug } from "../utils/slugify.js";
import { toNumber, discountPercent } from "../utils/pricing.js";
import { notFoundErr, forbidden } from "../middleware/errorHandler.js";

const PRODUCT_INCLUDE = {
  category: { select: { id: true, name: true, slug: true, image: true } },
  seller: { select: { id: true, storeName: true, location: true } },
};

export function serializeProduct(p) {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: toNumber(p.price),
    oldPrice: toNumber(p.oldPrice),
    discount: p.discount ?? discountPercent(p.price, p.oldPrice),
    rating: toNumber(p.rating),
    stock: p.stock,
    location: p.location,
    images: p.images,
    featured: p.featured,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    categoryId: p.categoryId,
    category: p.category || null,
    seller: p.seller || null,
  };
}

export async function listProducts(req, res, next) {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const and = [];

    if (req.query.search) {
      const q = req.query.search.trim();
      and.push({
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
          { seller: { storeName: { contains: q, mode: "insensitive" } } },
        ],
      });
    }
    if (req.query.category) {
      const category = await prisma.category.findFirst({
        where: { OR: [{ slug: req.query.category }, { id: req.query.category }] },
      });
      if (!category)
        return res.json({ success: true, data: { products: [], pagination: buildMeta(0, page, limit) } });
      and.push({ categoryId: category.id });
    }
    if (req.query.minPrice !== undefined && req.query.minPrice !== "")
      and.push({ price: { gte: Number(req.query.minPrice) } });
    if (req.query.maxPrice !== undefined && req.query.maxPrice !== "")
      and.push({ price: { lte: Number(req.query.maxPrice) } });
    if (req.query.rating) and.push({ rating: { gte: Number(req.query.rating) } });
    if (req.query.seller) and.push({ sellerId: req.query.seller });
    if (req.query.featured === "true") and.push({ featured: true });
    if (req.query.exclude) and.push({ id: { not: req.query.exclude } });

    const where = and.length ? { AND: and } : {};

    const orderBy = (() => {
      switch (req.query.sort) {
        case "price_asc": return { price: "asc" };
        case "price_desc": return { price: "desc" };
        case "rating": return { rating: "desc" };
        case "oldest": return { createdAt: "asc" };
        case "featured": return [{ featured: "desc" }, { rating: "desc" }];
        case "newest":
        default: return { createdAt: "desc" };
      }
    })();

    const [products, total] = await Promise.all([
      prisma.product.findMany({ where, include: PRODUCT_INCLUDE, orderBy, skip, take }),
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

export async function getProduct(req, res, next) {
  try {
    const product = await prisma.product.findFirst({
      where: { OR: [{ id: req.params.id }, { slug: req.params.id }] },
      include: PRODUCT_INCLUDE,
    });
    if (!product) throw notFoundErr("Product not found");
    res.json({ success: true, data: { product: serializeProduct(product) } });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req, res, next) {
  try {
    const sellerId = req.user.seller?.id;
    if (!sellerId) throw forbidden("Seller profile not found");
    const b = req.body;
    const discount = discountPercent(b.price, b.oldPrice ?? null);
    const product = await prisma.product.create({
      data: {
        name: b.name,
        slug: await uniqueProductSlug(b.name),
        description: b.description || "",
        price: b.price,
        oldPrice: b.oldPrice ?? null,
        discount,
        stock: b.stock ?? 0,
        location: b.location || req.user.seller.location || "",
        images: b.images || [],
        featured: Boolean(b.featured),
        categoryId: b.categoryId,
        sellerId,
      },
      include: PRODUCT_INCLUDE,
    });
    res.status(201).json({ success: true, data: { product: serializeProduct(product) } });
  } catch (err) {
    next(err);
  }
}

async function assertOwnership(user, product) {
  if (user.role === "ADMIN") return;
  if (product.sellerId !== user.seller?.id)
    throw forbidden("You can only modify your own products");
}

export async function updateProduct(req, res, next) {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) throw notFoundErr("Product not found");
    await assertOwnership(req.user, product);

    const b = req.body;
    const data = {};
    if (b.name !== undefined) {
      data.name = b.name;
      data.slug = await uniqueProductSlug(b.name, product.id);
    }
    for (const k of ["description", "stock", "location", "images", "featured", "categoryId"])
      if (b[k] !== undefined) data[k] = b[k];
    if (b.price !== undefined) data.price = b.price;
    if (b.oldPrice !== undefined) data.oldPrice = b.oldPrice ?? null;
    const price = data.price ?? product.price;
    const oldPrice = b.oldPrice !== undefined ? data.oldPrice : product.oldPrice;
    data.discount = discountPercent(price, oldPrice);

    const updated = await prisma.product.update({
      where: { id: product.id },
      data,
      include: PRODUCT_INCLUDE,
    });
    res.json({ success: true, data: { product: serializeProduct(updated) } });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) throw notFoundErr("Product not found");
    await assertOwnership(req.user, product);
    await prisma.product.delete({ where: { id: product.id } });
    res.json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
}
