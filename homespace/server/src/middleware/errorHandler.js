import { env } from "../config/env.js";

/** Consistent operational error with an HTTP status. */
export class ApiError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const badRequest = (msg) => new ApiError(msg, 400);
export const unauthorized = (msg = "Not authenticated") => new ApiError(msg, 401);
export const forbidden = (msg = "You don't have permission to do that") => new ApiError(msg, 403);
export const notFoundErr = (msg = "Not found") => new ApiError(msg, 404);
export const conflict = (msg) => new ApiError(msg, 409);
export const unprocessable = (msg) => new ApiError(msg, 422);

/* eslint-disable-next-line no-unused-vars */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ success: false, message: err.message });
  }

  // Prisma known request errors → friendly responses
  if (err?.name === "PrismaClientKnownRequestError") {
    if (err.code === "P2002")
      return res.status(409).json({ success: false, message: "That value must be unique — it's already taken." });
    if (err.code === "P2025")
      return res.status(404).json({ success: false, message: "Record not found." });
    if (err.code === "P2003")
      return res.status(409).json({ success: false, message: "This record is still referenced by other data." });
  }

  if (err?.name === "PrismaClientValidationError")
    return res.status(422).json({ success: false, message: "Invalid input for this operation." });

  console.error(err);
  res.status(500).json({
    success: false,
    message: env.isProduction ? "Internal server error" : err.message, // no stack leaks in prod
  });
}
