import { Router } from "express";
import { Image, imagePath } from "../models/Image.js";
import { Guide } from "../models/Guide.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { ready } from "../middleware/auth.js";
import { secondsLeft, validImageSignature } from "../lib/signing.js";

const router = Router();
const notFound = () => new HttpError(404, "Image not found.", "not_found");

// A published guide's thumbnail is public. Every other picture (before shots, frames,
// drafts) opens only through the signed link the API hands to people allowed to see it.
router.get("/:id", ready, asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!/^[a-f0-9]{24}$/.test(id)) throw notFound();
  const signed = validImageSignature(id, req.query.e, req.query.s);
  if (!signed && !(await Guide.exists({ "media.posterUrl": imagePath(id), status: "published" }))) throw notFound();

  const etag = `"${id}"`;
  const cache = signed ? `private, max-age=${secondsLeft(req.query.e)}` : "public, max-age=31536000, immutable";
  if (req.headers["if-none-match"] === etag) return res.set({ "Cache-Control": cache, ETag: etag }).status(304).end();
  const image = await Image.findById(id).select("data type").lean();
  if (!image) throw notFound();
  res.set({
    "Content-Type": image.type,
    "Cache-Control": cache,
    "Cross-Origin-Resource-Policy": "cross-origin",
    "X-Content-Type-Options": "nosniff",
    ETag: etag,
  });
  res.send(Buffer.from(image.data.buffer ?? image.data));
}));

export default router;
