import { Router } from "express";
import { Guide } from "../models/Guide.js";
import { asyncHandler } from "../middleware/errors.js";
import { ready } from "../middleware/auth.js";

// The sitemap and llms.txt for copycat.video. The site proxies /sitemap.xml and /llms.txt
// here, so both always list the guides that are published now, with no rebuild.
// Only what a visitor may see goes in: titles, summaries and tools, never prompts or steps.
const router = Router();
const SITE = "https://copycat.video";
const CACHE = "public, max-age=900, s-maxage=900";

const PAGES = [
  { path: "/", name: "Home", about: "what copycat.video is and how a guide works" },
  { path: "/guides", name: "All guides", about: "the full library of reel guides" },
  { path: "/join", name: "Join", about: "membership plans and prices" },
  { path: "/privacy", name: "Privacy policy", about: "what data copycat.video keeps and why" },
  { path: "/terms", name: "Terms of service", about: "the rules for using copycat.video" },
  { path: "/refunds", name: "Refund policy", about: "when payments can be refunded" },
];

const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Keeps a guide's own text from breaking the Markdown list in llms.txt.
const line = (s) => String(s || "").replace(/\s+/g, " ").replace(/[[\]]/g, "").trim();

function published() {
  return Guide.find({ status: "published" })
    .sort({ publishedAt: -1 })
    .select("slug title summary tools access publishedAt updatedAt category")
    .populate("category", "name")
    .lean();
}

router.get("/sitemap.xml", ready, asyncHandler(async (req, res) => {
  const guides = await published();
  const newest = guides.reduce((d, g) => (g.updatedAt > d ? g.updatedAt : d), new Date(0));
  const urls = [
    ...PAGES.map((p) => ({ loc: SITE + p.path, lastmod: p.path === "/" || p.path === "/guides" ? newest : null })),
    ...guides.map((g) => ({ loc: `${SITE}/guides/${g.slug}`, lastmod: g.updatedAt || g.publishedAt })),
  ];
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${xml(u.loc)}</loc>${u.lastmod && u.lastmod.getTime() > 0 ? `<lastmod>${u.lastmod.toISOString()}</lastmod>` : ""}</url>`),
    "</urlset>",
    "",
  ].join("\n");
  res.set({ "Content-Type": "application/xml; charset=utf-8", "Cache-Control": CACHE }).send(body);
}));

router.get("/llms.txt", ready, asyncHandler(async (req, res) => {
  const guides = await published();
  const item = (g) => {
    const tools = g.tools?.length ? ` Tools: ${g.tools.map(line).join(", ")}.` : "";
    const cat = g.category?.name ? ` Category: ${line(g.category.name)}.` : "";
    const summary = line(g.summary);
    return `- [${line(g.title)}](${SITE}/guides/${g.slug}): ${summary ? summary.replace(/\.?$/, ".") : "How this AI reel was made."}${tools}${cat}`;
  };
  const free = guides.filter((g) => g.access === "free");
  const members = guides.filter((g) => g.access !== "free");
  const body = [
    "# copycat.video",
    "",
    "> copycat.video publishes step-by-step guides to AI-edited Instagram reels. Each guide shows the finished reel's thumbnail, the AI tools behind it, the exact prompts used and every edit step, so a creator can make the same reel.",
    "",
    "It is made for video editors and creators. Anyone can browse the library and open free guides without an account. Members-only guides show their title, summary and tools to everyone; their prompts and steps open after a one-time membership payment, which doesn't renew by itself. copycat.video is run by Nishad in Kerala, India.",
    "",
    "## Pages",
    ...PAGES.map((p) => `- [${p.name}](${SITE}${p.path}): ${p.about}`),
    "",
    `## Free guides (${free.length})`,
    ...(free.length ? free.map(item) : ["- None yet."]),
    "",
    `## Members-only guides (${members.length})`,
    ...(members.length ? members.map(item) : ["- None yet."]),
    "",
    "## Optional",
    `- [Sitemap](${SITE}/sitemap.xml): every public page`,
    "",
  ].join("\n");
  res.set({ "Content-Type": "text/plain; charset=utf-8", "Cache-Control": CACHE }).send(body);
}));

export default router;
