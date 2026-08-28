import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validation.js";
import { protect, restrictTo } from "../middleware/auth.js";
import * as c from "../controllers/adminController.js";

const router = Router();
router.use(protect, restrictTo("ADMIN"));

const roleSchema = z.object({
  role: z.enum(["CUSTOMER", "SELLER", "ADMIN"]),
});

router.get("/dashboard", c.dashboard);
router.get("/users", c.listUsers);
router.get("/sellers", c.listSellers);
router.get("/products", c.listProducts);
router.get("/orders", c.listOrders);
router.patch("/users/:id", validate(roleSchema), c.updateUserRole);
router.delete("/users/:id", c.deleteUser);

export default router;
