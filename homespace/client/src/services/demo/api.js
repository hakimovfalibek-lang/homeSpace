/**
 * In-browser API adapter (demo transport).
 *
 * Faithfully emulates the HomeSpace REST contract — the same routes, payload
 * shapes, status codes, validation and business rules implemented by the
 * Express + Prisma backend in `homespace/server`. Data is seeded from
 * `seed.js` and persisted in localStorage so the demo survives reloads.
 *
 * This module is used ONLY when VITE_API_URL is unset (see services/http.js).
 */
import { buildSeed } from "./seed.js";
import { ApiError } from "../http.js";

const LS_DATA = "homespace_demo_db_v1";
const LS_SESSION = "homespace_demo_session_v1";

const FREE_DELIVERY_THRESHOLD = 499;
const DELIVERY_FEE = 29;

let db = loadDb();

function loadDb() {
  try {
    const raw = localStorage.getItem(LS_DATA);
    if (raw) return JSON.parse(raw);
  } catch {
    /* corrupted storage → reseed */
  }
  const fresh = buildSeed();
  try {
    localStorage.setItem(LS_DATA, JSON.stringify(fresh));
  } catch {
    /* private mode — run in-memory */
  }
  return fresh;
}

function save() {
  try {
    localStorage.setItem(LS_DATA, JSON.stringify(db));
  } catch {
    /* ignore quota/private-mode failures */
  }
}

export function resetDemoData() {
  db = buildSeed();
  save();
  localStorage.removeItem(LS_SESSION);
}

const uid = (prefix) =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const delay = (ms = 160) => new Promise((r) => setTimeout(r, ms + Math.random() * 160));
const round2 = (n) => Math.round(n * 100) / 100;
const ok = (data) => ({ success: true, data });
const fail = (message, status = 400) => new ApiError(message, status);

/* ---------------- session ---------------- */
function currentUser() {
  const id = localStorage.getItem(LS_SESSION);
  return db.users.find((u) => u.id === id) || null;
}
function requireAuth() {
  const u = currentUser();
  if (!u) throw fail("Not authenticated", 401);
  return u;
}
function requireRole(...roles) {
  const u = requireAuth();
  if (!roles.includes(u.role)) throw fail("You don't have permission to do that", 403);
  return u;
}
function serializeUser(u) {
  const seller = db.sellers.find((s) => s.id === u.sellerId) || null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
    seller: seller
      ? { id: seller.id, storeName: seller.storeName, description: seller.description, location: seller.location, createdAt: seller.createdAt }
      : null,
  };
}

/* ---------------- shared helpers ---------------- */
const catById = (id) => db.categories.find((c) => c.id === id);
const catBySlug = (slug) => db.categories.find((c) => c.slug === slug || c.id === slug);
const sellerById = (id) => db.sellers.find((s) => s.id === id);
const productById = (id) => db.products.find((p) => p.id === id);
const productByRef = (ref) => db.products.find((p) => p.id === ref || p.slug === ref);

function discountOf(price, oldPrice) {
  if (!oldPrice || oldPrice <= price) return 0;
  return Math.round((1 - price / oldPrice) * 100);
}

function serializeProduct(p) {
  const c = catById(p.categoryId);
  const s = sellerById(p.sellerId);
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price,
    oldPrice: p.oldPrice ?? null,
    discount: discountOf(p.price, p.oldPrice),
    rating: p.rating,
    stock: p.stock,
    location: p.location,
    images: p.images,
    featured: p.featured,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    categoryId: p.categoryId,
    category: c ? { id: c.id, name: c.name, slug: c.slug, image: c.image } : null,
    seller: s ? { id: s.id, storeName: s.storeName, location: s.location } : null,
  };
}

function serializeCategory(c) {
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    image: c.image,
    createdAt: c.createdAt,
    productCount: db.products.filter((p) => p.categoryId === c.id).length,
  };
}

