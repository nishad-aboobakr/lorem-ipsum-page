import mongoose from "mongoose";

// One record per checkout attempt. The plan's name, price and length are copied
// so later edits to the plan don't change what this payment bought.
const paymentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: "Plan", default: null },
  planName: { type: String, required: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: "INR" },
  durationDays: { type: Number, required: true },
  orderId: { type: String, required: true, unique: true },
  paymentId: { type: String, default: null },
  status: { type: String, enum: ["created", "paid", "failed"], default: "created", index: true },
  method: { type: String, default: null },
  error: { type: String, default: null },
  confirmedBy: { type: String, enum: [null, "checkout", "redirect", "webhook"], default: null },
  paidAt: { type: Date, default: null },
  accessEndsAt: { type: Date, default: null },
}, { timestamps: true });

export const Payment = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
