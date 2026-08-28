import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";

import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import categoryRoutes from "./routes/categories.js";
import cartRoutes from "./routes/cart.js";
import favoriteRoutes from "./routes/favorites.js";
import orderRoutes from "./routes/orders.js";
import sellerRoutes from "./routes/seller.js";
import adminRoutes from "./routes/admin.js";

export const app = express();

/* ---------- security baseline ---------- */
app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl, // never "*" in production
    credentials: true, // HttpOnly JWT cookie
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

/* ---------- rate limiting ---------- */
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message: "Too many requests — slow down a little." },
  })
);
app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30, // brute-force protection
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message: "Too many authentication attempts. Try again later." },
  })
);

/* ---------- health ---------- */
app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "HomeSpace API is running" });
});

/* ---------- routes ---------- */
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/seller", sellerRoutes);
app.use("/api/admin", adminRoutes);

/* Public seller directory (used by the shop's seller filter). */
import { prisma } from "./prisma.js";
app.get("/api/sellers", async (_req, res, next) => {
  try {
    const sellers = await prisma.seller.findMany({
      select: {
        id: true,
        storeName: true,
        description: true,
        location: true,
        createdAt: true,
        _count: { select: { products: true } },
      },
      orderBy: { storeName: "asc" },
    });
    res.json({
      success: true,
      data: {
        sellers: sellers.map((s) => ({
          id: s.id,
          storeName: s.storeName,
          description: s.description,
          location: s.location,
          createdAt: s.createdAt,
          productCount: s._count.products,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

/* ---------- errors ---------- */
app.use(notFound);
app.use(errorHandler);