function paginate(list, params, defaultLimit = 12) {
  const page = Math.max(1, parseInt(params.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(params.limit, 10) || defaultLimit));
  const total = list.length;
  return {
    items: list.slice((page - 1) * limit, page * limit),
    pagination: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) },
  };
}

function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
function uniqueSlug(name, ignoreId = null) {
  const base = slugify(name) || `item-${Date.now().toString(36)}`;
  let slug = base;
  let n = 2;
  while (db.products.some((p) => p.slug === slug && p.id !== ignoreId)) slug = `${base}-${n++}`;
  return slug;
}

/* ---------------- carts ---------------- */
function cartFor(userId) {
  let cart = db.carts.find((c) => c.userId === userId);
  if (!cart) {
    cart = { id: uid("cart"), userId, items: [] };
    db.carts.push(cart);
  }
  return cart;
}

function serializeCart(cart) {
  const items = [];
  for (const i of cart.items) {
    const p = productById(i.productId);
    if (!p) continue;
    items.push({
      id: i.id,
      productId: p.id,
      quantity: i.quantity,
      lineTotal: round2(p.price * i.quantity),
      product: serializeProduct(p),
    });
  }
  const subtotal = round2(items.reduce((s, i) => s + i.lineTotal, 0));
  const deliveryFee = subtotal > 0 && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;
  return {
    id: cart.id,
    items,
    count: items.reduce((s, i) => s + i.quantity, 0),
    subtotal,
    deliveryFee,
    total: round2(subtotal + deliveryFee),
  };
}

/* ---------------- orders ---------------- */
function serializeOrder(o, { includeCustomer = false } = {}) {
  const base = {
    id: o.id,
    code: o.code,
    userId: o.userId,
    items: o.items,
    subtotal: o.subtotal,
    deliveryFee: o.deliveryFee,
    total: o.total,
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
  };
  if (includeCustomer) {
    const u = db.users.find((x) => x.id === o.userId);
    base.customer = u ? { id: u.id, name: u.name, email: u.email } : null;
  }
  return base;
}

const VALID_STATUSES = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

function applyStatusChange(order, status) {
  const wasCancelled = order.status === "CANCELLED";
  order.status = status;
  if (status === "DELIVERED" && order.paymentMethod === "COD") order.paymentStatus = "PAID";
  if (status === "CANCELLED" && !wasCancelled) {
    for (const item of order.items) {
      const p = productById(item.productId);
      if (p) p.stock += item.quantity; // restock
    }
  }
  if (wasCancelled && status !== "CANCELLED") {
    for (const item of order.items) {
      const p = productById(item.productId);
      if (p) p.stock = Math.max(0, p.stock - item.quantity);
    }
  }
  order.updatedAt = new Date().toISOString();
}

