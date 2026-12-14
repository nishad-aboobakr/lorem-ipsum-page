const list = (v, fallback = "") =>
  (v || fallback).split(",").map((s) => s.trim()).filter(Boolean);

export const config = {
  port: Number(process.env.PORT || 10000),
  mongoUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  allowedOrigins: list(process.env.ALLOWED_ORIGINS, "https://lorem-ipsum-page.vercel.app"),
  adminEmails: list(process.env.ADMIN_EMAILS).map((e) => e.toLowerCase()),
  tokenTtl: "7d",
};

export const isConfigured = () => Boolean(config.mongoUri && config.jwtSecret);
