import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validation.js";
import { protect, restrictTo } from "../middleware/auth.js";
import * as c from "../controllers/orderController.js";

const router = Router();
router.use(protect);

const createSchema = z.object({
  shipping: z.object({
    fullName: z.string().trim().min(2, "Full name is required"),
    phone: z.string().trim().min(7, "A valid phone number is required"),
    city: z.string().trim().min(2, "City is required"),
    address: z.string().trim().min(5, "A full delivery address is required"),
    notes: z.string().trim().max(500).optional().default(""),
  }),
  paymentMethod: z.enum(["COD"]).optional().default("COD"),
});

const statusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]),
});

router.post("/", validate(createSchema), c.createOrder);
router.get("/", c.listMyOrders);
router.get("/:id", c.getOrder);
router.patch("/:id/status", restrictTo("SELLER", "ADMIN"), validate(statusSchema), c.updateOrderStatus);

export default router;
