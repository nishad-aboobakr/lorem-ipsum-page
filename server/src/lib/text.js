import { HttpError } from "../middleware/errors.js";
import { SIGNED_IMAGE_RE } from "./signing.js";

export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Trimmed string, or "" when missing. Throws when longer than max. */
export function str(value, field, max) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new HttpError(400, `${field} must be text.`, "invalid");
  const out = value.trim();
  if (out.length > max) throw new HttpError(400, `${field} is too long (max ${max} characters).`, "invalid");
  return out;
}

/** An http(s) link, or "" when empty. */
export function url(value, field) {
  const out = str(value, field, 2000);
  if (!out) return "";
  try {
    const u = new URL(out);
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
  } catch {
    throw new HttpError(400, `${field} must be a web link starting with https://.`, "invalid");
  }
  return out;
}

/** A picture: an uploaded one (/api/images/<id>) or an https link; "" when empty. */
export function imageRef(value, field) {
  const out = str(value, field, 2000);
  if (!out) return "";
  if (/^\/api\/images\/[a-f0-9]{24}$/.test(out)) return out;
  // The admin pages get signed links; only the plain path is stored.
  const signed = SIGNED_IMAGE_RE.exec(out);
  if (signed) return signed[1];
  return url(out, field);
}

export function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
