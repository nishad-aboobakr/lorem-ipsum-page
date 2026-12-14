import { Router } from "express";
import mongoose from "mongoose";
import { Category } from "../models/Category.js";
import { Guide } from "../models/Guide.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { slugify, str } from "../lib/text.js";

const router = Router();

function parseId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Category not found.", "not_found");
  return id;
}

async function uniqueSlug(base, exceptId) {
  const root = slugify(base) || "category";
  let slug = root;
  for (let n = 2; await Category.exists({ slug, _id: { $ne: exceptId } }); n++) slug = `${root}-${n}`;
  return slug;
}

router.get("/", asyncHandler(async (req, res) => {
  const [cats, counts] = await Promise.all([
    Category.find().sort({ order: 1, name: 1 }),
    Guide.aggregate([{ $group: { _id: "$category", n: { $sum: 1 } } }]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json({ categories: cats.map((c) => c.toPublic(byId.get(c._id.toString()) || 0)) });
}));

router.post("/", asyncHandler(async (req, res) => {
  const name = str(req.body?.name, "Name", 60);
  if (!name) throw new HttpError(400, "Give the category a name.", "invalid");
  const order = Number.isFinite(req.body?.order) ? req.body.order : await Category.countDocuments();
  const cat = await Category.create({ name, slug: await uniqueSlug(req.body?.slug || name), order });
  res.status(201).json({ category: cat.toPublic(0) });
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  const cat = await Category.findById(parseId(req.params.id));
  if (!cat) throw new HttpError(404, "Category not found.", "not_found");
  if (req.body?.name !== undefined) {
    const name = str(req.body.name, "Name", 60);
    if (!name) throw new HttpError(400, "Give the category a name.", "invalid");
    cat.name = name;
  }
  if (req.body?.slug !== undefined) cat.slug = await uniqueSlug(req.body.slug || cat.name, cat._id);
  if (Number.isFinite(req.body?.order)) cat.order = req.body.order;
  await cat.save();
  res.json({ category: cat.toPublic() });
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const inUse = await Guide.countDocuments({ category: id });
  if (inUse) {
    throw new HttpError(409, `${inUse} guide${inUse === 1 ? " uses" : "s use"} this category. Move them first.`, "in_use");
  }
  const gone = await Category.findByIdAndDelete(id);
  if (!gone) throw new HttpError(404, "Category not found.", "not_found");
  res.json({ ok: true });
}));

export default router;
