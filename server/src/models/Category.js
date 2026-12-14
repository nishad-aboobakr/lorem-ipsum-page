import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

categorySchema.methods.toPublic = function toPublic(guideCount) {
  const out = { id: this._id.toString(), name: this.name, slug: this.slug, order: this.order };
  if (guideCount !== undefined) out.guideCount = guideCount;
  return out;
};

export const Category = mongoose.models.Category || mongoose.model("Category", categorySchema);
