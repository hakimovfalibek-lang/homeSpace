import { verifyToken } from "../utils/jwt.js";
import { prisma } from "../prisma.js";
import { unauthorized, forbidden } from "./errorHandler.js";

/** Loads the authenticated user from the HttpOnly cookie (or Bearer header). */
export async function protect(req, _res, next) {
  try {
    const token = req.cookies?.hs_token || req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!token) throw unauthorized();
    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { seller: true },
    });
    if (!user) throw unauthorized("Session expired — please sign in again");
    req.user = user;
    next();
  } catch (err) {
    next(err instanceof Error && err.name === "ApiError" ? err : unauthorized("Invalid or expired session"));
  }
}

/** Role gate — never trusts the client, always the database-backed user. */
export function restrictTo(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    next();
  };
}
