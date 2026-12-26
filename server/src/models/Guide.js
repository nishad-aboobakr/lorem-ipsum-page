import mongoose from "mongoose";
import { signImage } from "../lib/signing.js";

const promptSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, maxlength: 120, default: "" },
    tool: { type: String, trim: true, maxlength: 60, default: "" },
    text: { type: String, required: true, maxlength: 8000 },
  },
  { _id: true },
);

const stepSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, maxlength: 8000, default: "" },
    tool: { type: String, trim: true, maxlength: 60, default: "" },
  },
  { _id: true },
);

// Short titled items: "Before you start" needs and "Why it works" takeaways.
const noteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, trim: true, maxlength: 1000, default: "" },
  },
  { _id: false },
);

const stillSchema = new mongoose.Schema(
  {
    imageUrl: { type: String, required: true },
    title: { type: String, trim: true, maxlength: 120, default: "" },
    caption: { type: String, trim: true, maxlength: 300, default: "" },
  },
  { _id: false },
);

const statSchema = new mongoose.Schema(
  {
    value: { type: String, required: true, trim: true, maxlength: 20 },
    label: { type: String, required: true, trim: true, maxlength: 60 },
  },
  { _id: false },
);

// One moment of the reel's timeline, e.g. 0:00 to 0:02.
const beatSchema = new mongoose.Schema(
  {
    start: { type: String, trim: true, maxlength: 10, default: "" },
    end: { type: String, trim: true, maxlength: 10, default: "" },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, trim: true, maxlength: 600, default: "" },
  },
  { _id: false },
);

// A file kept elsewhere (Drive, Dropbox...), linked for members to download.
const downloadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 300, default: "" },
    size: { type: String, trim: true, maxlength: 20, default: "" },
    url: { type: String, required: true },
  },
  { _id: false },
);

const guideSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: String, trim: true, maxlength: 400, default: "" },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null },
    tags: { type: [String], default: [] },
    tools: { type: [String], default: [] },
    access: { type: String, enum: ["free", "members"], default: "members" },
    // What the tool gives for free, in a few words ("₹100 free credit, no card"), and the day an offer ends, if it does.
    freeNote: { type: String, trim: true, maxlength: 160, default: "" },
    freeUntil: { type: Date, default: null },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    publishedAt: { type: Date, default: null },
    // The one email to members about this guide. state stays null until it is first sent; once set,
    // the guide is never announced again, even if it is unpublished and published again.
    announce: {
      state: { type: String, enum: ["sending", "sent", "skipped", null], default: null },
      startedAt: { type: Date, default: null },
      finishedAt: { type: Date, default: null },
      // Members are mailed in _id order; lastUserId lets a stopped send carry on without mailing anyone twice.
      lastUserId: { type: mongoose.Schema.Types.ObjectId, default: null },
      sent: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
      // log or test: only a trial ran, so members can still get the real email once sending is on.
      mode: { type: String, enum: ["log", "test", "on", null], default: null },
    },
    // Pictures only, no video files: posterUrl is the final video's thumbnail,
    // beforeUrl an optional picture of the starting clip. Each is /api/images/<id> or an https link.
    media: {
      posterUrl: { type: String, default: "" },
      beforeUrl: { type: String, default: "" },
      // Optional link to the finished reel (Instagram, YouTube...). Never a hosted file.
      reelUrl: { type: String, default: "" },
    },
    needs: { type: [noteSchema], default: [] },
    stills: { type: [stillSchema], default: [] },
    stats: { type: [statSchema], default: [] },
    beats: { type: [beatSchema], default: [] },
    takeaways: { type: [noteSchema], default: [] },
    downloads: { type: [downloadSchema], default: [] },
    prompts: { type: [promptSchema], default: [] },
    steps: { type: [stepSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

guideSchema.index({ status: 1, publishedAt: -1 });
guideSchema.index({ category: 1, status: 1 });
// The picture route looks up whether a picture is a published thumbnail.
guideSchema.index({ "media.posterUrl": 1 });

/** What publishing needs; returns a list of plain-language problems. */
guideSchema.methods.publishProblems = function publishProblems() {
  const problems = [];
  if (!this.title) problems.push("Add a title.");
  if (!this.media?.posterUrl) problems.push("Add the thumbnail.");
  if (!this.steps?.length) problems.push("Add at least one step.");
  return problems;
};

const plain = (list, keys) => (list || []).map((item) => Object.fromEntries(keys.map((k) => [k, item[k] || ""])));
const NOTE = ["title", "body"];
const STILL = ["imageUrl", "title", "caption"];
const STAT = ["value", "label"];
const BEAT = ["start", "end", "title", "body"];
const DOWNLOAD = ["name", "description", "size", "url"];
const signedStills = (list) => plain(list, STILL).map((st) => ({ ...st, imageUrl: signImage(st.imageUrl) }));

/** Every uploaded or linked picture the guide uses. */
guideSchema.methods.imageRefs = function imageRefs() {
  return [this.media?.posterUrl, this.media?.beforeUrl, ...(this.stills || []).map((s) => s.imageUrl)].filter(Boolean);
};

guideSchema.methods.toAdmin = function toAdmin() {
  const cat = this.category;
  return {
    id: this._id.toString(),
    title: this.title,
    slug: this.slug,
    summary: this.summary,
    category: cat && cat._id ? { id: cat._id.toString(), name: cat.name, slug: cat.slug } : cat ? { id: cat.toString() } : null,
    tags: this.tags,
    tools: this.tools,
    access: this.access,
    freeNote: this.freeNote || "",
    freeUntil: this.freeUntil || null,
    status: this.status,
    publishedAt: this.publishedAt,
    announce: { state: this.announce?.state || null, sent: this.announce?.sent || 0, finishedAt: this.announce?.finishedAt || null },
    media: { posterUrl: signImage(this.media?.posterUrl), beforeUrl: signImage(this.media?.beforeUrl), reelUrl: this.media?.reelUrl || "" },
    prompts: this.prompts.map((p) => ({ id: p._id.toString(), label: p.label, tool: p.tool, text: p.text })),
    steps: this.steps.map((s) => ({ id: s._id.toString(), title: s.title, body: s.body, tool: s.tool })),
    needs: plain(this.needs, NOTE),
    stills: signedStills(this.stills),
    stats: plain(this.stats, STAT),
    beats: plain(this.beats, BEAT),
    takeaways: plain(this.takeaways, NOTE),
    downloads: plain(this.downloads, DOWNLOAD),
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

guideSchema.methods.toListItem = function toListItem() {
  const cat = this.category;
  return {
    id: this._id.toString(),
    title: this.title,
    slug: this.slug,
    category: cat && cat._id ? { id: cat._id.toString(), name: cat.name } : null,
    access: this.access,
    status: this.status,
    publishedAt: this.publishedAt,
    hasThumbnail: Boolean(this.media?.posterUrl),
    promptCount: this.prompts.length,
    stepCount: this.steps.length,
    updatedAt: this.updatedAt,
  };
};

/**
 * A guide as the member side sees it. Anyone sees the summary, thumbnail, reel link, what you need and the numbers.
 * Locked guides leave out the before picture, stills, timeline, prompts, steps, takeaways and downloads.
 */
guideSchema.methods.toMember = function toMember(user, { full = false } = {}) {
  const cat = this.category;
  const locked = this.access === "members" && !user?.hasActiveAccess();
  const out = {
    id: this._id.toString(),
    slug: this.slug,
    title: this.title,
    summary: this.summary,
    category: cat && cat._id ? { name: cat.name, slug: cat.slug } : null,
    tools: this.tools,
    access: this.access,
    freeNote: this.freeNote || "",
    freeUntil: this.freeUntil || null,
    locked,
    posterUrl: this.media?.posterUrl || "",
    publishedAt: this.publishedAt,
    updatedAt: this.updatedAt,
    promptCount: this.prompts.length,
    stepCount: this.steps.length,
  };
  if (user) out.saved = (user.savedGuides || []).some((id) => id.equals(this._id));
  if (full) {
    out.tags = this.tags;
    out.reelUrl = this.media?.reelUrl || "";
    out.needs = plain(this.needs, NOTE);
    out.stats = plain(this.stats, STAT);
    out.counts = { stills: this.stills.length, beats: this.beats.length, takeaways: this.takeaways.length, downloads: this.downloads.length };
    if (!locked) {
      out.media = { beforeUrl: signImage(this.media?.beforeUrl) };
      out.stills = signedStills(this.stills);
      out.beats = plain(this.beats, BEAT);
      out.takeaways = plain(this.takeaways, NOTE);
      out.downloads = plain(this.downloads, DOWNLOAD);
      out.prompts = this.prompts.map((p) => ({ id: p._id.toString(), label: p.label, tool: p.tool, text: p.text }));
      out.steps = this.steps.map((s) => ({ id: s._id.toString(), title: s.title, body: s.body, tool: s.tool }));
    }
  }
  return out;
};

export const Guide = mongoose.models.Guide || mongoose.model("Guide", guideSchema);
