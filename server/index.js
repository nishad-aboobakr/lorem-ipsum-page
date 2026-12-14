import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const { MONGODB_URI, JWT_SECRET, PORT = 10000 } = process.env;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "https://lorem-ipsum-page.vercel.app")
  .split(",").map((s) => s.trim()).filter(Boolean);

const app = express();
app.use(express.json({ limit: "10kb" }));
app.use(cors({
  origin(origin, cb) {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    cb(new Error("Not allowed by CORS"));
  },
}));

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true });
const User = mongoose.model("User", userSchema);

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email });
const sign = (u) => jwt.sign({ sub: String(u._id) }, JWT_SECRET, { expiresIn: "7d" });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ready(req, res, next) {
  if (!MONGODB_URI || !JWT_SECRET) return res.status(503).json({ error: "Server is not configured yet." });
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ error: "Database is not connected yet." });
  next();
}

app.get("/health", (req, res) => {
  res.json({ ok: true, configured: Boolean(MONGODB_URI && JWT_SECRET), db: mongoose.connection.readyState === 1 });
});

app.post("/api/auth/signup", ready, async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    if (!name) return res.status(400).json({ error: "Please enter your name." });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "Please enter a valid email." });
    if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters." });
    if (await User.exists({ email })) return res.status(409).json({ error: "An account with this email already exists." });
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

app.post("/api/auth/signin", ready, async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Wrong email or password." });
    }
    res.json({ token: sign(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

app.get("/api/auth/me", ready, async (req, res) => {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const { sub } = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(sub);
    if (!user) return res.status(401).json({ error: "Please sign in again." });
    res.json({ user: publicUser(user) });
  } catch {
    res.status(401).json({ error: "Please sign in again." });
  }
});

app.listen(PORT, () => console.log(`Server listening on ${PORT}`));

if (MONGODB_URI) {
  mongoose.connect(MONGODB_URI, { dbName: "copycat" })
    .then(() => console.log("Connected to MongoDB"))
    .catch((err) => console.error("MongoDB connection failed:", err.message));
} else {
  console.warn("MONGODB_URI is not set");
}