/* ---------------- sellers ---------------- */
function sellerProducts(sellerId) {
  return db.products.filter((p) => p.sellerId === sellerId);
}
function sellerOrders(sellerId) {
  return db.orders
    .filter((o) => o.items.some((i) => i.sellerId === sellerId))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/* =========================================================
 * ROUTE TABLE — method + path pattern → handler(params, body, query)
 * ======================================================= */
const routes = [];
function route(method, pattern, handler) {
  const keys = [];
  const rx = new RegExp(
    "^" +
      pattern.replace(/:[^/]+/g, (m) => {
        keys.push(m.slice(1));
        return "([^/]+)";
      }) +
      "$"
  );
  routes.push({ method, rx, keys, handler });
}

/* ---------- health ---------- */
route("GET", "/health", () => ok({ success: true, message: "HomeSpace API is running" }));

/* ---------- auth ---------- */
route("POST", "/auth/register", (_p, body) => {
  const name = String(body?.name || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");
  if (name.length < 2) throw fail("Please enter your full name", 422);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw fail("Please enter a valid email address", 422);
  if (password.length < 8) throw fail("Password must be at least 8 characters", 422);
  if (db.users.some((u) => u.email === email)) throw fail("An account with this email already exists", 409);
  const user = { id: uid("u"), name, email, password, role: "CUSTOMER", sellerId: null, createdAt: new Date().toISOString() };
  db.users.push(user);
  localStorage.setItem(LS_SESSION, user.id);
  save();
  return ok({ user: serializeUser(user) });
});

route("POST", "/auth/login", (_p, body) => {
  const email = String(body?.email || "").trim().toLowerCase();
  const user = db.users.find((u) => u.email === email);
  if (!user || user.password !== String(body?.password || "")) throw fail("Invalid email or password", 401);
  localStorage.setItem(LS_SESSION, user.id);
  return ok({ user: serializeUser(user) });
});

route("POST", "/auth/logout", () => {
  localStorage.removeItem(LS_SESSION);
  return ok(null);
});

route("GET", "/auth/me", () => ok({ user: serializeUser(requireAuth()) }));

route("PATCH", "/auth/me", (_p, body) => {
  const u = requireAuth();
  const name = String(body?.name || "").trim();
  if (name.length < 2) throw fail("Please enter your full name", 422);
  u.name = name;
  save();
  return ok({ user: serializeUser(u) });
});

/* ---------- products ---------- */
route("GET", "/products", (_p, _b, q = {}) => {
  let list = [...db.products];
  if (q.search) {
    const s = q.search.toLowerCase();
    list = list.filter((p) => {
      const store = sellerById(p.sellerId)?.storeName || "";
      return p.name.toLowerCase().includes(s) || p.description.toLowerCase().includes(s) || store.toLowerCase().includes(s);
    });
  }
  if (q.category) {
    const c = catBySlug(q.category);
    if (!c) return ok({ products: [], pagination: { total: 0, page: 1, limit: 12, pages: 1 } });
    list = list.filter((p) => p.categoryId === c.id);
  }
  if (q.minPrice !== undefined && q.minPrice !== "") list = list.filter((p) => p.price >= Number(q.minPrice));
  if (q.maxPrice !== undefined && q.maxPrice !== "") list = list.filter((p) => p.price <= Number(q.maxPrice));
  if (q.rating) list = list.filter((p) => p.rating >= Number(q.rating));
  if (q.seller) list = list.filter((p) => p.sellerId === q.seller);
  if (q.featured === "true") list = list.filter((p) => p.featured);
  if (q.exclude) list = list.filter((p) => p.id !== q.exclude);

  switch (q.sort) {
    case "price_asc": list.sort((a, b) => a.price - b.price); break;
    case "price_desc": list.sort((a, b) => b.price - a.price); break;
    case "rating": list.sort((a, b) => b.rating - a.rating); break;
    case "oldest": list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); break;
    case "newest": list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); break;
    default: list.sort((a, b) => (b.featured - a.featured) || (b.rating - a.rating)); // featured
  }

  const { items, pagination } = paginate(list, q);
  return ok({ products: items.map(serializeProduct), pagination });
});

route("GET", "/products/:id", ({ id }) => {
  const p = productByRef(decodeURIComponent(id));
  if (!p) throw fail("Product not found", 404);
  return ok({ product: serializeProduct(p) });
});

