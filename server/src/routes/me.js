import { Router } from "express";
import mongoose from "mongoose";
import { Guide } from "../models/Guide.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { ready, requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(ready, requireAuth);

const MAX_SAVED = 500;

router.get("/saved", asyncHandler(async (req, res) => {
  const ids = req.user.savedGuides || [];
  const guides = await Guide.find({ _id: { $in: ids }, status: "published" }).populate("category", "name slug");
  // Newest saved first.
  const order = new Map(ids.map((id, i) => [id.toString(), i]));
  guides.sort((a, b) => order.get(b._id.toString()) - order.get(a._id.toString()));
  res.json({ guides: guides.map((g) => g.toMember(req.user)) });
}));

router.put("/saved/:guideId", asyncHandler(async (req, res) => {
  const { guideId } = req.params;
  if (!mongoose.isValidObjectId(guideId) || !(await Guide.exists({ _id: guideId, status: "published" }))) {
    throw new HttpError(404, "Guide not found.", "not_found");
  }
  const user = req.user;
  if (!user.savedGuides.some((id) => id.equals(guideId))) {
    if (user.savedGuides.length >= MAX_SAVED) throw new HttpError(400, "You've saved the most guides allowed.", "limit");
    user.savedGuides.push(guideId);
    await user.save();
  }
  res.json({ saved: true });
}));

router.delete("/saved/:guideId", asyncHandler(async (req, res) => {
  const { guideId } = req.params;
  if (mongoose.isValidObjectId(guideId)) {
    req.user.savedGuides = req.user.savedGuides.filter((id) => !id.equals(guideId));
    await req.user.save();
  }
  res.json({ saved: false });
}));

export default router;
