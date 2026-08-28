import { prisma } from "../prisma.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { signToken, tokenCookieOptions } from "../utils/jwt.js";
import { unauthorized, conflict, unprocessable } from "../middleware/errorHandler.js";

function serializeUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
    seller: u.seller
      ? {
          id: u.seller.id,
          storeName: u.seller.storeName,
          description: u.seller.description,
          location: u.seller.location,
          createdAt: u.seller.createdAt,
        }
      : null,
  };
}

function issueToken(res, user) {
  res.cookie("hs_token", signToken(user), tokenCookieOptions());
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) throw conflict("An account with this email already exists");
    const user = await prisma.user.create({
      data: { name, email: normalizedEmail, passwordHash: await hashPassword(password) },
      include: { seller: true },
    });
    issueToken(res, user);
    res.status(201).json({ success: true, data: { user: serializeUser(user) } });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { seller: true },
    });
    if (!user || !(await comparePassword(password, user.passwordHash)))
      throw unauthorized("Invalid email or password");
    issueToken(res, user);
    res.json({ success: true, data: { user: serializeUser(user) } });
  } catch (err) {
    next(err);
  }
}

export async function logout(_req, res) {
  res.clearCookie("hs_token", { ...tokenCookieOptions(), maxAge: 0 });
  res.json({ success: true, data: null });
}

export async function me(req, res) {
  res.json({ success: true, data: { user: serializeUser(req.user) } });
}

export async function updateProfile(req, res, next) {
  try {
    const name = String(req.body?.name || "").trim();
    if (name.length < 2) throw unprocessable("Please enter your full name");
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { name },
      include: { seller: true },
    });
    res.json({ success: true, data: { user: serializeUser(user) } });
  } catch (err) {
    next(err);
  }
}
