import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function tokenCookieOptions() {
  return {
    httpOnly: true, // never readable by client JS
    secure: env.isProduction, // HTTPS only in production
    sameSite: env.isProduction ? "none" : "lax", // cross-origin (Vercel ↔ Render) needs none+secure
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  };
}
