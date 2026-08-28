/**
 * In-browser demo adapter for the HomeSpace REST API.
 *
 * WHY THIS EXISTS: the production client talks to the Express + Prisma
 * backend in server/. When the build is served statically (no
 * VITE_API_URL configured), this module emulates the *exact same* HTTP
 * contract against a seeded dataset persisted in localStorage — so every
 * flow (browse → filter → favorite → cart → register → checkout → seller /
 * admin status updates) genuinely works end to end.
 *
 * UI code never talks to this file directly; it always goes through
 * src/services/http.js + the service modules, exactly as in production.
 *
 * DEMO ONLY: passwords here are stored in plaintext in your browser's
 * localStorage. The real backend uses bcrypt + HttpOnly JWT cookies.
 */
import { buildSeed } from "./seed.js";
import { ApiError } from "../http.js";

const DB_KEY = "homespace_demo_db_v1";
const SES_KEY = "homespace_demo_session_v1";

let state = null;

function db() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      state = JSON.parse(raw);
      return state;
    }
  } catch {
    /* corrupted storage → reseed */
  }
  state = buildSeed();
  persist();
  return state;
}

function persist() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(state));
  } catch {
    /* storage full — keep running in memory */
  }
}

export function resetDemoData() {
  localStorage.removeItem(DB_KEY);
  localStorage.removeItem(SES_KEY);
  state = null;
}

/* ---------------- session ---------------- */

function session() {
  try {
    return JSON.parse(localStorage.getItem(SES_KEY) || "null");
  } catch {
    return null;
  }
}
function setSession(s) {
  if (s) localStorage.setItem(SES_KEY, JSON.stringify(s));
  else localStorage.removeItem(SES_KEY);
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

const delay = () => new Promise((r) => setTimeout(r, 220 + Math.random() * 240));

function requireAuth() {
  const s = session();
  const d = db();
  const user = s && d.users.find((u) => u.id === s.userId);
  if (!user) throw new ApiError("Not authenticated", 401);
  return user;
}

function requireRole(...roles) {
  const user = requireAuth();
  if (!roles.includes(user.role)) throw new ApiError("You don't have permission to do that", 403);
  return user;
}

/* ---------------- serializers ---------------- */

function discountOf(p) {
  if (!p.oldPrice || p.oldPrice <= p.price) return 0;
  return Math.round((1 - p.price / p.oldPrice) * 100);
}

function serProduct(p) {
  const d = db();
  const category = d.categories.find((c) => c.id === p.categoryId) || null;
  const seller = d.sellers.find((s) => s.id === p.sellerId) || null;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price,
    oldPrice: p.oldPrice || null,
    discount: discountOf(p),
    rating: p.rating,
    stock: p.stock,
    location: p.location,
    images: p.images,
    featured: p.featured,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    category: category && { id: category.id, name: category.name, slug: category.slug, image: category.image },
    seller: seller && { id: seller.id, storeName: seller.storeName, location: seller.location },
  };
}

function serUser(u) {
  const d = db();
  const seller = u.sellerId ? d.sellers.find((s) => s.id === u.sellerId) : null;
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

function serCart(cart) {
  const d = db();
  const items = cart.items
    .map((item) => {
      const product = d.products.find((p) => p.id === item.productId);
      if (!product) return null;
      const sp = serProduct(product);
      return { id: item.id, productId: product.id, quantity: item.quantity, lineTotal: +(product.price * item.quantity).toFixed(2), product: sp };
    })
    .filter(Boolean);
  const subtotal = +items.reduce((s, i) => s + i.lineTotal, 0).toFixed(2);
  const deliveryFee = subtotal === 0 ? 0 : subtotal >= 499 ? 0 : 29;
  return { id: cart.id, items, count: items.reduce((s, i) => s + i.quantity, 0), subtotal, deliveryFee, total: +(subtotal + deliveryFee).toFixed(2) };
}

function getCartFor(userId) {
  const d = db();
  let cart = d.carts.find((c) => c.userId === userId);
  if (!cart) {
    cart = { id: uid("cart"), userId, items: [], updatedAt: new Date().toISOString() };
    d.carts.push(cart);
  }
  return cart;
}

function serOrder(o, { includeCustomer = false } = {}) {
  const d = db();
  const customer = d.users.find((u) => u.id === o.userId);
  return {
    ...o,
    ...(includeCustomer && {
      customer: customer ? { id: customer.id, name: customer.name, email: customer.email } : null,
    }),
  };
}

/* ---------------- route helpers ---------------- */

function paginate(list, params, maxLimit = 48) {
  const page = Math.max(1, parseInt(params.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(params.limit, 10) || 12));
  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / limit));
  const items = list.slice((page - 1) * limit, page * limit);
  return { items, pagination: { total, page, limit, pages } };
}

