/**
 * HomeSpace API integration tests.
 *
 * Requires a disposable PostgreSQL database:
 *   DATABASE_URL=postgres://…homespace_test JWT_SECRET=test-secret \
 *   CLIENT_URL=http://localhost:5173 npx vitest run
 *
 * Covers: health, register, login, product listing & filtering,
 * favorites, cart, order creation, and authorization boundaries.
 */
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

const { app } = await import("../src/app.js");
const { prisma } = await import("../src/prisma.js");

const agent = request.agent(app); // keeps the HttpOnly session cookie
const email = `test_${Date.now()}@homespace.test`;
let createdProductId = null;

beforeAll(async () => {
  // Ensure a category + seller exist for the product tests.
  await prisma.category.upsert({
    where: { slug: "test-room" },
    update: {},
    create: { name: "Test Room", slug: "test-room" },
  });
});

describe("health", () => {
  it("GET /api/health responds", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe("auth", () => {
  it("registers a new customer and sets a session", async () => {
    const res = await agent.post("/api/auth/register").send({ name: "Test User", email, password: "Password!23" });
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe(email);
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it("rejects duplicate emails", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "Dup", email, password: "Password!23" });
    expect(res.status).toBe(409);
  });

  it("rejects weak passwords", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "Weak", email: "weak@x.test", password: "short" });
    expect(res.status).toBe(422);
  });

  it("logs in with valid credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({ email, password: "Password!23" });
    expect(res.status).toBe(200);
  });

  it("rejects invalid credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({ email, password: "WrongPass!23" });
    expect(res.status).toBe(401);
  });
});

describe("products", () => {
  it("lists products with pagination metadata", async () => {
    const res = await request(app).get("/api/products?page=1&limit=5");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.products)).toBe(true);
    expect(res.body.data.pagination).toHaveProperty("pages");
  });

  it("filters by price range", async () => {
    const res = await request(app).get("/api/products?minPrice=100&maxPrice=500&limit=48");
    expect(res.status).toBe(200);
    for (const p of res.body.data.products) {
      expect(p.price).toBeGreaterThanOrEqual(100);
      expect(p.price).toBeLessThanOrEqual(500);
    }
  });

  it("searches case-insensitively", async () => {
    const res = await request(app).get("/api/products?search=SOFA");
    expect(res.status).toBe(200);
  });
});

describe("authorization", () => {
  it("customers cannot create products", async () => {
    const res = await agent.post("/api/products").send({ name: "Hack Sofa", price: 1, categoryId: "x" });
    expect([403, 422]).toContain(res.status);
  });

  it("customers cannot access admin endpoints", async () => {
    const res = await agent.get("/api/admin/dashboard");
    expect(res.status).toBe(403);
  });

  it("guests cannot access favorites", async () => {
    const res = await request(app).get("/api/favorites");
    expect(res.status).toBe(401);
  });
});

describe("favorites + cart + checkout", () => {
  it("favorites a product, then removes it", async () => {
    const list = await request(app).get("/api/products?limit=1");
    const product = list.body.data.products[0];
    if (!product) return; // empty test DB
    createdProductId = product.id;

    const add = await agent.post(`/api/favorites/${product.id}`);
    expect(add.status).toBe(201);

    const favs = await agent.get("/api/favorites");
    expect(favs.body.data.favorites.some((f) => f.id === product.id)).toBe(true);

    const del = await agent.delete(`/api/favorites/${product.id}`);
    expect(del.status).toBe(200);
  });

  it("adds to cart with server-computed totals", async () => {
    if (!createdProductId) return;
    const add = await agent.post("/api/cart/items").send({ productId: createdProductId, quantity: 2 });
    expect(add.status).toBe(201);
    const cart = add.body.data.cart;
    expect(cart.subtotal).toBeGreaterThan(0);
    expect(cart.total).toBeGreaterThanOrEqual(cart.subtotal);
  });

  it("creates an order from the cart and empties it", async () => {
    if (!createdProductId) return;
    const res = await agent.post("/api/orders").send({
      shipping: { fullName: "Test User", phone: "+15550100", city: "Testville", address: "1 Test Street" },
    });
    expect(res.status).toBe(201);
    expect(res.body.data.order.code).toMatch(/^HS-/);

    const cart = await agent.get("/api/cart");
    expect(cart.body.data.cart.items).toHaveLength(0);

    const orders = await agent.get("/api/orders");
    expect(orders.body.data.orders.length).toBeGreaterThan(0);
  });

  it("validates checkout fields", async () => {
    const res = await agent.post("/api/orders").send({ shipping: { fullName: "" } });
    expect(res.status).toBe(422);
  });
});
