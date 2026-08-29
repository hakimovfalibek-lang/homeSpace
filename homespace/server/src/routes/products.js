import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validation.js";
import { protect, restrictTo } from "../middleware/auth.js";
import * as c from "../controllers/productController.js";

const router = Router();

const imageList = z
  .array(z.string().url("Each image must be a valid URL"))
  .max(6, "Maximum 6 images")
  .optional();

const createSchema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters").max(120),
  description: z.string().trim().max(4000).optional().default(""),
  price: z.number({ invalid_type_error: "Price must be a number" }).positive("Price must be greater than 0"),
  oldPrice: z.number().positive().nullable().optional(),
  stock: z.number().int().min(0, "Stock must be 0 or more").optional().default(0),
  location: z.string().trim().max(120).optional().default(""),
  images: imageList,
  featured: z.boolean().optional().default(false),
  categoryId: z.string().min(1, "Category is required"),
});

const updateSchema = createSchema.partial().refine((v) => Object.keys(v).length > 0, {
  message: "Nothing to update",
});

router.get("/", c.listProducts);
router.get("/:id", c.getProduct);
router.post("/", protect, restrictTo("SELLER", "ADMIN"), validate(createSchema), c.createProduct);
router.patch("/:id", protect, restrictTo("SELLER", "ADMIN"), validate(updateSchema), c.updateProduct);
router.delete("/:id", protect, restrictTo("SELLER", "ADMIN"), c.deleteProduct);

export default router;
