import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validation.js";
import { protect } from "../middleware/auth.js";
import * as c from "../controllers/authController.js";

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(80),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

router.post("/register", validate(registerSchema), c.register);
router.post("/login", validate(loginSchema), c.login);
router.post("/logout", c.logout);
router.get("/me", protect, c.me);
router.patch("/me", protect, c.updateProfile);

export default router;
