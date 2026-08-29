import { unprocessable } from "./errorHandler.js";

/**
 * Zod request validation. Usage: router.post("/", validate(schema), handler)
 * Replaces req.body with the parsed (coerced + stripped) value.
 */
export function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const first = result.error.issues[0];
      const field = first.path.length ? `${first.path.join(".")}: ` : "";
      return next(unprocessable(`${field}${first.message}`));
    }
    req.body = result.data;
    next();
  };
}
