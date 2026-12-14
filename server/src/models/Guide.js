import mongoose from "mongoose";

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

const guideSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: String, trim: true, maxlength: 400, default: "" },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null },
    tags: { type: [String], default: [] },
    tools: { type: [String], default: [] },
    access: { type: String, enum: ["free", "members"], default: "members" },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    publishedAt: { type: Date, default: null },
    // Links for now; phase 4 swaps these for uploads to the video host.
    media: {
      videoUrl: { type: String, default: "" },
      beforeUrl: { type: String, default: "" },
      posterUrl: { type: String, default: "" },
    },
    prompts: { type: [promptSchema], default: [] },
    steps: { type: [stepSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

guideSchema.index({ status: 1, publishedAt: -1 });
guideSchema.index({ category: 1, status: 1 });

/** What publishing needs; returns a list of plain-language problems. */
guideSchema.methods.publishProblems = function publishProblems() {
  const problems = [];
  if (!this.title) problems.push("Add a title.");
  if (!this.media?.videoUrl) problems.push("Add the final video.");
  if (!this.steps?.length) problems.push("Add at least one step.");
  return problems;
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
    status: this.status,
    publishedAt: this.publishedAt,
    media: { videoUrl: this.media?.videoUrl || "", beforeUrl: this.media?.beforeUrl || "", posterUrl: this.media?.posterUrl || "" },
    prompts: this.prompts.map((p) => ({ id: p._id.toString(), label: p.label, tool: p.tool, text: p.text })),
    steps: this.steps.map((s) => ({ id: s._id.toString(), title: s.title, body: s.body, tool: s.tool })),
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
    hasVideo: Boolean(this.media?.videoUrl),
    promptCount: this.prompts.length,
    stepCount: this.steps.length,
    updatedAt: this.updatedAt,
  };
};

/** A guide as the member side sees it. Locked guides leave out the video, prompts and steps. */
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
    locked,
    posterUrl: this.media?.posterUrl || "",
    publishedAt: this.publishedAt,
    promptCount: this.prompts.length,
    stepCount: this.steps.length,
  };
  if (user) out.saved = (user.savedGuides || []).some((id) => id.equals(this._id));
  if (full) {
    out.tags = this.tags;
    if (!locked) {
      out.media = { videoUrl: this.media?.videoUrl || "", beforeUrl: this.media?.beforeUrl || "" };
      out.prompts = this.prompts.map((p) => ({ id: p._id.toString(), label: p.label, tool: p.tool, text: p.text }));
      out.steps = this.steps.map((s) => ({ id: s._id.toString(), title: s.title, body: s.body, tool: s.tool }));
    }
  }
  return out;
};

export const Guide = mongoose.models.Guide || mongoose.model("Guide", guideSchema);
