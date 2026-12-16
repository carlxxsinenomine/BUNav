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
   Database connection
   Cached so serverless invocations reuse a single connection.
========================= */
let connectionPromise = null;

export function connectDatabase() {
  if (!env.MONGODB_URI) {
    console.error("❌ MONGODB_URI is not set. Set it in the backend Vercel project (and in local .env).");
    return Promise.resolve();
  }
  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.MONGODB_URI, { dbName: env.DATABASE_NAME })
      .then(() => console.log("✅ MongoDB connected"))
      .catch((err) => {
        console.error("❌ MongoDB connection error:", err);
        connectionPromise = null;
        // process.exit is for the long-running local process only; never kill a serverless instance.
        if (!process.env.VERCEL) process.exit(1);
      });
  }
  return connectionPromise;
}

// On Vercel the module is imported by the platform, so `startServer()` never runs.
// Connect on import there; locally, `startServer()` connects when it starts listening.
if (process.env.VERCEL) {
  connectDatabase();
}

/* =========================
   Start Server (local only)
========================= */
export function startServer() {
  connectDatabase();
  app.listen(env.PORT, () => {
    console.log(`🚀 Server running at http://localhost:${env.PORT}`);
  });
}

/** True when the given entry URL is the file Node was invoked with. */
export function isRunDirectly(moduleUrl) {
  if (!process.argv[1]) return false;
  const entryUrl = pathToFileURL(path.resolve(process.argv[1])).href;
  return entryUrl === moduleUrl;
}

if (isRunDirectly(import.meta.url)) {
  startServer();
}

export { app };
export default app;
