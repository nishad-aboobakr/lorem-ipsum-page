const list = (v, fallback = "") =>
  (v || fallback).split(",").map((s) => s.trim()).filter(Boolean);

export const config = {
  port: Number(process.env.PORT || 10000),
  mongoUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  allowedOrigins: list(process.env.ALLOWED_ORIGINS, "https://lorem-ipsum-page.vercel.app"),
  adminEmails: list(process.env.ADMIN_EMAILS).map((e) => e.toLowerCase()),
  tokenTtl: "7d",
  // Where reset links point. Change to https://copycat.in once the domain is live.
  appUrl: (process.env.APP_URL || "https://lorem-ipsum-page.vercel.app").replace(/\/+$/, ""),
  mail: {
    provider: (process.env.MAIL_PROVIDER || "").trim().toLowerCase(),
    apiKey: process.env.MAIL_API_KEY || "",
    from: process.env.MAIL_FROM || "",
  },
};

export const isConfigured = () => Boolean(config.mongoUri && config.jwtSecret);
