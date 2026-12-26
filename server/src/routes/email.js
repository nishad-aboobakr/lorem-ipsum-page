import { Router } from "express";
import { config } from "../config.js";
import { User } from "../models/User.js";
import { asyncHandler } from "../middleware/errors.js";
import { ready } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { validUnsubscribe } from "../lib/signing.js";

// One-click unsubscribe from new-guide emails. The link in each email opens this (GET), and
// mail apps that show their own Unsubscribe button post to it (RFC 8058). Either way one request is enough.
const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function page(res, status, heading, text) {
  const app = config.appUrl;
  res.status(status)
    .set({ "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'", "Referrer-Policy": "no-referrer" })
    .type("html")
    .send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(heading)}</title></head>
<body style="margin:0;background:#f4f5f7;font:15px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#101828">
<div style="max-width:480px;margin:64px auto;padding:32px;background:#fff;border:1px solid #eaecf0;border-radius:16px">
<p style="margin:0 0 20px;font-weight:800;font-size:18px">copycat<span style="color:#e11d2e">.video</span></p>
<h1 style="margin:0 0 12px;font-size:22px">${esc(heading)}</h1>
<p style="margin:0 0 20px;color:#475467">${esc(text)}</p>
<a href="${esc(app)}/account" style="color:#e11d2e;font-weight:600">Email settings on your account</a>
</div></body></html>`);
}

async function unsubscribe(req) {
  const u = String(req.query.u || "");
  const s = String(req.query.s || "");
  if (!validUnsubscribe(u, s)) return "bad";
  const user = await User.findById(u);
  if (user?.emailPrefs?.newGuides) {
    user.setNewGuideEmails(false, "unsubscribe");
    await user.save();
  }
  return "ok";
}

router.get("/unsubscribe", limiter, ready, asyncHandler(async (req, res) => {
  if ((await unsubscribe(req)) === "bad") {
    return page(res, 400, "This link doesn't work", "The unsubscribe link looks incomplete. You can turn new-guide emails off on your account page instead.");
  }
  page(res, 200, "You're unsubscribed", "You won't get emails about new guides any more. You can turn them back on from your account page whenever you like.");
}));

router.post("/unsubscribe", limiter, ready, asyncHandler(async (req, res) => {
  const result = await unsubscribe(req);
  res.status(result === "bad" ? 400 : 200).json({ ok: result === "ok" });
}));

export default router;
