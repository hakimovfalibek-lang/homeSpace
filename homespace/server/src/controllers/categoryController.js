import { prisma } from "../prisma.js";
import { uniqueCategorySlug } from "../utils/slugify.js";
import { notFoundErr, conflict, unprocessable } from "../middleware/errorHandler.js";

const withCount = (c) => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  image: c.image,
  createdAt: c.createdAt,
  productCount: c._count?.products ?? 0,
});

export async function listCategories(_req, res, next) {
  try {
    const categories = await prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    });
    res.json({ success: true, data: { categories: categories.map(withCount) } });
  } catch (err) {
    next(err);
  }
}

export async function getCategory(req, res, next) {
  try {
    const category = await prisma.category.findFirst({
      where: { OR: [{ slug: req.params.slug }, { id: req.params.slug }] },
      include: { _count: { select: { products: true } } },
    });
    if (!category) throw notFoundErr("Category not found");
    res.json({ success: true, data: { category: withCount(category) } });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const name = String(req.body?.name || "").trim();
    if (name.length < 2) throw unprocessable("Category name is required");
    const dup = await prisma.category.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
    if (dup) throw conflict("This category already exists");
    const category = await prisma.category.create({
      data: { name, slug: await uniqueCategorySlug(name), image: String(req.body?.image || "").trim() },
      include: { _count: { select: { products: true } } },
    });
    res.status(201).json({ success: true, data: { category: withCount(category) } });
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const category = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!category) throw notFoundErr("Category not found");
    const data = {};
    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (name.length < 2) throw unprocessable("Category name is required");
      data.name = name;
      data.slug = await uniqueCategorySlug(name);
    }
    if (req.body.image !== undefined) data.image = String(req.body.image).trim();
    const updated = await prisma.category.update({
      where: { id: category.id },
      data,
      include: { _count: { select: { products: true } } },
    });
    res.json({ success: true, data: { category: withCount(updated) } });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { products: true } } },
    });
    if (!category) throw notFoundErr("Category not found");
    if (category._count.products > 0)
      throw conflict("This category still has products. Move or delete them first.");
    await prisma.category.delete({ where: { id: category.id } });
    res.json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
}
