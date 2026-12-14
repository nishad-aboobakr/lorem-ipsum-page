import { Payment } from "../models/Payment.js";
import { User } from "../models/User.js";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Marks a payment paid and extends the member's access, once. Checkout, the
 * redirect and the webhook can all arrive for the same payment; only the first
 * one that flips the status grants access.
 */
export async function markPaid(orderId, { paymentId, method, by }) {
  const payment = await Payment.findOneAndUpdate(
    { orderId, status: { $ne: "paid" } },
    { $set: { status: "paid", paymentId, method: method || null, confirmedBy: by, paidAt: new Date(), error: null } },
    { returnDocument: "after" },
  );
  if (!payment) return Payment.findOne({ orderId });

  const user = await User.findById(payment.user);
  if (user) {
    const now = new Date();
    const current = user.access?.endsAt && user.access.endsAt > now ? user.access.endsAt : null;
    const endsAt = new Date((current || now).getTime() + payment.durationDays * DAY);
    user.access = { plan: payment.planName, startsAt: current ? user.access.startsAt || now : now, endsAt };
    await user.save();
    payment.accessEndsAt = endsAt;
    await payment.save();
  }
  return payment;
}

export async function markFailed(orderId, { paymentId, error }) {
  await Payment.updateOne(
    { orderId, status: "created" },
    { $set: { status: "failed", paymentId: paymentId || null, error: (error || "").slice(0, 300) || null } },
  );
}
