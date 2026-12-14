import { Router } from "express";
import { User } from "../models/User.js";
import { asyncHandler } from "../middleware/errors.js";
import { ready, requireAuth, requireAdmin } from "../middleware/auth.js";

const router = Router();
router.use(ready, requireAuth, requireAdmin);

router.get("/stats", asyncHandler(async (req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [users, admins, activeMembers, newThisWeek] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "admin" }),
    User.countDocuments({ "access.endsAt": { $gt: new Date() } }),
    User.countDocuments({ createdAt: { $gte: weekAgo } }),
  ]);
  res.json({ users, admins, activeMembers, newThisWeek });
}));

export default router;
