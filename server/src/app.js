import express from "express";
import cors from "cors";
import { config } from "./config.js";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import guideRoutes from "./routes/guides.js";
import seoRoutes from "./routes/seo.js";
import meRoutes from "./routes/me.js";
import emailRoutes from "./routes/email.js";
import imageRoutes from "./routes/images.js";
import paymentRoutes, { webhookRouter } from "./routes/payments.js";
import { notFound, errorHandler } from "./middleware/errors.js";
import { ready, requireAuth, requireAdmin } from "./middleware/auth.js";

const PRIVATE_IP = /^(::ffff:)?(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^::1$|^f[cd]/i;
let proxyChecked = false;
// Logs once (no addresses) how requests arrive through Render's proxies, to tune "trust proxy".
function proxyCheck(req, res, next) {
  if (!proxyChecked && req.path.startsWith("/api/")) {
    proxyChecked = true;
    const hops = (req.get("x-forwarded-for") || "").split(",").filter((s) => s.trim()).length;
    console.log(`proxy check: forwarded hops=${hops} reqIpPrivate=${PRIVATE_IP.test(req.ip || "")} cfConnectingIp=${Boolean(req.get("cf-connecting-ip"))} trueClientIp=${Boolean(req.get("true-client-ip"))} ipMatchesCf=${req.ip === req.get("cf-connecting-ip")}`);
  }
  next();
}

// Only the site's own addresses may call the API from a browser.
const allowSite = cors({
  origin(origin, cb) {
    if (!origin || config.allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error("Not allowed by CORS"));
  },
});

export function createApp() {
  const app = express();
  // On Render, requests pass three proxies (Cloudflare and Render's own), so the visitor's address
  // is the third from the end. On the AWS server only Caddy sits in front, so TRUST_PROXY is 1 there.
  app.set("trust proxy", Number(process.env.TRUST_PROXY || 3));
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    });
    next();
  });
  app.use(proxyCheck);
  // Razorpay's webhook is signed over the raw body, so it is read before the JSON parser.
  app.use("/api/payments/webhook", webhookRouter);
  // Picture uploads are bigger than other requests, so they get their own body limit first.
  // Only a signed-in admin gets the bigger body limit, so others can't make the server read large bodies.
  // The site's cross-origin rules come first here too, so the browser's pre-check (which carries no sign-in) is answered.
  app.use("/api/admin/images", allowSite, ready, requireAuth, requireAdmin, express.json({ limit: "2.2mb" }));
  app.use(express.json({ limit: "100kb" }));
  // Razorpay posts the in-app-browser redirect from its own page, so that one route skips the origin check.
  app.use("/api/payments/redirect", (req, res, next) => { req.headers.origin = undefined; next(); });
  app.use(allowSite);

  // A small hello for anyone who opens the bare API address in a browser.
  app.get("/", (req, res) => {
    res.type("text/plain").set("Cache-Control", "public, max-age=3600").send(
      [
        "   /\\_/\\",
        "  ( o.o )   Meow. You found the copycat engine room.",
        "   > ^ <",
        "",
        "Nothing to copy here. I only talk to the website, and I don't do small talk.",
        "",
        "The guides live at https://copycat.video",
        "Please use the front door. The cat flap is staff only.",
        "",
      ].join("\n"),
    );
  });

  app.get("/health", (req, res) => {
    // Only says the server is up; setup details stay in the logs.
    res.json({ ok: true });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/me", meRoutes);
  app.use("/api/email", emailRoutes);
  app.use("/api/images", imageRoutes);
  app.use("/api", paymentRoutes);
  app.use("/api", guideRoutes);
  app.use("/seo", seoRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
