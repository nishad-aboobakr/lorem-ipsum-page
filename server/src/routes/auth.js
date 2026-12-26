import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { config } from "../config.js";
import { mailReady, sendMail } from "../lib/mail.js";
import { resetPasswordEmail, verifyEmail, accountExistsEmail, signinCodeEmail } from "../lib/mail-templates.js";
import { User } from "../models/User.js";
import { HttpError, asyncHandler } from "../middleware/errors.js";
import { ready, requireAuth, signToken, applyAdminList, revokeToken } from "../middleware/auth.js";
import { rateLimit, accountGuard } from "../middleware/rateLimit.js";

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
const resetLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 5 });
const RESET_MINUTES = 30;
const VERIFY_HOURS = 48;
const verifyLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 5 });
// Sign-ups per visitor.
const signupLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10 });

/** Per-address email limit: one every 2 minutes and `perDay` a day, so nobody can flood an inbox. */
function mailThrottle(perDay = 5, GAP = 2 * 60 * 1000) {
  const daily = accountGuard({ windowMs: 24 * 60 * 60 * 1000, max: perDay });
  const last = new Map();
  /** True when an email to this address may go now (and counts it). */
  return (email) => {
    const now = Date.now();
    for (const [k, t] of last) if (now - t > GAP) last.delete(k);
    if (last.has(email) || daily.blocked(email)) return false;
    last.set(email, now);
    daily.fail(email);
    return true;
  };
}
const canSendReset = mailThrottle();
// Shared by sign-up and sign-in, which both send confirmation links.
const canSendSignupMail = mailThrottle();
// A real hash to compare against when no account exists, so a wrong email takes as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString("hex"), 12);
// Wrong passwords are counted per account and visitor, so guessing someone else's password
// from one place can't lock the real owner out.
const signinGuard = accountGuard({ windowMs: 15 * 60 * 1000, max: 8 });
// A wider limit per account, so guessing from many places is slowed too. Admin accounts skip it:
// their emailed code already stops a guessed password, and the admin email is public.
const accountWideGuard = accountGuard({ windowMs: 60 * 60 * 1000, max: 40 });
const guardKey = (email, req) => `${email}|${req.ip}`;
// Admin sign-in codes: one email a minute, 20 a day per address.
const CODE_MINUTES = 10;
const CODE_TRIES = 5;
const canSendCode = mailThrottle(20, 60 * 1000);
const codeLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });

const USED_LINK = "This reset link has expired or was already used. Please ask for a new one.";

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// Marks old sign-ins as expired; one second back so the new token issued right after still works.
const markPasswordChanged = (user) => { user.passwordChangedAt = new Date(Date.now() - 1000); };

const session = (user) => ({ token: signToken(user), user: user.toPublic() });

const VERIFY_USED = "This confirmation link has expired or was already used. Sign in with your email and password and we'll send you a new one.";

/** Stores a fresh confirmation token on the user and emails the link. Returns false when mail isn't set up. */
async function sendVerifyEmail(user) {
  if (!mailReady()) return false;
  const token = crypto.randomBytes(32).toString("hex");
  user.verifyTokenHash = hashToken(token);
  user.verifyTokenExpires = new Date(Date.now() + VERIFY_HOURS * 60 * 60 * 1000);
  await user.save();
  await sendMail({ to: user.email, ...verifyEmail({ name: user.name, link: `${config.appUrl}/verify-email?token=${token}`, hours: VERIFY_HOURS }) });
  return true;
}

