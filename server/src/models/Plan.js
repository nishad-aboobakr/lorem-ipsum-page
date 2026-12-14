import mongoose from "mongoose";

// A membership plan members can buy. Prices are stored in paise (₹1 = 100).
const planSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  description: { type: String, trim: true, maxlength: 300, default: "" },
  amount: { type: Number, required: true, min: 100, max: 50000000 },
  currency: { type: String, default: "INR" },
  durationDays: { type: Number, required: true, min: 1, max: 3650 },
  active: { type: Boolean, default: true, index: true },
  order: { type: Number, default: 0 },
}, { timestamps: true });

planSchema.methods.toPublic = function () {
  return {
    id: this._id,
    name: this.name,
    description: this.description,
    amount: this.amount,
    currency: this.currency,
    durationDays: this.durationDays,
  };
};

planSchema.methods.toAdmin = function () {
  return { ...this.toPublic(), active: this.active, order: this.order, createdAt: this.createdAt };
};

export const Plan = mongoose.models.Plan || mongoose.model("Plan", planSchema);
