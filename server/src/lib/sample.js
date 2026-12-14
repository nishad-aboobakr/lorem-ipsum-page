import mongoose from "mongoose";
import { Guide } from "../models/Guide.js";
import { Category } from "../models/Category.js";
import { User } from "../models/User.js";
import { moreSamples, moreSamples3 } from "./sample-more.js";

// One sample guide filled with dummy content, so every section of the guide page can be seen.
// It is created once: a marker in the "meta" collection stops it coming back after it is deleted.
const MARKER = "sample-guide-v1";
const SLUG = "sample-ai-poster-reel";
const pic = (seed) => `https://picsum.photos/seed/copycat-${seed}/720/1280`;

const sample = () => ({
  title: "Sample: AI poster reel",
  slug: SLUG,
  summary:
    "Dummy guide to show the layout. A plain talking clip becomes a bold movie-poster reel with AI backgrounds, big titles and fast cuts.",
  tags: ["poster", "titles", "fast cuts"],
  tools: ["Midjourney", "Runway", "CapCut"],
  access: "members",
  status: "published",
  publishedAt: new Date(),
  media: { posterUrl: pic("poster"), beforeUrl: pic("before"), reelUrl: "https://www.instagram.com/" },
  stats: [
    { value: "32s", label: "Length" },
    { value: "14", label: "Cuts" },
    { value: "3", label: "AI tools" },
    { value: "45 min", label: "To make" },
  ],
  needs: [
    { title: "A 20 to 40 second talking clip", body: "Shot on your phone in good light. Keep your face in the middle third of the frame." },
    { title: "Midjourney access", body: "Any paid plan. You'll make three backgrounds." },
    { title: "Runway account", body: "The free credits are enough for one reel." },
    { title: "CapCut on desktop or phone", body: "Used for the cuts, titles and music." },
  ],
  stills: [
    { imageUrl: pic("frame-1"), title: "The hook", caption: "Big title over a slow zoom on the face." },
    { imageUrl: pic("frame-2"), title: "Poster reveal", caption: "The AI background slides in behind the subject." },
    { imageUrl: pic("frame-3"), title: "Fast cuts", caption: "Three quick angle changes on the beat." },
    { imageUrl: pic("frame-4"), title: "The ending", caption: "Freeze frame with the poster credits." },
  ],
  beats: [
    { start: "0:00", end: "0:02", title: "Hook line", body: "One sentence on screen in huge type." },
    { start: "0:02", end: "0:08", title: "Poster reveal", body: "Background swaps to the first AI poster." },
    { start: "0:08", end: "0:20", title: "Story", body: "Cuts every 1 to 2 seconds, matched to the music." },
    { start: "0:20", end: "0:28", title: "Second poster", body: "Colour shift and a new background." },
    { start: "0:28", end: "0:32", title: "Ending", body: "Freeze frame with credits and a call to follow." },
  ],
  prompts: [
    {
      label: "Poster background",
      tool: "Midjourney",
      text: "cinematic movie poster background, dramatic red and black lighting, empty centre for a person, film grain, 9:16 --ar 9:16 --style raw",
    },
    {
      label: "Second background",
      tool: "Midjourney",
      text: "neon city street at night, rain, bokeh lights, moody teal and orange, empty foreground, vertical poster --ar 9:16",
    },
    {
      label: "Motion",
      tool: "Runway",
      text: "slow push in, light fog drifting, subtle camera shake, keep the centre still",
    },
  ],
  steps: [
    { title: "Cut out the subject", tool: "CapCut", body: "Import your clip and use Remove background so only you stay on screen." },
    { title: "Make the backgrounds", tool: "Midjourney", body: "Run the two background prompts and upscale your favourite of each." },
    { title: "Add motion", tool: "Runway", body: "Turn each background into a 5 second clip with the motion prompt." },
    { title: "Stack and cut", tool: "CapCut", body: "Put the backgrounds under your cut-out clip and cut on every beat of the music." },
    { title: "Titles and export", tool: "CapCut", body: "Add the hook title in a bold condensed font and export at 1080 x 1920, 30 fps." },
  ],
  takeaways: [
    { title: "The first two seconds do the work", body: "The hook title is on screen before anyone can scroll away." },
    { title: "One look, used twice", body: "Two backgrounds in the same style feel planned, not random." },
    { title: "Cuts follow the music", body: "Every change lands on a beat, so the reel feels faster than it is." },
  ],
  downloads: [
    { name: "music-track.mp3", description: "Dummy link. Replace with your own file.", size: "3 MB", url: "https://drive.google.com/" },
    { name: "title-font.zip", description: "Dummy link. Replace with your own file.", size: "200 KB", url: "https://drive.google.com/" },
  ],
});

export async function seedSampleGuide() {
  try {
    const meta = mongoose.connection.db.collection("meta");
    if (await meta.findOne({ key: MARKER })) return;
    if (!(await Guide.exists({ slug: SLUG }))) {
      const [category, admin] = await Promise.all([
        Category.findOne().sort({ order: 1, createdAt: 1 }).select("_id").lean(),
        User.findOne({ role: "admin" }).select("_id").lean(),
      ]);
      await Guide.create({ ...sample(), category: category?._id ?? null, createdBy: admin?._id ?? null });
      console.log("Created the sample guide.");
    }
    await meta.updateOne({ key: MARKER }, { $set: { key: MARKER, at: new Date() } }, { upsert: true });
  } catch (err) {
    console.error("Sample guide was not created:", err.message);
  }
}


const slugify = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Six more sample guides across a few categories, created once like the first. */
async function seedBatch(MORE_MARKER, samples) {
  try {
    const meta = mongoose.connection.db.collection("meta");
    if (await meta.findOne({ key: MORE_MARKER })) return;
    const admin = await User.findOne({ role: "admin" }).select("_id").lean();
    let order = await Category.countDocuments();
    const cats = new Map();
    let made = 0;
    for (const { key, category, ...g } of samples) {
      if (await Guide.exists({ slug: g.slug })) continue;
      if (!cats.has(category)) {
        const slug = slugify(category);
        const found = (await Category.findOne({ slug }).select("_id").lean()) ?? (await Category.create({ name: category, slug, order: order++ }));
        cats.set(category, found._id);
      }
      await Guide.create({ ...g, category: cats.get(category), createdBy: admin?._id ?? null });
      made++;
    }
    await meta.updateOne({ key: MORE_MARKER }, { $set: { key: MORE_MARKER, at: new Date() } }, { upsert: true });
    console.log(`Created ${made} more sample guides.`);
  } catch (err) {
    console.error("More sample guides were not created:", err.message);
  }
}

export const seedMoreSamples = async () => {
  await seedBatch("sample-guides-v2", moreSamples());
  await seedBatch("sample-guides-v3", moreSamples3());
};
