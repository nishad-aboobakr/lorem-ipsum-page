import mongoose from "mongoose";
import { config } from "./config.js";
import { seedMoreSamples, seedSampleGuide } from "./lib/sample.js";

export const dbReady = () => mongoose.connection.readyState === 1;

export function connectDb() {
  if (!config.mongoUri) {
    console.warn("MONGODB_URI is not set");
    return;
  }
  mongoose.connect(config.mongoUri, { dbName: "copycat" })
    .then(() => {
      console.log("Connected to MongoDB");
      return seedSampleGuide().then(seedMoreSamples);
    })
    .catch((err) => console.error("MongoDB connection failed:", err.message));
}