function queryProducts(params) {
  const d = db();
  let list = [...d.products];

  if (params.search) {
    const q = String(params.search).trim().toLowerCase();
    if (q) {
      list = list.filter((p) => {
        const seller = d.sellers.find((s) => s.id === p.sellerId);
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (seller && seller.storeName.toLowerCase().includes(q))
        );
      });
    }
  }
  if (params.category) {
    const cat = d.categories.find((c) => c.slug === params.category || c.id === params.category);
    list = cat ? list.filter((p) => p.categoryId === cat.id) : [];
  }
  if (params.minPrice !== undefined && params.minPrice !== "" && params.minPrice !== null)
    list = list.filter((p) => p.price >= Number(params.minPrice));
  if (params.maxPrice !== undefined && params.maxPrice !== "" && params.maxPrice !== null)
    list = list.filter((p) => p.price <= Number(params.maxPrice));
  if (params.rating) list = list.filter((p) => p.rating >= Number(params.rating));
  if (params.seller) list = list.filter((p) => p.sellerId === params.seller);
  if (params.featured === "true" || params.featured === true) list = list.filter((p) => p.featured);
  if (params.exclude) list = list.filter((p) => p.id !== params.exclude);

  switch (params.sort) {
    case "price_asc": list.sort((a, b) => a.price - b.price); break;
    case "price_desc": list.sort((a, b) => b.price - a.price); break;
    case "rating": list.sort((a, b) => b.rating - a.rating); break;
    case "oldest": list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); break;
    case "newest":
    case undefined:
    case "":
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      break;
    case "featured":
      list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
      break;
    default:
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  const { items, pagination } = paginate(list, params);
  return { products: items.map(serProduct), pagination };
}