// The answer is the same whether or not the email has an account, so the form can't be used to
// find out who is a member. The account only works once the emailed link is used.
router.post("/signup", signupLimiter, limiter, ready, asyncHandler(async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  // The unticked "email me about new guides" box on the sign-up form. Mails only go once the email is confirmed.
  const newGuides = req.body?.newGuideEmails === true;
  if (!name) throw new HttpError(400, "Please enter your name.", "invalid");
  if (name.length > 80) throw new HttpError(400, "Name is too long.", "invalid");
  if (!EMAIL_RE.test(email)) throw new HttpError(400, "Please enter a valid email.", "invalid");
  if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.", "invalid");
  if (!mailReady()) throw new HttpError(503, "Sign-up isn't open yet. Please try again later.", "mail_off");
  // Answer first, so the reply looks and takes the same for new and existing emails.
  res.status(202).json({ ok: true });
  try {
    if (!canSendSignupMail(email)) return;
    const existing = await User.findOne({ email });
    if (!existing) {
      const user = new User({ name, email, passwordHash: await bcrypt.hash(password, 12), emailVerified: false });
      if (newGuides) user.setNewGuideEmails(true, "signup");
      await user.save();
      await sendVerifyEmail(user);
    } else if (existing.status !== "active") {
      return;
    } else if (!existing.isEmailVerified()) {
      // Never confirmed: the newest sign-up wins, and only its link works.
      existing.name = name;
      existing.passwordHash = await bcrypt.hash(password, 12);
      if (Boolean(existing.emailPrefs?.newGuides) !== newGuides) existing.setNewGuideEmails(newGuides, "signup");
      markPasswordChanged(existing);
      await sendVerifyEmail(existing);
    } else {
      await sendMail({ to: existing.email, ...accountExistsEmail({ name: existing.name }) });
    }
  } catch (err) {
    console.error("Sign-up email failed:", err.message);
  }
}));

router.post("/signin", limiter, ready, asyncHandler(async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const key = guardKey(email, req);
  const locked = () => new HttpError(429, "Too many wrong passwords for this account. Please wait 15 minutes or reset your password.", "account_locked");
  if (signinGuard.blocked(key)) throw locked();
  const user = await User.findOne({ email });
  if (user?.role !== "admin" && accountWideGuard.blocked(email)) throw locked();
  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !passwordOk) {
    signinGuard.fail(key);
    accountWideGuard.fail(email);
    throw new HttpError(401, "Wrong email or password.", "bad_credentials");
  }
  signinGuard.clear(key);
  if (user.status !== "active") throw new HttpError(403, "This account is blocked.", "blocked");
  if (!user.isEmailVerified()) {
    // The password was right, so saying this gives nothing away. A fresh link goes out at most every 2 minutes.
    let sent = false;
    if (canSendSignupMail(email)) {
      try { sent = await sendVerifyEmail(user); } catch (err) { console.error("Confirmation email failed:", err.message); }
    }
    throw new HttpError(403, sent
      ? `Please confirm your email first. We've just sent a new link to ${user.email}. It works for ${VERIFY_HOURS} hours, so check your spam folder too.`
      : `Please confirm your email first. Use the link we emailed to ${user.email}, and check your spam folder too.`, "unverified");
  }
  await applyAdminList(user);
  // Admins finish with a code sent to their email, so a guessed or leaked password alone isn't enough.
  if (user.role === "admin" && mailReady()) return res.json(await startCodeStep(user));
  user.lastLoginAt = new Date();
  await user.save();
  res.json(session(user));
}));

/** Emails a 6-digit code (at most once a minute) and returns a one-time key for the code step. */
async function startCodeStep(user) {
  const challenge = crypto.randomBytes(32).toString("hex");
  const live = user.signinCodeHash && user.signinCodeExpires > new Date();
  let resent = false;
  if (canSendCode(user.email) || !live) {
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    user.signinCodeHash = hashToken(`${user._id}:${code}`);
    user.signinCodeExpires = new Date(Date.now() + CODE_MINUTES * 60 * 1000);
    user.signinCodeTries = 0;
    try {
      await sendMail({ to: user.email, ...signinCodeEmail({ name: user.name, code, minutes: CODE_MINUTES }) });
      resent = true;
    } catch (err) {
      console.error("Sign-in code email failed:", err.message);
      throw new HttpError(502, "We couldn't send your sign-in code just now. Please try again in a minute.", "mail_failed");
    }
  }
  // A new key each time; a code sent a moment ago still works with it.
  user.signinChallengeHash = hashToken(challenge);
  await user.save();
  return { needsCode: true, challenge, email: user.email, resent, minutes: CODE_MINUTES };
}

