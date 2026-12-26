import { Router } from "express";
import { User } from "../models/User.js";
import { asyncHandler } from "../middleware/errors.js";
import { ready, requireAuth, requireAdmin } from "../middleware/auth.js";
import { Guide } from "../models/Guide.js";
import guideRoutes from "./adminGuides.js";
import categoryRoutes from "./adminCategories.js";
import memberRoutes from "./adminMembers.js";
import imageRoutes from "./adminImages.js";
import planRoutes from "./adminPlans.js";
import paymentRoutes from "./adminPayments.js";

const router = Router();
router.use(ready, requireAuth, requireAdmin);
router.use("/guides", guideRoutes);
router.use("/categories", categoryRoutes);
router.use("/members", memberRoutes);
router.use("/images", imageRoutes);
router.use("/plans", planRoutes);
router.use("/payments", paymentRoutes);

router.get("/stats", asyncHandler(async (req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [users, admins, activeMembers, newThisWeek, guides, published, newGuideSubscribers] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "admin" }),
    User.countDocuments({ "access.endsAt": { $gt: new Date() } }),
    User.countDocuments({ createdAt: { $gte: weekAgo } }),
    Guide.countDocuments(),
    Guide.countDocuments({ status: "published" }),
    User.countDocuments({ "emailPrefs.newGuides": true, status: "active", emailVerified: { $ne: false } }),
  ]);
  res.json({ users, admins, activeMembers, newThisWeek, guides, published, newGuideSubscribers });
}));

export default router;
