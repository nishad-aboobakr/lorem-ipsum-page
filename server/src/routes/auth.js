import { Router } from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { HttpError, asyncHandler } from "../middleware/errors.js";
import { ready, requireAuth, signToken, applyAdminList } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });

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
  await req.user.save();
  res.json({ ok: true });
}));

export default router;