function slugify(str) {
  return String(str).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function uniqueSlug(name, ignoreId) {
  const d = db();
  const base = slugify(name) || uid("item");
  let slug = base;
  let n = 2;
  while (d.products.some((p) => p.slug === slug && p.id !== ignoreId)) slug = `${base}-${n++}`;
  return slug;
}

function validateProductBody(body, { partial = false } = {}) {
  const v = {};
  const req = (k) => {
    if (!partial || body[k] !== undefined) {
      if (body[k] === undefined || body[k] === null || body[k] === "") throw new ApiError(`${k} is required`, 422);
      v[k] = body[k];
    }
  };
  req("name");
  req("price");
  req("categoryId");
  if (v.name !== undefined) {
    v.name = String(v.name).trim();
    if (v.name.length < 3 || v.name.length > 120) throw new ApiError("Name must be 3–120 characters", 422);
  }
  if (v.price !== undefined) {
    v.price = Number(v.price);
    if (!Number.isFinite(v.price) || v.price <= 0) throw new ApiError("Price must be greater than 0", 422);
  }
  if (v.categoryId !== undefined && !db().categories.some((c) => c.id === v.categoryId))
    throw new ApiError("Category not found", 422);
  if (body.oldPrice !== undefined && body.oldPrice !== null && body.oldPrice !== "") {
    v.oldPrice = Number(body.oldPrice);
    if (!Number.isFinite(v.oldPrice) || v.oldPrice <= 0) throw new ApiError("Old price is invalid", 422);
  } else if (!partial || body.oldPrice !== undefined) {
    v.oldPrice = null;
  }
  if (body.stock !== undefined) {
    v.stock = parseInt(body.stock, 10);
    if (!Number.isInteger(v.stock) || v.stock < 0) throw new ApiError("Stock must be 0 or more", 422);
  } else if (!partial) v.stock = 0;
  if (body.description !== undefined || !partial) v.description = String(body.description || "").trim();
  if (body.location !== undefined || !partial) v.location = String(body.location || "").trim();
  if (body.images !== undefined || !partial) {
    const imgs = Array.isArray(body.images) ? body.images : String(body.images || "").split("\n");
    v.images = imgs.map((s) => String(s).trim()).filter(Boolean).slice(0, 6);
  }
  if (body.featured !== undefined) v.featured = Boolean(body.featured);
  else if (!partial) v.featured = false;
  if (body.rating !== undefined) {
    v.rating = Math.min(5, Math.max(0, Number(body.rating) || 0));
  }
  return v;
}

/* ---------------- order status transitions ---------------- */

function applyOrderStatus(order, status) {
  const d = db();
  const VALID = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];
  if (!VALID.includes(status)) throw new ApiError("Invalid order status", 422);
  const wasCancelled = order.status === "CANCELLED";
  if (status === "DELIVERED" && order.paymentMethod === "COD") order.paymentStatus = "PAID";
  if (status === "CANCELLED" && !wasCancelled) {
    // restock the items
    for (const item of order.items) {
      const p = d.products.find((x) => x.id === item.productId);
      if (p) p.stock += item.quantity;
    }
    order.paymentStatus = "PENDING";
  }
  if (wasCancelled && status !== "CANCELLED") {
    // re-reserve stock
    for (const item of order.items) {
      const p = d.products.find((x) => x.id === item.productId);
      if (p) p.stock = Math.max(0, p.stock - item.quantity);
    }
  }
  order.status = status;
  order.updatedAt = new Date().toISOString();
}

function sellerInvolvedInOrder(sellerId, order) {
  return order.items.some((i) => i.sellerId === sellerId);
}

/* ---------------- the router ---------------- */

