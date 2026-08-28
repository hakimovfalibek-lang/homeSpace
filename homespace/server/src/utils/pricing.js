/**
 * Money math lives exclusively on the server — the client's prices are
 * never trusted. Prisma Decimals are converted with Number() only at the
 * serialization boundary.
 */
export const FREE_DELIVERY_THRESHOLD = 499;
export const DELIVERY_FEE = 29;

export const toNumber = (d) => (d === null || d === undefined ? null : Number(d));

export function discountPercent(price, oldPrice) {
  const p = Number(price);
  const o = Number(oldPrice);
  if (!o || o <= p) return 0;
  return Math.round((1 - p / o) * 100);
}

export function deliveryFeeFor(subtotal) {
  if (!subtotal || subtotal <= 0) return 0;
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
}

export const round2 = (n) => Math.round(n * 100) / 100;
