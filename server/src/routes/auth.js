import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { config } from "../config.js";
import { mailReady, sendMail } from "../lib/mail.js";
import { resetPasswordEmail } from "../lib/mail-templates.js";
import { User } from "../models/User.js";
import { HttpError, asyncHandler } from "../middleware/errors.js";
import { ready, requireAuth, signToken, applyAdminList } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
const resetLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 5 });
const RESET_MINUTES = 30;

const USED_LINK = "This reset link has expired or was already used. Please ask for a new one.";

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// Marks old sign-ins as expired; one second back so the new token issued right after still works.
const markPasswordChanged = (user) => { user.passwordChangedAt = new Date(Date.now() - 1000); };

const session = (user) => ({ token: signToken(user), user: user.toPublic() });

router.post("/signup", limiter, ready, asyncHandler(async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  if (!name) throw new HttpError(400, "Please enter your name.", "invalid");
  if (name.length > 80) throw new HttpError(400, "Name is too long.", "invalid");
  if (!EMAIL_RE.test(email)) throw new HttpError(400, "Please enter a valid email.", "invalid");
  if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.", "invalid");
  if (await User.exists({ email })) throw new HttpError(409, "An account with this email already exists.", "exists");
  let user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), lastLoginAt: new Date() });
  user = await applyAdminList(user);
  res.status(201).json(session(user));
}));

router.post("/signin", limiter, ready, asyncHandler(async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "Wrong email or password.", "bad_credentials");
  }
  if (user.status !== "active") throw new HttpError(403, "This account is blocked.", "blocked");
  user.lastLoginAt = new Date();
  await user.save();
  await applyAdminList(user);
  res.json(session(user));
}));

router.get("/me", ready, requireAuth, (req, res) => {
  res.json({ user: req.user.toPublic() });
});

router.post("/password", limiter, ready, requireAuth, asyncHandler(async (req, res) => {
  const current = String(req.body?.currentPassword || "");
  const next = String(req.body?.newPassword || "");
  if (!(await bcrypt.compare(current, req.user.passwordHash))) {
    throw new HttpError(400, "Your current password is wrong.", "bad_credentials");
  }
  if (next.length < 8) throw new HttpError(400, "New password must be at least 8 characters.", "invalid");
  req.user.passwordHash = await bcrypt.hash(next, 12);
  req.user.resetTokenHash = null;
  req.user.resetTokenExpires = null;
  markPasswordChanged(req.user);
  await req.user.save();
  res.json(session(req.user));
}));

// Step 1: email a reset link. The answer is the same whether or not the account exists.
router.post("/forgot", resetLimiter, ready, asyncHandler(async (req, res) => {
  if (!mailReady()) throw new HttpError(503, "Password reset by email isn't set up yet. Please contact us.", "mail_off");
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new HttpError(400, "Please enter a valid email.", "invalid");
  const user = await User.findOne({ email, status: "active" });
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    user.resetTokenHash = hashToken(token);
    user.resetTokenExpires = new Date(Date.now() + RESET_MINUTES * 60 * 1000);
    await user.save();
    const link = `${config.appUrl}/reset-password?token=${token}`;
    try {
      await sendMail({ to: user.email, ...resetPasswordEmail({ name: user.name, link, minutes: RESET_MINUTES }) });
    } catch (err) {
      console.error("Reset email failed:", err.message);
      throw new HttpError(502, "We couldn't send the email just now. Please try again in a few minutes.", "mail_failed");
    }
  }
  res.json({ ok: true });
}));

// Lets the reset page tell at once whether a link still works, before showing the form.
router.post("/reset/check", limiter, ready, asyncHandler(async (req, res) => {
  const token = String(req.body?.token || "");
  const ok = /^[a-f0-9]{64}$/.test(token)
    && (await User.exists({ resetTokenHash: hashToken(token), resetTokenExpires: { $gt: new Date() }, status: "active" }));
  if (!ok) throw new HttpError(400, USED_LINK, "bad_token");
  res.json({ ok: true });
}));

// Step 2: set the new password with the emailed token, then sign in.
router.post("/reset", limiter, ready, asyncHandler(async (req, res) => {
  const token = String(req.body?.token || "");
  const password = String(req.body?.password || "");
  if (!/^[a-f0-9]{64}$/.test(token)) throw new HttpError(400, "This reset link isn't valid. Please ask for a new one.", "bad_token");
  if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.", "invalid");
  // Use the link up in the same step that finds it, so it can never work a second time,
  // not even for two requests sent at once.
  const user = await User.findOneAndUpdate(
    { resetTokenHash: hashToken(token), resetTokenExpires: { $gt: new Date() } },
    { $set: { resetTokenHash: null, resetTokenExpires: null } },
    { new: true },
  );
  if (!user) throw new HttpError(400, USED_LINK, "bad_token");
  if (user.status !== "active") throw new HttpError(403, "This account is blocked.", "blocked");
  user.passwordHash = await bcrypt.hash(password, 12);
  markPasswordChanged(user);
  user.lastLoginAt = new Date();
  await user.save();
  await applyAdminList(user);
  res.json(session(user));
}));

export default router;
