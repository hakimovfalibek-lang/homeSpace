import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validation.js";
import { protect } from "../middleware/auth.js";
import * as c from "../controllers/cartController.js";

const router = Router();
router.use(protect); // the whole cart is authenticated

const addSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  quantity: z.number().int().min(1).max(99).optional().default(1),
});

const mergeSchema = z.object({
  items: z
    .array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(99) }))
    .max(99),
});

const updateSchema = z.object({
  quantity: z.number().int().min(1, "Quantity must be at least 1").max(99),
});

router.get("/", c.getCart);
router.post("/items", validate(addSchema), c.addItem);
router.post("/merge", validate(mergeSchema), c.mergeCart);
router.patch("/items/:id", validate(updateSchema), c.updateItem);
router.delete("/items/:id", c.removeItem);
router.delete("/", c.clearCart);

export default router;
