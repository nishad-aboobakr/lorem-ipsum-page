const list = (v, fallback = "") =>
  (v || fallback).split(",").map((s) => s.trim()).filter(Boolean);

export const config = {
  port: Number(process.env.PORT || 10000),
  mongoUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  allowedOrigins: list(process.env.ALLOWED_ORIGINS, "https://lorem-ipsum-page.vercel.app"),
  adminEmails: list(process.env.ADMIN_EMAILS).map((e) => e.toLowerCase()),
  tokenTtl: "7d",
  // Where reset links point. Set APP_URL to https://copycat.video on Render.
  appUrl: (process.env.APP_URL || "https://lorem-ipsum-page.vercel.app").replace(/\/+$/, ""),
  // The API's own address, for links in emails that the API answers itself (unsubscribe).
  apiUrl: (process.env.API_URL || "https://api.copycat.video").replace(/\/+$/, ""),
  // New-guide emails. NEW_GUIDE_EMAILS: off (default), log (write each mail to the log, send none),
  // test (send only to NEW_GUIDE_EMAILS_TEST_TO), on (send to members who turned them on).
  // Only guides first published after NEW_GUIDE_EMAILS_SINCE (an ISO time) are announced.
  newGuideEmails: {
    mode: (process.env.NEW_GUIDE_EMAILS || "off").trim().toLowerCase(),
    testTo: (process.env.NEW_GUIDE_EMAILS_TEST_TO || "").trim().toLowerCase(),
    since: process.env.NEW_GUIDE_EMAILS_SINCE ? new Date(process.env.NEW_GUIDE_EMAILS_SINCE) : null,
    everyMs: Math.max(1, Number(process.env.NEW_GUIDE_EMAILS_EVERY_MIN || 5)) * 60 * 1000,
    gapMs: Math.max(100, Number(process.env.NEW_GUIDE_EMAILS_GAP_MS || 600)),
  },
  mail: {
    provider: (process.env.MAIL_PROVIDER || "").trim().toLowerCase(),
    apiKey: process.env.MAIL_API_KEY || "",
    from: process.env.MAIL_FROM || "",
  },
  // Razorpay keys come from the Razorpay Dashboard and live only in Render's environment.
  razorpay: {
    keyId: (process.env.RAZORPAY_KEY_ID || "").trim(),
    keySecret: (process.env.RAZORPAY_KEY_SECRET || "").trim(),
    webhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim(),
  },
};

export const isConfigured = () => Boolean(config.mongoUri && config.jwtSecret);
