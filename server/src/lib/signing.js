import crypto from "node:crypto";
import { config } from "../config.js";

// Member-only pictures (before shots and frames) are served only through signed links,
// so knowing or guessing a picture's id isn't enough to open it.
const DAY = 24 * 60 * 60 * 1000;
const PATH_RE = /^\/api\/images\/([a-f0-9]{24})$/;
export const SIGNED_IMAGE_RE = /^(\/api\/images\/[a-f0-9]{24})\?e=(\d+)&s=([a-f0-9]{64})$/;

const sign = (id, exp) => crypto.createHmac("sha256", config.jwtSecret).update(`image:${id}:${exp}`).digest("hex");

/** Adds a signature to an uploaded picture's path. Links stay the same for a day, so browsers can cache them. */
export function signImage(ref) {
  const m = PATH_RE.exec(ref || "");
  if (!m) return ref || "";
  const exp = (Math.floor(Date.now() / DAY) + 2) * DAY;
  return `${ref}?e=${exp}&s=${sign(m[1], exp)}`;
}

/** True when the signature matches the picture and hasn't run out. */
export function validImageSignature(id, e, s) {
  const exp = Number(e);
  if (typeof e !== "string" || !Number.isSafeInteger(exp) || exp < Date.now()) return false;
  if (typeof s !== "string" || !/^[a-f0-9]{64}$/.test(s)) return false;
  return crypto.timingSafeEqual(Buffer.from(sign(id, exp), "hex"), Buffer.from(s, "hex"));
}

/** Seconds until a signed link runs out. */
export const secondsLeft = (e) => Math.max(0, Math.floor((Number(e) - Date.now()) / 1000));

// Unsubscribe links in emails. They carry the member's id and a signature, never expire,
// and only ever turn emails off, so a leaked link can't do more than that.
const signUnsub = (userId) => crypto.createHmac("sha256", config.jwtSecret).update(`unsubscribe:new-guides:${userId}`).digest("hex");

/** The one-click unsubscribe address for a member, answered by the API itself. */
export function unsubscribeUrl(userId) {
  const id = String(userId);
  return `${config.apiUrl}/api/email/unsubscribe?u=${id}&s=${signUnsub(id)}`;
}

/** True when the unsubscribe signature matches the member id. */
export function validUnsubscribe(u, s) {
  if (typeof u !== "string" || !/^[a-f0-9]{24}$/.test(u)) return false;
  if (typeof s !== "string" || !/^[a-f0-9]{64}$/.test(s)) return false;
  return crypto.timingSafeEqual(Buffer.from(signUnsub(u), "hex"), Buffer.from(s, "hex"));
}