route("POST", "/products", (_p, body) => {
  const u = requireRole("SELLER", "ADMIN");
  if (u.role === "SELLER" && !u.sellerId) throw fail("Seller profile not found", 403);
  const name = String(body?.name || "").trim();
  const price = Number(body?.price);
  if (name.length < 3) throw fail("Name must be at least 3 characters", 422);
  if (!(price > 0)) throw fail("Price must be greater than 0", 422);
  if (!catById(body?.categoryId)) throw fail("Category is required", 422);
  const oldPrice = body.oldPrice == null || body.oldPrice === "" ? null : Number(body.oldPrice);
  if (oldPrice != null && oldPrice <= price) throw fail("Old price must be higher than price", 422);
  const sellerId = u.sellerId || db.sellers[0]?.id;
  const product = {
    id: uid("p"),
    name,
    slug: uniqueSlug(name),
    description: String(body?.description || "").trim(),
    price: round2(price),
    oldPrice,
    rating: 4.5,
    stock: Math.max(0, parseInt(body?.stock, 10) || 0),
    location: String(body?.location || sellerById(sellerId)?.location || "").trim(),
    images: Array.isArray(body?.images) ? body.images.filter(Boolean).slice(0, 6) : [],
    featured: Boolean(body?.featured),
    categoryId: body.categoryId,
    sellerId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.products.unshift(product);
  save();
  return ok({ product: serializeProduct(product) });
});

function assertOwnership(u, product) {
  if (u.role === "ADMIN") return;
  if (product.sellerId !== u.sellerId) throw fail("You can only modify your own products", 403);
}

route("PATCH", "/products/:id", ({ id }, body) => {
  const u = requireRole("SELLER", "ADMIN");
  const p = productById(id);
  if (!p) throw fail("Product not found", 404);
  assertOwnership(u, p);
  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (name.length < 3) throw fail("Name must be at least 3 characters", 422);
    p.name = name;
    p.slug = uniqueSlug(name, p.id);
  }
  for (const k of ["description", "location", "featured", "categoryId"])
    if (body[k] !== undefined) p[k] = body[k];
  if (body.stock !== undefined) p.stock = Math.max(0, parseInt(body.stock, 10) || 0);
  if (body.images !== undefined) p.images = Array.isArray(body.images) ? body.images.filter(Boolean).slice(0, 6) : p.images;
  if (body.price !== undefined) p.price = round2(Number(body.price));
  if (body.oldPrice !== undefined) p.oldPrice = body.oldPrice == null || body.oldPrice === "" ? null : Number(body.oldPrice);
  p.updatedAt = new Date().toISOString();
  save();
  return ok({ product: serializeProduct(p) });
});

route("DELETE", "/products/:id", ({ id }) => {
  const u = requireRole("SELLER", "ADMIN");
  const p = productById(id);
  if (!p) throw fail("Product not found", 404);
  assertOwnership(u, p);
  db.products = db.products.filter((x) => x.id !== id);
  db.favorites = db.favorites.filter((f) => f.productId !== id);
  for (const c of db.carts) c.items = c.items.filter((i) => i.productId !== id);
  save();
  return ok(null);
});

/* ---------- categories ---------- */
route("GET", "/categories", () => ok({ categories: [...db.categories].sort((a, b) => a.name.localeCompare(b.name)).map(serializeCategory) }));

route("GET", "/categories/:slug", ({ slug }) => {
  const c = catBySlug(decodeURIComponent(slug));
  if (!c) throw fail("Category not found", 404);
  return ok({ category: serializeCategory(c) });
});

route("POST", "/categories", (_p, body) => {
  requireRole("ADMIN");
  const name = String(body?.name || "").trim();
  if (name.length < 2) throw fail("Category name is required", 422);
  if (db.categories.some((c) => c.name.toLowerCase() === name.toLowerCase()))
    throw fail("This category already exists", 409);
  let slug = slugify(name);
  let n = 2;
  while (db.categories.some((c) => c.slug === slug)) slug = `${slugify(name)}-${n++}`;
  const category = { id: uid("cat"), name, slug, image: String(body?.image || "").trim(), createdAt: new Date().toISOString() };
  db.categories.push(category);
  save();
  return ok({ category: serializeCategory(category) });
});

route("PATCH", "/categories/:id", ({ id }, body) => {
  requireRole("ADMIN");
  const c = catById(id);
  if (!c) throw fail("Category not found", 404);
  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (name.length < 2) throw fail("Category name is required", 422);
    c.name = name;
    let slug = slugify(name);
    let n = 2;
    while (db.categories.some((x) => x.slug === slug && x.id !== c.id)) slug = `${slugify(name)}-${n++}`;
    c.slug = slug;
  }
  if (body.image !== undefined) c.image = String(body.image).trim();
  save();
  return ok({ category: serializeCategory(c) });
});

