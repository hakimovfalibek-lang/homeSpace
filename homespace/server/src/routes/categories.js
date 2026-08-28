import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validation.js";
import { protect, restrictTo } from "../middleware/auth.js";
import * as c from "../controllers/categoryController.js";

const router = Router();

const createSchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(60),
  image: z.string().trim().optional().default(""),
});

const updateSchema = createSchema.partial().refine((v) => Object.keys(v).length > 0, {
  message: "Nothing to update",
});

router.get("/", c.listCategories);
router.get("/:slug", c.getCategory);
router.post("/", protect, restrictTo("ADMIN"), validate(createSchema), c.createCategory);
router.patch("/:id", protect, restrictTo("ADMIN"), validate(updateSchema), c.updateCategory);
router.delete("/:id", protect, restrictTo("ADMIN"), c.deleteCategory);

export default router;
