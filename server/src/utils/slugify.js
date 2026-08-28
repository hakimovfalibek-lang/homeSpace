import { prisma } from "../prisma.js";

export function slugify(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Generates a unique product slug, appending -2, -3… on collision. */
export async function uniqueProductSlug(name, ignoreId = null) {
  const base = slugify(name) || `item-${Date.now().toString(36)}`;
  let slug = base;
  let n = 2;
  // Bounded loop — catalogs are finite.
  for (;;) {
    const existing = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!existing || existing.id === ignoreId) return slug;
    slug = `${base}-${n++}`;
  }
}

export async function uniqueCategorySlug(name) {
  const base = slugify(name) || `category-${Date.now().toString(36)}`;
  let slug = base;
  let n = 2;
  for (;;) {
    const existing = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
    if (!existing) return slug;
    slug = `${base}-${n++}`;
  }
}
