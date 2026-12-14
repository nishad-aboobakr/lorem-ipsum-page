import mongoose from "mongoose";

// Thumbnails live in MongoDB itself, so no separate file or video host is needed.
// The admin page shrinks each picture before upload, so one is usually 50 to 150 KB.
const imageSchema = new mongoose.Schema({
  data: { type: Buffer, required: true },
  type: { type: String, enum: ["image/webp", "image/jpeg", "image/png"], required: true },
  size: { type: Number, required: true },
  width: { type: Number, default: 0 },
  height: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true });

export const Image = mongoose.models.Image || mongoose.model("Image", imageSchema);

/** The path a stored image is served at; the client puts the API address in front. */
export const imagePath = (id) => `/api/images/${id}`;
export const IMAGE_PATH_RE = /^\/api\/images\/([a-f0-9]{24})$/;