// Step 2 of admin sign-in: the emailed code plus the key from step 1.
router.post("/signin/code", codeLimiter, ready, asyncHandler(async (req, res) => {
  const challenge = String(req.body?.challenge || "");
  const code = String(req.body?.code || "").replace(/\s+/g, "");
  const expired = () => new HttpError(400, "This sign-in has expired. Please sign in again.", "code_expired");
  if (!/^[a-f0-9]{64}$/.test(challenge)) throw expired();
  const user = await User.findOne({ signinChallengeHash: hashToken(challenge), signinCodeExpires: { $gt: new Date() } });
  if (!user || !user.signinCodeHash) throw expired();
  if (user.status !== "active") throw new HttpError(403, "This account is blocked.", "blocked");
  const given = Buffer.from(hashToken(`${user._id}:${code}`));
  const stored = Buffer.from(user.signinCodeHash);
  if (!/^\d{6}$/.test(code) || given.length !== stored.length || !crypto.timingSafeEqual(given, stored)) {
    user.signinCodeTries += 1;
    if (user.signinCodeTries >= CODE_TRIES) {
      user.signinCodeHash = user.signinChallengeHash = user.signinCodeExpires = null;
      await user.save();
      throw new HttpError(400, "Too many wrong codes. Please sign in again for a new one.", "code_expired");
    }
    await user.save();
    throw new HttpError(400, "That code isn't right. Check the latest email and try again.", "bad_code");
  }
  // Use the code up so it can't work twice.
  const used = await User.findOneAndUpdate(
    { _id: user._id, signinCodeHash: user.signinCodeHash },
    { $set: { signinCodeHash: null, signinChallengeHash: null, signinCodeExpires: null, signinCodeTries: 0, lastLoginAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!used) throw expired();
  res.json(session(used));
}));

// Signs out this device on the server too, not just in the browser.
router.post("/signout", ready, requireAuth, asyncHandler(async (req, res) => {
  await revokeToken(req.user.$locals.token);
  res.json({ ok: true });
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
  // Too many requests for one address are dropped quietly, with the same answer as a sent email.
  const now = Date.now();
  if (!canSendReset(email)) return res.json({ ok: true });
  // The answer goes out before the email is sent, so it looks and takes the same whether or not the account exists.
  res.json({ ok: true });
  try {
    const user = await User.findOne({ email, status: "active" });
    if (!user) return;
    const token = crypto.randomBytes(32).toString("hex");
    user.resetTokenHash = hashToken(token);
    user.resetTokenExpires = new Date(now + RESET_MINUTES * 60 * 1000);
    await user.save();
    const link = `${config.appUrl}/reset-password?token=${token}`;
    await sendMail({ to: user.email, ...resetPasswordEmail({ name: user.name, link, minutes: RESET_MINUTES }) });
  } catch (err) {
    console.error("Reset email failed:", err.message);
  }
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
    // The link reached this inbox, so it also confirms the email.
    { $set: { resetTokenHash: null, resetTokenExpires: null, emailVerified: true, verifyTokenHash: null, verifyTokenExpires: null } },
    { returnDocument: "after" },
  );
  if (!user) throw new HttpError(400, USED_LINK, "bad_token");
  if (user.status !== "active") throw new HttpError(403, "This account is blocked.", "blocked");
  user.passwordHash = await bcrypt.hash(password, 12);
  markPasswordChanged(user);
  user.lastLoginAt = new Date();
  await user.save();
  signinGuard.clear(guardKey(user.email, req));
  accountWideGuard.clear(user.email);
  await applyAdminList(user);
  res.json(session(user));
}));

// Confirms the email with the link sent at sign up, then signs in.
router.post("/verify", limiter, ready, asyncHandler(async (req, res) => {
  const token = String(req.body?.token || "");
  if (!/^[a-f0-9]{64}$/.test(token)) throw new HttpError(400, VERIFY_USED, "bad_token");
  const user = await User.findOneAndUpdate(
    { verifyTokenHash: hashToken(token), verifyTokenExpires: { $gt: new Date() } },
    { $set: { emailVerified: true, verifyTokenHash: null, verifyTokenExpires: null } },
    { returnDocument: "after" },
  );
  if (!user) throw new HttpError(400, VERIFY_USED, "bad_token");
  if (user.status !== "active") throw new HttpError(403, "This account is blocked.", "blocked");
  await applyAdminList(user);
  res.json(session(user));
}));

// Sends a new confirmation link to the signed-in member.
router.post("/verify/resend", verifyLimiter, ready, requireAuth, asyncHandler(async (req, res) => {
  if (req.user.isEmailVerified()) return res.json({ ok: true, alreadyVerified: true });
  let sent;
  try {
    sent = await sendVerifyEmail(req.user);
  } catch (err) {
    console.error("Confirmation email failed:", err.message);
    throw new HttpError(502, "We couldn't send the email just now. Please try again in a few minutes.", "mail_failed");
  }
  if (!sent) throw new HttpError(503, "Email isn't set up yet. Please contact us.", "mail_off");
  res.json({ ok: true });
}));

export default router;
