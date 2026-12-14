import jwt from "jsonwebtoken";
import { config, isConfigured } from "../config.js";
import { dbReady } from "../db.js";
import { User } from "../models/User.js";
import { HttpError, asyncHandler } from "./errors.js";

export function ready(req, res, next) {
  if (!isConfigured()) return next(new HttpError(503, "Server is not configured yet.", "not_configured"));
  if (!dbReady()) return next(new HttpError(503, "Database is not connected yet.", "db_down"));
  next();
}

export const signToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, config.jwtSecret, { expiresIn: config.tokenTtl });

const bearer = (req) => (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();

async function loadUser(token) {
  if (!token) return null;
  try {
    const { sub, iat } = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(sub);
    // Tokens issued before the last password change no longer count.
    if (user?.passwordChangedAt && iat * 1000 < user.passwordChangedAt.getTime()) return null;
    return user;
  } catch {
    return null;
  }
}

// Sets req.user when a valid token is sent; never fails.
export const optionalAuth = asyncHandler(async (req, res, next) => {
  const user = await loadUser(bearer(req));
  req.user = user && user.status === "active" ? user : null;
  next();
});

export const requireAuth = asyncHandler(async (req, res, next) => {
  const user = await loadUser(bearer(req));
  if (!user) throw new HttpError(401, "Please sign in again.", "unauthorized");
  if (user.status !== "active") throw new HttpError(403, "This account is blocked.", "blocked");
  req.user = user;
  next();
});

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") return next(new HttpError(403, "Admins only.", "forbidden"));
  next();
}

// Promotes an account to admin when its email is listed in ADMIN_EMAILS, but only once
// the owner has confirmed the email, so nobody can claim an admin address by signing up with it.
export async function applyAdminList(user) {
  if (user.role !== "admin" && user.isEmailVerified() && config.adminEmails.includes(user.email)) {
    user.role = "admin";
    await user.save();
  }
  return user;
}
