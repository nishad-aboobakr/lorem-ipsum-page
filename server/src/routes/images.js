import { Router } from "express";
import mongoose from "mongoose";
import { Image } from "../models/Image.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { ready } from "../middleware/auth.js";

const router = Router();

// Images never change once stored (a new upload gets a new id), so browsers may keep them for a year.
router.get("/:id", ready, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, "Image not found.", "not_found");
  const etag = `"${req.params.id}"`;
  if (req.headers["if-none-match"] === etag) return res.status(304).end();
  const image = await Image.findById(req.params.id).select("data type").lean();
  if (!image) throw new HttpError(404, "Image not found.", "not_found");
  res.set({
    "Content-Type": image.type,
    "Cache-Control": "public, max-age=31536000, immutable",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "X-Content-Type-Options": "nosniff",
    ETag: etag,
  });
  res.send(Buffer.from(image.data.buffer ?? image.data));
}));

export default router;
