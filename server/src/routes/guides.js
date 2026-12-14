import { Router } from "express";
import { Guide } from "../models/Guide.js";
import { Category } from "../models/Category.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { ready, optionalAuth } from "../middleware/auth.js";
import { escapeRegex } from "../lib/text.js";

// Public library. Anyone can browse; the API leaves out what a visitor isn't entitled to.
const router = Router();
router.use(ready, optionalAuth);

router.get("/categories", asyncHandler(async (req, res) => {
  const [cats, counts] = await Promise.all([
    Category.find().sort({ order: 1, name: 1 }),
    Guide.aggregate([{ $match: { status: "published" } }, { $group: { _id: "$category", n: { $sum: 1 } } }]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json({
    categories: cats
      .map((c) => ({ name: c.name, slug: c.slug, guideCount: byId.get(c._id.toString()) || 0 }))
      .filter((c) => c.guideCount > 0),
  });
}));

router.get("/guides", asyncHandler(async (req, res) => {
  const filter = { status: "published" };
  if (typeof req.query.category === "string" && req.query.category) {
    const cat = await Category.findOne({ slug: req.query.category.toLowerCase() });
    if (!cat) return res.json({ guides: [], total: 0, page: 1, limit: 24 });
    filter.category = cat._id;
  }
  const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 80) : "";
  if (q) {
    const rx = { $regex: escapeRegex(q), $options: "i" };
    filter.$or = [{ title: rx }, { tools: rx }, { tags: rx }];
  }
  if (req.query.access === "free") filter.access = "free";
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(req.query.limit, 10) || 24));
  const [items, total] = await Promise.all([
    Guide.find(filter).sort({ publishedAt: -1 }).skip((page - 1) * limit).limit(limit).populate("category", "name slug"),
    Guide.countDocuments(filter),
  ]);
  res.json({ guides: items.map((g) => g.toMember(req.user)), total, page, limit });
}));

router.get("/guides/:slug", asyncHandler(async (req, res) => {
  const slug = String(req.params.slug).toLowerCase();
  const guide = await Guide.findOne({ slug, status: "published" }).populate("category", "name slug");
  if (!guide) throw new HttpError(404, "Guide not found.", "not_found");
  res.json({ guide: guide.toMember(req.user, { full: true }) });
}));

export default router;
