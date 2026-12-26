import { Router } from "express";
import mongoose from "mongoose";
import { Guide } from "../models/Guide.js";
import { Category } from "../models/Category.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { escapeRegex, imageRef, slugify, str, url } from "../lib/text.js";
import { Image, IMAGE_PATH_RE } from "../models/Image.js";
import { announceDueGuides } from "../lib/announce.js";

const router = Router();
const MAX_ITEMS = 50;

async function findGuide(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Guide not found.", "not_found");
  const guide = await Guide.findById(id).populate("category", "name slug");
  if (!guide) throw new HttpError(404, "Guide not found.", "not_found");
  return guide;
}

async function uniqueSlug(base, exceptId) {
  const root = slugify(base) || "guide";
  let slug = root;
  for (let n = 2; await Guide.exists({ slug, _id: { $ne: exceptId } }); n++) slug = `${root}-${n}`;
  return slug;
}

function list(value, field, maxItems, maxLen) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new HttpError(400, `${field} must be a list.`, "invalid");
  const out = [...new Set(value.map((v) => str(v, field, maxLen)).filter(Boolean))];
  if (out.length > maxItems) throw new HttpError(400, `Too many ${field.toLowerCase()} (max ${maxItems}).`, "invalid");
  return out;
}

function prompts(value) {
  if (!Array.isArray(value)) throw new HttpError(400, "Prompts must be a list.", "invalid");
  if (value.length > MAX_ITEMS) throw new HttpError(400, `Too many prompts (max ${MAX_ITEMS}).`, "invalid");
  return value.map((p, i) => {
    const text = str(p?.text, `Prompt ${i + 1}`, 8000);
    if (!text) throw new HttpError(400, `Prompt ${i + 1} is empty.`, "invalid");
    const item = { label: str(p?.label, `Prompt ${i + 1} label`, 120), tool: str(p?.tool, `Prompt ${i + 1} tool`, 60), text };
    if (p?.id && mongoose.isValidObjectId(p.id)) item._id = p.id;
    return item;
  });
}

function steps(value) {
  if (!Array.isArray(value)) throw new HttpError(400, "Steps must be a list.", "invalid");
  if (value.length > MAX_ITEMS) throw new HttpError(400, `Too many steps (max ${MAX_ITEMS}).`, "invalid");
  return value.map((s, i) => {
    const title = str(s?.title, `Step ${i + 1} title`, 160);
    if (!title) throw new HttpError(400, `Step ${i + 1} needs a title.`, "invalid");
    const item = { title, body: str(s?.body, `Step ${i + 1}`, 8000), tool: str(s?.tool, `Step ${i + 1} tool`, 60) };
    if (s?.id && mongoose.isValidObjectId(s.id)) item._id = s.id;
    return item;
  });
}

/** Reads a list of small objects, dropping fully empty rows; required fields must be filled in. */
function rows(value, field, max, shape) {
  if (!Array.isArray(value)) throw new HttpError(400, `${field} must be a list.`, "invalid");
  const out = [];
  for (const [i, raw] of value.entries()) {
    const row = {};
    for (const [key, spec] of Object.entries(shape)) row[key] = spec.read(raw?.[key], `${field} ${i + 1} ${spec.name}`);
    if (Object.values(row).every((v) => !v)) continue;
    for (const [key, spec] of Object.entries(shape)) {
      if (spec.required && !row[key]) throw new HttpError(400, `${field} ${i + 1} needs ${spec.name}.`, "invalid");
    }
    out.push(row);
  }
  if (out.length > max) throw new HttpError(400, `Too many ${field.toLowerCase()} items (max ${max}).`, "invalid");
  return out;
}

const text = (name, max, required = false) => ({ name, required, read: (v, f) => str(v, f, max) });
const link = (name, required = false) => ({ name, required, read: (v, f) => url(v, f) });
const picture = (name, required = false) => ({ name, required, read: (v, f) => imageRef(v, f) });
const NOTE = { title: text("a title", 120, true), body: text("text", 1000) };

const mediaRefs = (guide) => guide.imageRefs();

/** Deletes uploaded pictures from the list that no guide uses any more. */
async function dropUnusedImages(paths) {
  for (const path of new Set(paths)) {
    const m = IMAGE_PATH_RE.exec(path || "");
    if (!m) continue;
    const used = await Guide.exists({ $or: [{ "media.posterUrl": path }, { "media.beforeUrl": path }, { "stills.imageUrl": path }] });
    if (!used) await Image.deleteOne({ _id: m[1] });
  }
}