export async function demoRequest(method, url, body = null, params = {}) {
  await delay();
  const d = db();
  const path = url.split("?")[0].replace(/\/+$/, "");
  const seg = path.split("/").filter(Boolean); // e.g. ["products", ":slug"]
  const key = `${method} /${seg.join("/")}`;

  /* ============ HEALTH ============ */
  if (method === "GET" && path === "/health")
    return { success: true, message: "HomeSpace API is running (demo adapter)" };

  /* ============ AUTH ============ */
  if (key === "POST /auth/register") {
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    if (name.length < 2) throw new ApiError("Please enter your full name", 422);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new ApiError("Please enter a valid email address", 422);
    if (password.length < 8) throw new ApiError("Password must be at least 8 characters", 422);
    if (d.users.some((u) => u.email === email)) throw new ApiError("An account with this email already exists", 409);
    const user = { id: uid("u"), name, email, password, role: "CUSTOMER", sellerId: null, createdAt: new Date().toISOString() };
    d.users.push(user);
    setSession({ userId: user.id, token: uid("tok") });
    persist();
    return { success: true, data: { user: serUser(user) } };
  }

  if (key === "POST /auth/login") {
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const user = d.users.find((u) => u.email === email);
    if (!user || user.password !== password) throw new ApiError("Invalid email or password", 401);
    setSession({ userId: user.id, token: uid("tok") });
    return { success: true, data: { user: serUser(user) } };
  }

  if (key === "GET /auth/me") {
    const s = session();
    if (!s) throw new ApiError("Not authenticated", 401);
    const user = d.users.find((u) => u.id === s.userId);
    if (!user) throw new ApiError("Not authenticated", 401);
    return { success: true, data: { user: serUser(user) } };
  }

  if (key === "POST /auth/logout") {
    setSession(null);
    return { success: true, data: null };
  }

  if (key === "PATCH /auth/me") {
    const user = requireAuth();
    const name = String(body?.name || "").trim();
    if (name.length < 2) throw new ApiError("Please enter your full name", 422);
    user.name = name;
    persist();
    return { success: true, data: { user: serUser(user) } };
  }

  /* ============ PRODUCTS ============ */
  if (method === "GET" && seg[0] === "products" && seg.length === 1)
    return { success: true, data: queryProducts(params) };

  if (method === "GET" && seg[0] === "products" && seg.length === 2) {
    const hit = d.products.find((p) => p.slug === seg[1] || p.id === seg[1]);
    if (!hit) throw new ApiError("Product not found", 404);
    return { success: true, data: { product: serProduct(hit) } };
  }

  if (key === "POST /products") {
    const user = requireRole("SELLER", "ADMIN");
    if (user.role === "SELLER" && !user.sellerId) throw new ApiError("Seller profile not found", 403);
    const v = validateProductBody(body);
    const product = {
      id: uid("p"),
      name: v.name,
      slug: uniqueSlug(v.name),
      description: v.description,
      price: v.price,
      oldPrice: v.oldPrice || null,
      rating: v.rating ?? 0,
      stock: v.stock,
      location: v.location || d.sellers.find((s) => s.id === user.sellerId)?.location || "",
      images: v.images,
      featured: v.featured,
      categoryId: v.categoryId,
      sellerId: user.sellerId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    d.products.unshift(product);
    persist();
    return { success: true, data: { product: serProduct(product) } };
  }

  if (method === "PATCH" && seg[0] === "products" && seg.length === 2) {
    const user = requireRole("SELLER", "ADMIN");
    const product = d.products.find((p) => p.id === seg[1]);
    if (!product) throw new ApiError("Product not found", 404);
    if (user.role === "SELLER" && product.sellerId !== user.sellerId)
      throw new ApiError("You can only edit your own products", 403);
    const v = validateProductBody(body, { partial: true });
    Object.assign(product, v, { updatedAt: new Date().toISOString() });
    if (v.name !== undefined) product.slug = uniqueSlug(v.name, product.id);
    persist();
    return { success: true, data: { product: serProduct(product) } };
  }

  if (method === "DELETE" && seg[0] === "products" && seg.length === 2) {
    const user = requireRole("SELLER", "ADMIN");
    const idx = d.products.findIndex((p) => p.id === seg[1]);
    if (idx === -1) throw new ApiError("Product not found", 404);
    const product = d.products[idx];
    if (user.role === "SELLER" && product.sellerId !== user.sellerId)
      throw new ApiError("You can only delete your own products", 403);
    d.products.splice(idx, 1);
    d.favorites = d.favorites.filter((f) => f.productId !== product.id);
    for (const cart of d.carts) cart.items = cart.items.filter((i) => i.productId !== product.id);
    persist();
    return { success: true, data: null };
  }

  /* ============ CATEGORIES ============ */
  if (method === "GET" && seg[0] === "categories" && seg.length === 1) {
    const cats = d.categories.map((c) => ({
      ...c,
      productCount: d.products.filter((p) => p.categoryId === c.id).length,
    }));
    return { success: true, data: { categories: cats } };
  }

  if (method === "GET" && seg[0] === "categories" && seg.length === 2) {
    const cat = d.categories.find((c) => c.slug === seg[1] || c.id === seg[1]);
    if (!cat) throw new ApiError("Category not found", 404);
    return { success: true, data: { category: { ...cat, productCount: d.products.filter((p) => p.categoryId === cat.id).length } } };
  }

  if (key === "POST /categories") {
    requireRole("ADMIN");
    const name = String(body?.name || "").trim();
    if (name.length < 2) throw new ApiError("Category name is required", 422);
    if (d.categories.some((c) => c.name.toLowerCase() === name.toLowerCase()))
      throw new ApiError("This category already exists", 409);
    const cat = { id: uid("cat"), name, slug: uniqueSlug(name), image: String(body?.image || "").trim(), createdAt: new Date().toISOString() };
    d.categories.push(cat);
    persist();
    return { success: true, data: { category: cat } };
  }

  if (method === "PATCH" && seg[0] === "categories" && seg.length === 2) {
    requireRole("ADMIN");
    const cat = d.categories.find((c) => c.id === seg[1]);
    if (!cat) throw new ApiError("Category not found", 404);
    if (body?.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2) throw new ApiError("Category name is required", 422);
      cat.name = name;
      cat.slug = uniqueSlug(name);
    }
    if (body?.image !== undefined) cat.image = String(body.image).trim();
    persist();
    return { success: true, data: { category: { ...cat, productCount: d.products.filter((p) => p.categoryId === cat.id).length } } };
  }

  if (method === "DELETE" && seg[0] === "categories" && seg.length === 2) {
    requireRole("ADMIN");
    const cat = d.categories.find((c) => c.id === seg[1]);
    if (!cat) throw new ApiError("Category not found", 404);
    if (d.products.some((p) => p.categoryId === cat.id))
      throw new ApiError("This category still has products. Move or delete them first.", 409);
    d.categories = d.categories.filter((c) => c.id !== cat.id);
    persist();
    return { success: true, data: null };
  }

  /* ============ SELLERS (public directory, used by shop filters) ============ */
  if (method === "GET" && path === "/sellers") {
    const sellers = d.sellers.map((s) => ({
      id: s.id,
      storeName: s.storeName,
      description: s.description,
      location: s.location,
      createdAt: s.createdAt,
      productCount: d.products.filter((p) => p.sellerId === s.id).length,
    }));
    return { success: true, data: { sellers } };
  }

  /* ============ FAVORITES ============ */
  if (method === "GET" && path === "/favorites") {
    const user = requireAuth();
    const favs = d.favorites
      .filter((f) => f.userId === user.id)
      .map((f) => {
        const p = d.products.find((x) => x.id === f.productId);
        return p && { ...serProduct(p), favoritedAt: f.createdAt };
      })
      .filter(Boolean);
    return { success: true, data: { favorites: favs } };
  }

  if (method === "POST" && seg[0] === "favorites" && seg.length === 2) {
    const user = requireAuth();
    const product = d.products.find((p) => p.id === seg[1] || p.slug === seg[1]);
    if (!product) throw new ApiError("Product not found", 404);
    if (!d.favorites.some((f) => f.userId === user.id && f.productId === product.id)) {
      d.favorites.push({ id: uid("fav"), userId: user.id, productId: product.id, createdAt: new Date().toISOString() });
      persist();
    }
    return { success: true, data: { productId: product.id } };
  }

  if (method === "DELETE" && seg[0] === "favorites" && seg.length === 2) {
    const user = requireAuth();
    const product = d.products.find((p) => p.id === seg[1] || p.slug === seg[1]);
    const targetId = product ? product.id : seg[1];
    d.favorites = d.favorites.filter((f) => !(f.userId === user.id && f.productId === targetId));
    persist();
    return { success: true, data: { productId: targetId } };
  }

  /* ============ CART ============ */
  if (method === "GET" && path === "/cart") {
    const user = requireAuth();
    return { success: true, data: { cart: serCart(getCartFor(user.id)) } };
  }

  if (key === "POST /cart/items") {
    const user = requireAuth();
    const product = d.products.find((p) => p.id === body?.productId || p.slug === body?.productId);
    if (!product) throw new ApiError("Product not found", 404);
    const qty = parseInt(body?.quantity, 10) || 1;
    if (qty < 1) throw new ApiError("Quantity must be at least 1", 422);
    if (product.stock < 1) throw new ApiError("This product is out of stock", 409);
    const cart = getCartFor(user.id);
    const existing = cart.items.find((i) => i.productId === product.id);
    const next = (existing?.quantity || 0) + qty;
    if (next > product.stock)
      throw new ApiError(`Only ${product.stock} in stock — you already have ${existing?.quantity || 0} in your cart`, 409);
    if (existing) existing.quantity = next;
    else cart.items.push({ id: uid("ci"), productId: product.id, quantity: qty });
    cart.updatedAt = new Date().toISOString();
    persist();
    return { success: true, data: { cart: serCart(cart) } };
  }

  if (key === "POST /cart/merge") {
    const user = requireAuth();
    const cart = getCartFor(user.id);
    for (const entry of Array.isArray(body?.items) ? body.items : []) {
      const product = d.products.find((p) => p.id === entry.productId);
      if (!product || product.stock < 1) continue;
      const qty = Math.max(1, parseInt(entry.quantity, 10) || 1);
      const existing = cart.items.find((i) => i.productId === product.id);
      const merged = Math.min((existing?.quantity || 0) + qty, product.stock);
      if (existing) existing.quantity = merged;
      else cart.items.push({ id: uid("ci"), productId: product.id, quantity: Math.min(qty, product.stock) });
    }
    cart.updatedAt = new Date().toISOString();
    persist();
    return { success: true, data: { cart: serCart(cart) } };
  }

  if (method === "PATCH" && seg[0] === "cart" && seg[1] === "items" && seg.length === 3) {
    const user = requireAuth();
    const cart = getCartFor(user.id);
    const item = cart.items.find((i) => i.id === seg[2]);
    if (!item) throw new ApiError("Cart item not found", 404);
    const product = d.products.find((p) => p.id === item.productId);
    if (!product) throw new ApiError("Product not found", 404);
    const qty = parseInt(body?.quantity, 10);
    if (!Number.isInteger(qty) || qty < 1) throw new ApiError("Quantity must be at least 1", 422);
    if (qty > product.stock) throw new ApiError(`Only ${product.stock} in stock`, 409);
    item.quantity = qty;
    cart.updatedAt = new Date().toISOString();
    persist();
    return { success: true, data: { cart: serCart(cart) } };
  }

  if (method === "DELETE" && seg[0] === "cart" && seg[1] === "items" && seg.length === 3) {
    const user = requireAuth();
    const cart = getCartFor(user.id);
    cart.items = cart.items.filter((i) => i.id !== seg[2]);
    cart.updatedAt = new Date().toISOString();
    persist();
    return { success: true, data: { cart: serCart(cart) } };
  }

  if (method === "DELETE" && path === "/cart") {
    const user = requireAuth();
    const cart = getCartFor(user.id);
    cart.items = [];
    cart.updatedAt = new Date().toISOString();
    persist();
    return { success: true, data: { cart: serCart(cart) } };
  }

  /* ============ ORDERS ============ */
  if (key === "POST /orders") {
    const user = requireAuth();
    const shipping = body?.shipping || {};
    if (String(shipping.fullName || "").trim().length < 2) throw new ApiError("Full name is required", 422);
    if (String(shipping.phone || "").replace(/\D/g, "").length < 7) throw new ApiError("A valid phone number is required", 422);
    if (String(shipping.city || "").trim().length < 2) throw new ApiError("City is required", 422);
    if (String(shipping.address || "").trim().length < 5) throw new ApiError("A full delivery address is required", 422);

    const cart = getCartFor(user.id);
    if (cart.items.length === 0) throw new ApiError("Your cart is empty", 409);

    // "Transaction": verify stock + real prices first, then commit.
    const lines = [];
    for (const item of cart.items) {
      const product = d.products.find((p) => p.id === item.productId);
      if (!product) throw new ApiError("A product in your cart is no longer available", 409);
      if (product.stock < item.quantity)
        throw new ApiError(`"${product.name}" has only ${product.stock} left in stock`, 409);
      lines.push({
        id: uid("oi"),
        productId: product.id,
        sellerId: product.sellerId,
        name: product.name,
        price: product.price, // price of record — never from the client
        image: product.images[0] || "",
        quantity: item.quantity,
      });
    }
    const subtotal = +lines.reduce((s, l) => s + l.price * l.quantity, 0).toFixed(2);
    const deliveryFee = subtotal >= 499 ? 0 : 29;
    for (const line of lines) {
      const product = d.products.find((p) => p.id === line.productId);
      product.stock -= line.quantity;
    }
    const order = {
      id: uid("ord"),
      code: `HS-${d.orderSeq++}`,
      userId: user.id,
      items: lines,
      subtotal,
      deliveryFee,
      total: +(subtotal + deliveryFee).toFixed(2),
      fullName: String(shipping.fullName).trim(),
      phone: String(shipping.phone).trim(),
      city: String(shipping.city).trim(),
      address: String(shipping.address).trim(),
      notes: String(shipping.notes || "").trim(),
      paymentMethod: "COD",
      status: "PENDING",
      paymentStatus: "PENDING",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    cart.items = [];
    d.orders.unshift(order);
    persist();
    return { success: true, data: { order: serOrder(order) } };
  }

  if (method === "GET" && seg[0] === "orders" && seg.length === 1) {
    const user = requireAuth();
    const mine = d.orders.filter((o) => o.userId === user.id).map((o) => serOrder(o));
    return { success: true, data: { orders: mine } };
  }

  if (method === "GET" && seg[0] === "orders" && seg.length === 2) {
    const user = requireAuth();
    const order = d.orders.find((o) => o.id === seg[1] || o.code === seg[1]);
    if (!order) throw new ApiError("Order not found", 404);
    const allowed =
      order.userId === user.id ||
      user.role === "ADMIN" ||
      (user.role === "SELLER" && user.sellerId && sellerInvolvedInOrder(user.sellerId, order));
    if (!allowed) throw new ApiError("You don't have permission to view this order", 403);
    return { success: true, data: { order: serOrder(order, { includeCustomer: user.role !== "CUSTOMER" }) } };
  }

  if (method === "PATCH" && seg[0] === "orders" && seg[2] === "status" && seg.length === 3) {
    const user = requireAuth();
    const order = d.orders.find((o) => o.id === seg[1]);
    if (!order) throw new ApiError("Order not found", 404);
    if (user.role === "CUSTOMER") throw new ApiError("You don't have permission to update order status", 403);
    if (user.role === "SELLER" && !(user.sellerId && sellerInvolvedInOrder(user.sellerId, order)))
      throw new ApiError("You can only update orders that contain your products", 403);
    applyOrderStatus(order, String(body?.status || "").toUpperCase());
    persist();
    return { success: true, data: { order: serOrder(order, { includeCustomer: true }) } };
  }

  /* ============ SELLER ============ */
  if (key === "GET /seller/dashboard") {
    const user = requireRole("SELLER");
    const myProducts = d.products.filter((p) => p.sellerId === user.sellerId);
    const myOrders = d.orders.filter((o) => sellerInvolvedInOrder(user.sellerId, o));
    const revenue = myOrders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((s, o) => s + o.items.filter((i) => i.sellerId === user.sellerId).reduce((x, i) => x + i.price * i.quantity, 0), 0);
    return {
      success: true,
      data: {
        stats: {
          totalProducts: myProducts.length,
          totalOrders: myOrders.length,
          revenue: +revenue.toFixed(2),
          pendingOrders: myOrders.filter((o) => o.status === "PENDING").length,
          lowStock: myProducts.filter((p) => p.stock <= 5).length,
        },
      },
    };
  }

  if (key === "GET /seller/products") {
    const user = requireRole("SELLER");
    let list = d.products.filter((p) => p.sellerId === user.sellerId);
    if (params.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q));
    }
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const { items, pagination } = paginate(list, params);
    return { success: true, data: { products: items.map(serProduct), pagination } };
  }

  if (key === "GET /seller/orders") {
    const user = requireRole("SELLER");
    const mine = d.orders
      .filter((o) => sellerInvolvedInOrder(user.sellerId, o))
      .map((o) => ({
        ...serOrder(o, { includeCustomer: true }),
        myItems: o.items.filter((i) => i.sellerId === user.sellerId),
        myRevenue: +o.items
          .filter((i) => i.sellerId === user.sellerId)
          .reduce((s, i) => s + i.price * i.quantity, 0)
          .toFixed(2),
      }));
    return { success: true, data: { orders: mine } };
  }

  /* ============ ADMIN ============ */
  if (key === "GET /admin/dashboard") {
    requireRole("ADMIN");
    const revenue = d.orders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.total, 0);
    const recent = d.orders.slice(0, 6).map((o) => serOrder(o, { includeCustomer: true }));
    return {
      success: true,
      data: {
        stats: {
          totalUsers: d.users.length,
          totalSellers: d.sellers.length,
          totalProducts: d.products.length,
          totalOrders: d.orders.length,
          revenue: +revenue.toFixed(2),
          pendingOrders: d.orders.filter((o) => o.status === "PENDING").length,
        },
        recentOrders: recent,
      },
    };
  }

  if (key === "GET /admin/users") {
    requireRole("ADMIN");
    let list = [...d.users];
    if (params.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    }
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const { items, pagination } = paginate(list, params);
    return { success: true, data: { users: items.map(serUser), pagination } };
  }

  if (key === "GET /admin/sellers") {
    requireRole("ADMIN");
    const list = d.sellers.map((s) => {
      const owner = d.users.find((u) => u.id === s.userId);
      return {
        ...s,
        ownerName: owner?.name || "—",
        ownerEmail: owner?.email || "—",
        productCount: d.products.filter((p) => p.sellerId === s.id).length,
      };
    });
    const { items, pagination } = paginate(list, params);
    return { success: true, data: { sellers: items, pagination } };
  }

  if (key === "GET /admin/products") {
    requireRole("ADMIN");
    const { products, pagination } = queryProducts(params);
    return { success: true, data: { products, pagination } };
  }

  if (key === "GET /admin/orders") {
    requireRole("ADMIN");
    let list = d.orders.map((o) => serOrder(o, { includeCustomer: true }));
    if (params.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter(
        (o) =>
          o.code.toLowerCase().includes(q) ||
          o.fullName.toLowerCase().includes(q) ||
          (o.customer && o.customer.email.toLowerCase().includes(q))
      );
    }
    if (params.status && params.status !== "ALL") list = list.filter((o) => o.status === params.status);
    const { items, pagination } = paginate(list, params);
    return { success: true, data: { orders: items, pagination } };
  }

  if (method === "PATCH" && seg[0] === "admin" && seg[1] === "users" && seg.length === 3) {
    const admin = requireRole("ADMIN");
    const user = d.users.find((u) => u.id === seg[2]);
    if (!user) throw new ApiError("User not found", 404);
    if (user.id === admin.id) throw new ApiError("You cannot change your own role", 409);
    const role = String(body?.role || "").toUpperCase();
    if (!["CUSTOMER", "SELLER", "ADMIN"].includes(role)) throw new ApiError("Invalid role", 422);
    user.role = role;
    if (role === "SELLER" && !user.sellerId) {
      const seller = { id: uid("sel"), userId: user.id, storeName: `${user.name}'s Store`, description: "", location: "", createdAt: new Date().toISOString() };
      d.sellers.push(seller);
      user.sellerId = seller.id;
    }
    persist();
    return { success: true, data: { user: serUser(user) } };
  }

  if (method === "DELETE" && seg[0] === "admin" && seg[1] === "users" && seg.length === 3) {
    const admin = requireRole("ADMIN");
    const user = d.users.find((u) => u.id === seg[2]);
    if (!user) throw new ApiError("User not found", 404);
    if (user.id === admin.id) throw new ApiError("You cannot delete your own account", 409);
    // cascade, like the real schema
    d.favorites = d.favorites.filter((f) => f.userId !== user.id);
    d.carts = d.carts.filter((c) => c.userId !== user.id);
    if (user.sellerId) {
      const productIds = d.products.filter((p) => p.sellerId === user.sellerId).map((p) => p.id);
      d.products = d.products.filter((p) => p.sellerId !== user.sellerId);
      d.favorites = d.favorites.filter((f) => !productIds.includes(f.productId));
      for (const cart of d.carts) cart.items = cart.items.filter((i) => !productIds.includes(i.productId));
      d.sellers = d.sellers.filter((s) => s.id !== user.sellerId);
    }
    d.users = d.users.filter((u) => u.id !== user.id);
    persist();
    return { success: true, data: null };
  }

  throw new ApiError(`Route not found: ${method} ${path}`, 404);
}
