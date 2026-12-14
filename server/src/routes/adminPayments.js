import { Router } from "express";
import { Payment } from "../models/Payment.js";
import { User } from "../models/User.js";
import { asyncHandler } from "../middleware/errors.js";
import { escapeRegex, str } from "../lib/text.js";

const router = Router();

// GET /api/admin/payments?status=&q=&page=&limit=
router.get("/", asyncHandler(async (req, res) => {
  const filter = {};
  if (["created", "paid", "failed"].includes(req.query.status)) filter.status = req.query.status;
  const q = str(req.query.q, "Search", 100);
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    const users = await User.find({ $or: [{ name: re }, { email: re }] }).select("_id").limit(200);
    filter.$or = [{ user: { $in: users.map((u) => u._id) } }, { orderId: q }, { paymentId: q }];
  }
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const [items, total, paidTotals] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate("user", "name email"),
    Payment.countDocuments(filter),
    Payment.aggregate([{ $match: { status: "paid" } }, { $group: { _id: "$currency", amount: { $sum: "$amount" }, count: { $sum: 1 } } }]),
  ]);
  res.json({
    payments: items.map((p) => ({
      id: p._id,
      user: p.user ? { id: p.user._id, name: p.user.name, email: p.user.email } : null,
      planName: p.planName,
      amount: p.amount,
      currency: p.currency,
      status: p.status,
      method: p.method,
      error: p.error,
      orderId: p.orderId,
      paymentId: p.paymentId,
      confirmedBy: p.confirmedBy,
      paidAt: p.paidAt,
      accessEndsAt: p.accessEndsAt,
      createdAt: p.createdAt,
    })),
    total,
    page,
    limit,
    paid: paidTotals.map((t) => ({ currency: t._id, amount: t.amount, count: t.count })),
  });
}));

export default router;