route("DELETE", "/categories/:id", ({ id }) => {
  requireRole("ADMIN");
  const c = catById(id);
  if (!c) throw fail("Category not found", 404);
  if (db.products.some((p) => p.categoryId === id))
    throw fail("This category still has products. Move or delete them first.", 409);
  db.categories = db.categories.filter((x) => x.id !== id);
  save();
  return ok(null);
});

/* ---------- seller directory (public) ---------- */
route("GET", "/sellers", () =>
  ok({
    sellers: [...db.sellers]
      .sort((a, b) => a.storeName.localeCompare(b.storeName))
      .map((s) => ({
        id: s.id,
        storeName: s.storeName,
        description: s.description,
        location: s.location,
        createdAt: s.createdAt,
        productCount: sellerProducts(s.id).length,
      })),
  })
);

/* ---------- favorites ---------- */
route("GET", "/favorites", () => {
  const u = requireAuth();
  const favs = db.favorites
    .filter((f) => f.userId === u.id)
    .map((f) => productById(f.productId))
    .filter(Boolean)
    .map(serializeProduct);
  return ok({ favorites: favs });
});

route("POST", "/favorites/:productId", ({ productId }) => {
  const u = requireAuth();
  const p = productByRef(decodeURIComponent(productId));
  if (!p) throw fail("Product not found", 404);
  if (!db.favorites.some((f) => f.userId === u.id && f.productId === p.id))
    db.favorites.push({ id: uid("fav"), userId: u.id, productId: p.id, createdAt: new Date().toISOString() });
  save();
  return ok({ productId: p.id });
});

route("DELETE", "/favorites/:productId", ({ productId }) => {
  const u = requireAuth();
  const p = productByRef(decodeURIComponent(productId));
  db.favorites = db.favorites.filter((f) => !(f.userId === u.id && f.productId === (p?.id || productId)));
  save();
  return ok({ productId: p?.id || productId });
});

/* ---------- cart ---------- */
route("GET", "/cart", () => ok({ cart: serializeCart(cartFor(requireAuth().id)) }));

route("POST", "/cart/items", (_p, body) => {
  const u = requireAuth();
  const p = productByRef(String(body?.productId || ""));
  if (!p) throw fail("Product not found", 404);
  const qty = parseInt(body?.quantity, 10) || 1;
  if (qty < 1) throw fail("Quantity must be at least 1", 422);
  if (p.stock < 1) throw fail("This product is out of stock", 409);
  const cart = cartFor(u.id);
  const existing = cart.items.find((i) => i.productId === p.id);
  const nextQty = (existing?.quantity || 0) + qty;
  if (nextQty > p.stock)
    throw fail(`Only ${p.stock} in stock — you already have ${existing?.quantity || 0} in your cart`, 409);
  if (existing) existing.quantity = nextQty;
  else cart.items.push({ id: uid("ci"), productId: p.id, quantity: qty });
  save();
  return ok({ cart: serializeCart(cart) });
});

route("POST", "/cart/merge", (_p, body) => {
  const u = requireAuth();
  const cart = cartFor(u.id);
  for (const entry of Array.isArray(body?.items) ? body.items : []) {
    const p = productById(String(entry.productId));
    if (!p || p.stock < 1) continue;
    const qty = Math.max(1, parseInt(entry.quantity, 10) || 1);
    const existing = cart.items.find((i) => i.productId === p.id);
    const merged = Math.min((existing?.quantity || 0) + qty, p.stock);
    if (existing) existing.quantity = merged;
    else cart.items.push({ id: uid("ci"), productId: p.id, quantity: Math.min(qty, p.stock) });
  }
  save();
  return ok({ cart: serializeCart(cart) });
});

