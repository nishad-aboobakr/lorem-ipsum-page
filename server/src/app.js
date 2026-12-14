import express from "express";
import cors from "cors";
import { config, isConfigured } from "./config.js";
import { dbReady } from "./db.js";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import guideRoutes from "./routes/guides.js";
import meRoutes from "./routes/me.js";
import imageRoutes from "./routes/images.js";
import paymentRoutes, { webhookRouter } from "./routes/payments.js";
import { notFound, errorHandler } from "./middleware/errors.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  // Razorpay's webhook is signed over the raw body, so it is read before the JSON parser.
  app.use("/api/payments/webhook", webhookRouter);
  // Picture uploads are bigger than other requests, so they get their own body limit first.
  app.use("/api/admin/images", express.json({ limit: "2.2mb" }));
  app.use(express.json({ limit: "100kb" }));
  // Razorpay posts the in-app-browser redirect from its own page, so that one route skips the origin check.
  app.use("/api/payments/redirect", (req, res, next) => { req.headers.origin = undefined; next(); });
  app.use(cors({
    origin(origin, cb) {
      if (!origin || config.allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error("Not allowed by CORS"));
    },
  }));

  app.get("/health", (req, res) => {
    res.json({ ok: true, configured: isConfigured(), db: dbReady() });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/me", meRoutes);
  app.use("/api/images", imageRoutes);
  app.use("/api", paymentRoutes);
  app.use("/api", guideRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
