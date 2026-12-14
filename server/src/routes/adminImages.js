import { Router } from "express";
import { Image, imagePath } from "../models/Image.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { signImage } from "../lib/signing.js";

const router = Router();
const MAX_BYTES = 1.5 * 1024 * 1024;

// Checks the file's first bytes, so a renamed file of another kind is refused.
function sniff(buf) {
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.readUInt32BE(0) === 0x89504e47) return "image/png";
  return null;
}

const dim = (v) => Math.max(0, Math.min(10000, parseInt(v, 10) || 0));

// Body: { data: "data:image/webp;base64,...", width, height }
router.post("/", asyncHandler(async (req, res) => {
  const match = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body?.data || ""));
  if (!match) throw new HttpError(400, "Upload a WebP, JPEG or PNG picture.", "invalid");
  const buf = Buffer.from(match[2], "base64");
  if (buf.length > MAX_BYTES) throw new HttpError(413, "That picture is too big even after shrinking. Try a smaller one.", "too_big");
  const type = sniff(buf);
  if (!type) throw new HttpError(400, "That file isn't a WebP, JPEG or PNG picture.", "invalid");
  const image = await Image.create({
    data: buf, type, size: buf.length,
    width: dim(req.body?.width), height: dim(req.body?.height),
    createdBy: req.user._id,
  });
  res.status(201).json({ url: signImage(imagePath(image._id)), size: buf.length });
}));

export default router;
