/*
 * Thin entry point. All wiring lives in server/index.js, but the direct
 * express import is intentional: Vercel's @vercel/node builder discovers an
 * Express entrypoint by scanning this file for an express import.
 */
import express from "express";
import { app, isRunDirectly, startServer } from "./server/index.js";

// Keep the import "used" for both Vercel detection and local linting.
void express;

// Vercel invokes this default export as the request handler (no app.listen).
export default app;

// Locally, `node server.js` starts the HTTP listener.
if (isRunDirectly(import.meta.url)) {
  startServer();
}