route("PATCH", "/cart/items/:id", ({ id }, body) => {
  const u = requireAuth();
  const cart = cartFor(u.id);
  const item = cart.items.find((i) => i.id === id);
  if (!item) throw fail("Cart item not found", 404);
  const qty = parseInt(body?.quantity, 10);
  if (!Number.isInteger(qty) || qty < 1) throw fail("Quantity must be at least 1", 422);
  const p = productById(item.productId);
  if (p && qty > p.stock) throw fail(`Only ${p.stock} in stock`, 409);
  item.quantity = qty;
  save();
  return ok({ cart: serializeCart(cart) });
});

route("DELETE", "/cart/items/:id", ({ id }) => {
  const u = requireAuth();
  const cart = cartFor(u.id);
  cart.items = cart.items.filter((i) => i.id !== id);
  save();
  return ok({ cart: serializeCart(cart) });
});

route("DELETE", "/cart", () => {
  const u = requireAuth();
  const cart = cartFor(u.id);
  cart.items = [];
  save();
  return ok({ cart: serializeCart(cart) });
});

/* ---------- orders ---------- */
route("POST", "/orders", (_p, body) => {
  const u = requireAuth();
  const s = body?.shipping || {};
  if (String(s.fullName || "").trim().length < 2) throw fail("Full name is required", 422);
  if (String(s.phone || "").trim().length < 7) throw fail("A valid phone number is required", 422);
  if (String(s.city || "").trim().length < 2) throw fail("City is required", 422);
  if (String(s.address || "").trim().length < 5) throw fail("A full delivery address is required", 422);

  const cart = cartFor(u.id);
  if (cart.items.length === 0) throw fail("Your cart is empty", 409);

  // verify stock first (transaction-like: all-or-nothing)
  for (const i of cart.items) {
    const p = productById(i.productId);
    if (!p) throw fail("A product in your cart is no longer available", 409);
    if (p.stock < i.quantity) throw fail(`"${p.name}" has only ${p.stock} left in stock`, 409);
  }

  const lines = [];
  let subtotal = 0;
  for (const i of cart.items) {
    const p = productById(i.productId);
    p.stock -= i.quantity; // guarded above
    const line = {
      id: uid("oi"),
      productId: p.id,
      sellerId: p.sellerId,
      name: p.name,
      price: p.price, // price of record
      image: p.images?.[0] || "",
      quantity: i.quantity,
    };
    lines.push(line);
    subtotal = round2(subtotal + p.price * i.quantity);
  }
  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const order = {
    id: uid("ord"),
    code: `HS-${db.orderSeq++}`,
    userId: u.id,
    items: lines,
    subtotal,
    deliveryFee,
    total: round2(subtotal + deliveryFee),
    fullName: String(s.fullName).trim(),
    phone: String(s.phone).trim(),
    city: String(s.city).trim(),
    address: String(s.address).trim(),
    notes: String(s.notes || "").trim(),
    paymentMethod: "COD",
    status: "PENDING",
    paymentStatus: "PENDING",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.orders.unshift(order);
  cart.items = [];
  save();
  return ok({ order: serializeOrder(order) });
});

route("GET", "/orders", () => {
  const u = requireAuth();
  const orders = db.orders
    .filter((o) => o.userId === u.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((o) => serializeOrder(o));
  return ok({ orders });
});

route("GET", "/orders/:id", ({ id }) => {
  const u = requireAuth();
  const o = db.orders.find((x) => x.id === id || x.code === id);
  if (!o) throw fail("Order not found", 404);
  const involved =
    o.userId === u.id ||
    u.role === "ADMIN" ||
    (u.role === "SELLER" && o.items.some((i) => i.sellerId === u.sellerId));
  if (!involved) throw fail("You don't have permission to view this order", 403);
  return ok({ order: serializeOrder(o, { includeCustomer: u.role !== "CUSTOMER" }) });
});

route("PATCH", "/orders/:id/status", ({ id }, body) => {
  const u = requireRole("SELLER", "ADMIN");
  const status = String(body?.status || "").toUpperCase();
  if (!VALID_STATUSES.includes(status)) throw fail("Invalid order status", 422);
  const o = db.orders.find((x) => x.id === id);
  if (!o) throw fail("Order not found", 404);
  if (u.role === "SELLER" && !o.items.some((i) => i.sellerId === u.sellerId))
    throw fail("You can only update orders that contain your products", 403);
  applyStatusChange(o, status);
  save();
  return ok({ order: serializeOrder(o, { includeCustomer: true }) });
});

/* ---------- seller ---------- */
route("GET", "/seller/dashboard", () => {
  const u = requireRole("SELLER");
  const mine = sellerProducts(u.sellerId);
  const orders = sellerOrders(u.sellerId);
  const revenue = round2(
    orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce(
        (s, o) => s + o.items.filter((i) => i.sellerId === u.sellerId).reduce((x, i) => x + i.price * i.quantity, 0),
        0
      )
  );
  return ok({
    stats: {
      totalProducts: mine.length,
      totalOrders: orders.length,
      revenue,
      pendingOrders: orders.filter((o) => o.status === "PENDING").length,
    },
  });
});

route("GET", "/seller/products", (_p, _b, q = {}) => {
  const u = requireRole("SELLER");
  let list = sellerProducts(u.sellerId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (q.search) {
    const s = q.search.toLowerCase();
    list = list.filter((p) => p.name.toLowerCase().includes(s));
  }
  const { items, pagination } = paginate(list, q, 48);
  return ok({ products: items.map(serializeProduct), pagination });
});

route("GET", "/seller/orders", () => {
  const u = requireRole("SELLER");
  const orders = sellerOrders(u.sellerId).map((o) => {
    const myItems = o.items.filter((i) => i.sellerId === u.sellerId);
    const customer = db.users.find((x) => x.id === o.userId);
    return {
      ...serializeOrder(o),
      myItems,
      myRevenue: round2(myItems.reduce((s, i) => s + i.price * i.quantity, 0)),
      customer: customer ? { id: customer.id, name: customer.name, email: customer.email } : null,
    };
  });
  return ok({ orders });
});

/* ---------- admin ---------- */
route("GET", "/admin/dashboard", () => {
  requireRole("ADMIN");
  const revenue = round2(
    db.orders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.total, 0)
  );
  return ok({
    stats: {
      totalUsers: db.users.length,
      totalSellers: db.sellers.length,
      totalProducts: db.products.length,
      totalOrders: db.orders.length,
      pendingOrders: db.orders.filter((o) => o.status === "PENDING").length,
      revenue,
    },
    recentOrders: db.orders.slice(0, 6).map((o) => ({
      id: o.id,
      code: o.code,
      status: o.status,
      total: o.total,
      createdAt: o.createdAt,
      fullName: o.fullName,
      customer: (() => {
        const u = db.users.find((x) => x.id === o.userId);
        return u ? { name: u.name } : null;
      })(),
    })),
  });
});

route("GET", "/admin/users", (_p, _b, q = {}) => {
  requireRole("ADMIN");
  let list = [...db.users].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (q.search) {
    const s = q.search.toLowerCase();
    list = list.filter((u) => u.name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s));
  }
  const { items, pagination } = paginate(list, q, 8);
  return ok({
    users: items.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
      seller: u.sellerId ? { id: u.sellerId, storeName: sellerById(u.sellerId)?.storeName } : null,
    })),
    pagination,
  });
});

