/* global process */
import path from "node:path";
import { pathToFileURL } from "node:url";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";

import env from "./config/env.js";
import { globalLimiter } from "./middleware/rateLimiter.js";
import buildingsRouter from "./routes/buildings.js";
import campusesRouter from "./routes/campuses.js";
import collegePoiRouter from "./routes/collegePoi.js";

const app = express();

/* =========================
   Middleware
========================= */
app.use(cors());
app.use(express.json());

// Apply global rate limiting to all API routes
app.use("/api/", globalLimiter);

/* =========================
   API ROUTES
========================= */
app.use("/api/buildings", buildingsRouter);
app.use("/api/campuses", campusesRouter);
app.use("/api/college-poi", collegePoiRouter);

/* =========================
   Health Check
========================= */
app.get("/", (_req, res) => {
  res.send("🚀 BUNav API is running");
});

/* =========================
   Start Server
=========================
   Kept in a function so importing `app` (e.g. with Supertest) neither
   opens a port nor connects to MongoDB.
*/
export function startServer() {
  mongoose
    .connect(env.MONGODB_URI, {
      dbName: env.DATABASE_NAME
    })
    .then(() => console.log("✅ MongoDB connected"))
    .catch(err => {
      console.error("❌ MongoDB connection error:", err);
      process.exit(1);
    });

  app.listen(env.PORT, () => {
    console.log(`🚀 Server running at http://localhost:${env.PORT}`);
  });
}

function isRunDirectly() {
  if (!process.argv[1]) return false;
  const entryUrl = pathToFileURL(path.resolve(process.argv[1])).href;
  return entryUrl === import.meta.url;
}

if (isRunDirectly()) {
  startServer();
}

export { app };
export default app;
