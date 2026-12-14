import { Router } from "express";
import mongoose from "mongoose";
import { Plan } from "../models/Plan.js";
import { Payment } from "../models/Payment.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { str } from "../lib/text.js";
import { paymentsReady } from "../lib/razorpay.js";
import { config } from "../config.js";

const router = Router();

function parseId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Plan not found.", "not_found");
  return id;
}

function int(value, field, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) throw new HttpError(400, `${field} must be a whole number from ${min} to ${max}.`, "invalid");
  return value;
}

function read(body, partial) {
  const out = {};
  if (!partial || body.name !== undefined) {
    out.name = str(body.name, "Name", 60);
    if (!out.name) throw new HttpError(400, "Give the plan a name.", "invalid");
  }
  if (body.description !== undefined) out.description = str(body.description, "Description", 300);
  if (!partial || body.amount !== undefined) out.amount = int(body.amount, "Price in paise", 100, 50000000);
  if (!partial || body.durationDays !== undefined) out.durationDays = int(body.durationDays, "Length in days", 1, 3650);
  if (body.active !== undefined) out.active = Boolean(body.active);
  if (body.order !== undefined) out.order = int(body.order, "Order", 0, 1000);
  return out;
}

router.get("/", asyncHandler(async (req, res) => {
  const plans = await Plan.find().sort({ order: 1, amount: 1 });
  const { keyId, webhookSecret } = config.razorpay;
  res.json({
    plans: plans.map((p) => p.toAdmin()),
    gateway: {
      ready: paymentsReady(),
      webhook: Boolean(webhookSecret),
      mode: keyId.startsWith("rzp_live_") ? "live" : keyId.startsWith("rzp_test_") ? "test" : null,
    },
  });
}));

router.post("/", asyncHandler(async (req, res) => {
  const data = read(req.body || {}, false);
  if (data.order === undefined) data.order = await Plan.countDocuments();
  const plan = await Plan.create(data);
  res.status(201).json({ plan: plan.toAdmin() });
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  const plan = await Plan.findById(parseId(req.params.id));
  if (!plan) throw new HttpError(404, "Plan not found.", "not_found");
  Object.assign(plan, read(req.body || {}, true));
  await plan.save();
  res.json({ plan: plan.toAdmin() });
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (await Payment.exists({ plan: id })) {
    throw new HttpError(400, "This plan has payments, so it can't be deleted. Turn it off instead.", "in_use");
  }
  await Plan.deleteOne({ _id: id });
  res.json({ ok: true });
}));

export default router;