route("GET", "/admin/sellers", (_p, _b, q = {}) => {
  requireRole("ADMIN");
  const list = [...db.sellers].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const { items, pagination } = paginate(list, q, 8);
  return ok({
    sellers: items.map((s) => {
      const owner = db.users.find((u) => u.id === s.userId);
      return {
        id: s.id,
        storeName: s.storeName,
        description: s.description,
        location: s.location,
        createdAt: s.createdAt,
        ownerName: owner?.name || "—",
        ownerEmail: owner?.email || "—",
        productCount: sellerProducts(s.id).length,
      };
    }),
    pagination,
  });
});

route("GET", "/admin/products", (_p, _b, q = {}) => {
  requireRole("ADMIN");
  let list = [...db.products].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (q.search) {
    const s = q.search.toLowerCase();
    list = list.filter((p) => p.name.toLowerCase().includes(s));
  }
  const { items, pagination } = paginate(list, q, 8);
  return ok({ products: items.map(serializeProduct), pagination });
});

route("GET", "/admin/orders", (_p, _b, q = {}) => {
  requireRole("ADMIN");
  let list = [...db.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (q.search) {
    const s = q.search.toLowerCase();
    list = list.filter((o) => {
      const u = db.users.find((x) => x.id === o.userId);
      return o.code.toLowerCase().includes(s) || o.fullName.toLowerCase().includes(s) || (u?.email || "").toLowerCase().includes(s);
    });
  }
  if (q.status && q.status !== "ALL") list = list.filter((o) => o.status === q.status);
  const { items, pagination } = paginate(list, q, 8);
  return ok({ orders: items.map((o) => serializeOrder(o, { includeCustomer: true })), pagination });
});

route("PATCH", "/admin/users/:id", ({ id }, body) => {
  const me = requireRole("ADMIN");
  if (id === me.id) throw fail("You cannot change your own role", 409);
  const role = String(body?.role || "").toUpperCase();
  if (!["CUSTOMER", "SELLER", "ADMIN"].includes(role)) throw fail("Invalid role", 422);
  const target = db.users.find((u) => u.id === id);
  if (!target) throw fail("User not found", 404);
  target.role = role;
  if (role === "SELLER" && !target.sellerId) {
    const seller = {
      id: uid("sel"),
      userId: target.id,
      storeName: `${target.name}'s Store`,
      description: "",
      location: "",
      createdAt: new Date().toISOString(),
    };
    db.sellers.push(seller);
    target.sellerId = seller.id;
  }
  save();
  return ok({ user: serializeUser(target) });
});

route("DELETE", "/admin/users/:id", ({ id }) => {
  const me = requireRole("ADMIN");
  if (id === me.id) throw fail("You cannot delete your own account", 409);
  const target = db.users.find((u) => u.id === id);
  if (!target) throw fail("User not found", 404);
  db.users = db.users.filter((u) => u.id !== id);
  if (target.sellerId) {
    db.sellers = db.sellers.filter((s) => s.id !== target.sellerId);
    const gone = new Set(db.products.filter((p) => p.sellerId === target.sellerId).map((p) => p.id));
    db.products = db.products.filter((p) => p.sellerId !== target.sellerId);
    db.favorites = db.favorites.filter((f) => !gone.has(f.productId));
    for (const c of db.carts) c.items = c.items.filter((i) => !gone.has(i.productId));
  }
  db.favorites = db.favorites.filter((f) => f.userId !== id);
  db.carts = db.carts.filter((c) => c.userId !== id);
  for (const o of db.orders) if (o.userId === id) o.userId = null; // keep history
  save();
  return ok(null);
});

/* =========================================================
 * Dispatcher
 * ======================================================= */
export async function demoRequest(method, url, body, params) {
  await delay();
  const [path, queryString] = url.split("?");
  const query = { ...(params || {}) };
  if (queryString) {
    for (const [k, v] of new URLSearchParams(queryString)) query[k] = v;
  }
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = path.match(r.rx);
    if (!m) continue;
    const routeParams = {};
    r.keys.forEach((k, i) => (routeParams[k] = m[i + 1]));
    return r.handler(routeParams, body, query);
  }
  throw fail(`Route not found: ${method} ${path}`, 404);
}
