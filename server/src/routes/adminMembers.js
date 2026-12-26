import { Router } from "express";
import mongoose from "mongoose";
import { User } from "../models/User.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { escapeRegex, str } from "../lib/text.js";
import { config } from "../config.js";

const router = Router();

function parseId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Member not found.", "not_found");
  return id;
}

function toAdmin(user) {
  return {
    ...user.toPublic(),
    status: user.status,
    access: {
      active: user.hasActiveAccess(),
      plan: user.access?.plan || null,
      startsAt: user.access?.startsAt || null,
      endsAt: user.access?.endsAt || null,
    },
    lastLoginAt: user.lastLoginAt,
    savedCount: user.savedGuides?.length || 0,
    // Whether they get new-guide emails, and when and where they last turned them on or off.
    emails: {
      newGuides: Boolean(user.emailPrefs?.newGuides),
      changedAt: user.emailPrefs?.newGuidesChangedAt || null,
      source: user.emailPrefs?.newGuidesSource || null,
    },
    listedAdmin: config.adminEmails.includes(user.email),
  };
}

// GET /api/admin/members?q=&role=&status=&access=active|none&page=&limit=
router.get("/", asyncHandler(async (req, res) => {
  const filter = {};
  const q = str(req.query.q, "Search", 100);
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: re }, { email: re }];
  }
  if (req.query.role === "admin" || req.query.role === "member") filter.role = req.query.role;
  if (req.query.status === "active" || req.query.status === "blocked") filter.status = req.query.status;
  if (req.query.emails === "on") filter["emailPrefs.newGuides"] = true;
  if (req.query.emails === "off") filter["emailPrefs.newGuides"] = { $ne: true };
  if (req.query.access === "active") filter["access.endsAt"] = { $gt: new Date() };
  if (req.query.access === "none") filter.$and = [{ $or: [{ "access.endsAt": null }, { "access.endsAt": { $lte: new Date() } }] }];

  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ members: items.map(toAdmin), total, page, limit });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const user = await User.findById(parseId(req.params.id));
  if (!user) throw new HttpError(404, "Member not found.", "not_found");
  res.json({ member: toAdmin(user) });
}));

function parseDate(value, field) {
  if (value === null || value === "") return null;
  const d = new Date(value);
  if (typeof value !== "string" || Number.isNaN(d.getTime())) throw new HttpError(400, `${field} must be a date.`, "invalid");
  return d;
}

// PATCH /api/admin/members/:id  { role?, status?, access?: { plan, endsAt } | null }
router.patch("/:id", asyncHandler(async (req, res) => {
  const user = await User.findById(parseId(req.params.id));
  if (!user) throw new HttpError(404, "Member not found.", "not_found");
  const body = req.body || {};
  const self = user._id.equals(req.user._id);

  if (body.role !== undefined) {
    if (body.role !== "admin" && body.role !== "member") throw new HttpError(400, "Role must be admin or member.", "invalid");
    if (body.role === "member" && user.role === "admin") {
      if (self) throw new HttpError(400, "You can't remove your own admin role.", "self");
      if (config.adminEmails.includes(user.email)) {
        throw new HttpError(400, "This email is in ADMIN_EMAILS on the server, so it becomes admin again on sign in. Remove it there first.", "listed_admin");
      }
      if ((await User.countDocuments({ role: "admin", status: "active" })) <= 1) {
        throw new HttpError(400, "Keep at least one admin.", "last_admin");
      }
    }
    user.role = body.role;
  }

  if (body.status !== undefined) {
    if (body.status !== "active" && body.status !== "blocked") throw new HttpError(400, "Status must be active or blocked.", "invalid");
    if (self && body.status === "blocked") throw new HttpError(400, "You can't block yourself.", "self");
    user.status = body.status;
  }

  if (body.access !== undefined) {
    if (body.access === null) {
      user.access = { plan: null, startsAt: null, endsAt: null };
    } else {
      const endsAt = parseDate(body.access.endsAt, "Access end date");
      if (!endsAt || endsAt <= new Date()) throw new HttpError(400, "Pick an end date in the future.", "invalid");
      user.access = {
        plan: str(body.access.plan, "Plan", 40) || "manual",
        startsAt: user.access?.endsAt && user.access.endsAt > new Date() ? user.access.startsAt : new Date(),
        endsAt,
      };
    }
  }

  await user.save();
  res.json({ member: toAdmin(user) });
}));

export default router;
