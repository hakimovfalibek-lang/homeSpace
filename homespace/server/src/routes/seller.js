import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.js";
import * as c from "../controllers/sellerController.js";

const router = Router();
router.use(protect, restrictTo("SELLER"));

router.get("/dashboard", c.dashboard);
router.get("/products", c.listSellerProducts);
router.get("/orders", c.listSellerOrders);

export default router;
