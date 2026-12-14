import express, { Router } from "express";
import mongoose from "mongoose";
import { config } from "../config.js";
import { Plan } from "../models/Plan.js";
import { Payment } from "../models/Payment.js";
import { User } from "../models/User.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { ready, requireAuth } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { paymentsReady, createOrder, validPaymentSignature, validWebhookSignature } from "../lib/razorpay.js";
import { markPaid, markFailed } from "../lib/access.js";

export const webhookRouter = Router();
const router = Router();

// GET /api/plans: what the Join page shows.
router.get("/plans", ready, asyncHandler(async (req, res) => {
  const plans = await Plan.find({ active: true }).sort({ order: 1, amount: 1 });
  res.json({
    open: paymentsReady() && plans.length > 0,
    keyId: paymentsReady() ? config.razorpay.keyId : null,
    plans: plans.map((p) => p.toPublic()),
  });
}));

// POST /api/payments/order { planId }: starts a checkout.
router.post("/payments/order", ready, requireAuth, rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }), asyncHandler(async (req, res) => {
  if (!paymentsReady()) throw new HttpError(503, "Payments aren't open yet.", "payments_off");
  const planId = req.body?.planId;
  const plan = mongoose.isValidObjectId(planId) ? await Plan.findOne({ _id: planId, active: true }) : null;
  if (!plan) throw new HttpError(404, "That plan isn't available.", "not_found");
  if (req.user.role === "admin") throw new HttpError(400, "Admins already see every guide.", "admin");
  if (!req.user.isEmailVerified()) {
    throw new HttpError(403, "Please confirm your email first. We sent you a link when you signed up, and you can send a new one from your account page.", "unverified");
  }

  let order;
  try {
    order = await createOrder({
      amount: plan.amount,
      currency: plan.currency,
      receipt: `cc_${Date.now().toString(36)}_${String(req.user._id).slice(-8)}`,
      notes: { userId: String(req.user._id), planId: String(plan._id), plan: plan.name },
    });
  } catch (err) {
    console.error("Razorpay order failed:", err.message);
    throw new HttpError(502, "We couldn't start the payment. Please try again in a minute.", "gateway_failed");
  }

  await Payment.create({
    user: req.user._id,
    plan: plan._id,
    planName: plan.name,
    amount: plan.amount,
    currency: plan.currency,
    durationDays: plan.durationDays,
    orderId: order.id,
  });

  res.status(201).json({
    orderId: order.id,
    amount: plan.amount,
    currency: plan.currency,
    keyId: config.razorpay.keyId,
    planName: plan.name,
    prefill: { name: req.user.name, email: req.user.email },
  });
}));

// POST /api/payments/verify: Checkout's success handler sends its three values here.
router.post("/payments/verify", ready, requireAuth, asyncHandler(async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {};
  const payment = typeof orderId === "string" ? await Payment.findOne({ orderId, user: req.user._id }) : null;
  if (!payment) throw new HttpError(404, "Payment not found.", "not_found");
  if (!validPaymentSignature(payment.orderId, paymentId, signature)) {
    throw new HttpError(400, "We couldn't confirm this payment. If money left your account, contact us and we'll sort it out.", "bad_signature");
  }
  await markPaid(payment.orderId, { paymentId, by: "checkout" });
  const user = await User.findById(req.user._id);
  res.json({ user: user.toPublic() });
}));

// POST /api/payments/redirect: used instead of the handler in in-app browsers
// (Instagram, Facebook) that can't show Checkout's popup. Razorpay posts a form here.
router.post("/payments/redirect", ready, express.urlencoded({ extended: true, limit: "20kb" }), asyncHandler(async (req, res) => {
  const back = (status) => res.redirect(303, `${config.appUrl}/join?payment=${status}`);
  const body = req.body || {};
  const err = typeof body.error === "object" && body.error ? body.error : {};
  const orderId = body.razorpay_order_id || safeJson(err.metadata)?.order_id;
  if (body.razorpay_payment_id && body.razorpay_signature && typeof body.razorpay_order_id === "string") {
    const payment = await Payment.findOne({ orderId: body.razorpay_order_id });
    if (payment && validPaymentSignature(payment.orderId, body.razorpay_payment_id, body.razorpay_signature)) {
      await markPaid(payment.orderId, { paymentId: body.razorpay_payment_id, by: "redirect" });
      return back("success");
    }
  }
  if (typeof orderId === "string") await markFailed(orderId, { error: typeof err.description === "string" ? err.description : "" });
  back("failed");
}));

function safeJson(s) {
  if (typeof s !== "string") return null;
  try { return JSON.parse(s); } catch { return null; }
}

// POST /api/payments/webhook: Razorpay's server-to-server events. Needs the raw body for the signature.
webhookRouter.post("/", ready, express.raw({ type: "*/*", limit: "200kb" }), asyncHandler(async (req, res) => {
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from("");
  if (!validWebhookSignature(raw, req.get("x-razorpay-signature"))) {
    return res.status(400).json({ error: "Bad signature.", code: "bad_signature" });
  }
  let event;
  try { event = JSON.parse(raw.toString("utf8")); } catch { return res.status(400).json({ error: "Bad body.", code: "bad_json" }); }

  const pay = event?.payload?.payment?.entity;
  const order = event?.payload?.order?.entity;
  const orderId = pay?.order_id || order?.id;
  if (typeof orderId === "string") {
    if ((event.event === "payment.captured" && pay?.status === "captured") || (event.event === "order.paid" && order?.status === "paid")) {
      await markPaid(orderId, { paymentId: pay?.id || null, method: pay?.method, by: "webhook" });
    } else if (event.event === "payment.failed") {
      await markFailed(orderId, { paymentId: pay?.id, error: pay?.error_description });
    }
  }
  res.json({ ok: true });
}));

export default router;