/** Copies the editable fields from a request body onto a guide. */
async function applyBody(guide, body = {}) {
  if (body.title !== undefined) {
    const title = str(body.title, "Title", 140);
    if (!title) throw new HttpError(400, "Give the guide a title.", "invalid");
    guide.title = title;
  }
  if (body.slug !== undefined || !guide.slug) {
    guide.slug = await uniqueSlug(body.slug || guide.title, guide._id);
  }
  if (body.summary !== undefined) guide.summary = str(body.summary, "Summary", 400);
  if (body.category !== undefined) {
    if (body.category === null || body.category === "") guide.category = null;
    else {
      if (!mongoose.isValidObjectId(body.category) || !(await Category.exists({ _id: body.category }))) {
        throw new HttpError(400, "That category doesn't exist.", "invalid");
      }
      guide.category = body.category;
    }
  }
  const tags = list(body.tags, "Tags", 20, 40);
  if (tags) guide.tags = tags.map((t) => t.toLowerCase());
  const tools = list(body.tools, "Tools", 20, 60);
  if (tools) guide.tools = tools;
  if (body.access !== undefined) {
    if (!["free", "members"].includes(body.access)) throw new HttpError(400, "Access must be free or members.", "invalid");
    guide.access = body.access;
  }
  if (body.freeNote !== undefined) guide.freeNote = str(body.freeNote, "What's free", 160);
  if (body.freeUntil !== undefined) {
    if (body.freeUntil === null || body.freeUntil === "") guide.freeUntil = null;
    else {
      const d = new Date(body.freeUntil);
      if (Number.isNaN(d.getTime())) throw new HttpError(400, "Free until must be a date.", "invalid");
      guide.freeUntil = d;
    }
  }
  if (body.media !== undefined) {
    guide.media = {
      posterUrl: imageRef(body.media?.posterUrl, "Thumbnail"),
      beforeUrl: imageRef(body.media?.beforeUrl, "Before picture"),
      reelUrl: url(body.media?.reelUrl, "Reel link"),
    };
  }
  if (body.needs !== undefined) guide.needs = rows(body.needs, "Before you start", 12, NOTE);
  if (body.stills !== undefined) {
    guide.stills = rows(body.stills, "Still", 12, { imageUrl: picture("a picture", true), title: text("a title", 120), caption: text("a caption", 300) });
  }
  if (body.stats !== undefined) guide.stats = rows(body.stats, "Number", 6, { value: text("a value", 20, true), label: text("a label", 60, true) });
  if (body.beats !== undefined) {
    guide.beats = rows(body.beats, "Timeline", 30, { start: text("a start time", 10), end: text("an end time", 10), title: text("a title", 120, true), body: text("text", 600) });
  }
  if (body.takeaways !== undefined) guide.takeaways = rows(body.takeaways, "Why it works", 12, NOTE);
  if (body.downloads !== undefined) {
    guide.downloads = rows(body.downloads, "Download", 10, { name: text("a name", 120, true), description: text("a description", 300), size: text("a size", 20), url: link("a link", true) });
  }
  if (body.prompts !== undefined) guide.prompts = prompts(body.prompts);
  if (body.steps !== undefined) guide.steps = steps(body.steps);
}

router.get("/", asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status === "draft" || req.query.status === "published") filter.status = req.query.status;
  if (typeof req.query.category === "string" && mongoose.isValidObjectId(req.query.category)) filter.category = req.query.category;
  const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 80) : "";
  if (q) filter.title = { $regex: escapeRegex(q), $options: "i" };
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
  const [items, total] = await Promise.all([
    Guide.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).populate("category", "name"),
    Guide.countDocuments(filter),
  ]);
  res.json({ guides: items.map((g) => g.toListItem()), total, page, limit });
}));

router.post("/", asyncHandler(async (req, res) => {
  const guide = new Guide({ createdBy: req.user._id, updatedBy: req.user._id });
  if (req.body?.title === undefined) throw new HttpError(400, "Give the guide a title.", "invalid");
  await applyBody(guide, req.body);
  await guide.save();
  await guide.populate("category", "name slug");
  res.status(201).json({ guide: guide.toAdmin() });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  res.json({ guide: (await findGuide(req.params.id)).toAdmin() });
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  const guide = await findGuide(req.params.id);
  const before = mediaRefs(guide);
  await applyBody(guide, req.body);
  if (guide.status === "published") {
    const problems = guide.publishProblems();
    if (problems.length) throw new HttpError(400, `A published guide can't be saved like this: ${problems.join(" ")}`, "invalid");
  }
  guide.updatedBy = req.user._id;
  await guide.save();
  await dropUnusedImages(before.filter((p) => !mediaRefs(guide).includes(p)));
  await guide.populate("category", "name slug");
  res.json({ guide: guide.toAdmin() });
}));

router.post("/:id/publish", asyncHandler(async (req, res) => {
  const guide = await findGuide(req.params.id);
  const problems = guide.publishProblems();
  if (problems.length) throw new HttpError(400, `Not ready to publish. ${problems.join(" ")}`, "not_ready");
  guide.status = "published";
  guide.publishedAt = guide.publishedAt || new Date();
  guide.updatedBy = req.user._id;
  await guide.save();
  res.json({ guide: guide.toAdmin() });
  // The database listener sends it too; this is a second trigger in case the listener is down. It sends once either way.
  announceDueGuides();
}));

router.post("/:id/unpublish", asyncHandler(async (req, res) => {
  const guide = await findGuide(req.params.id);
  guide.status = "draft";
  guide.updatedBy = req.user._id;
  await guide.save();
  res.json({ guide: guide.toAdmin() });
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  const guide = await findGuide(req.params.id);
  const refs = mediaRefs(guide);
  await guide.deleteOne();
  await dropUnusedImages(refs);
  res.json({ ok: true });
}));

export default router;
