import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

/* =========================
   Middleware
========================= */
app.use(cors());
app.use(express.json());

/* =========================
   MongoDB Connection
========================= */
mongoose
  .connect(process.env.MONGODB_URI, {
    dbName: process.env.DATABASE_NAME
  })
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1);
  });

/* =========================
   GeoJSON Schema (RAW)
   Do NOT restructure GeoJSON
========================= */
const geoJsonSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["FeatureCollection"],
      required: true
    },
    features: {
      type: Array,
      required: true
    }
  },
  { strict: false } // ⚠️ VERY IMPORTANT
);

/* =========================
   Models (one doc per collection)
========================= */
const Buildings = mongoose.model(
  "Buildings",
  geoJsonSchema,
  process.env.B_COL
);

const Campuses = mongoose.model(
  "Campuses",
  geoJsonSchema,
  process.env.C_COL
);

const MainGates = mongoose.model(
  "MainGates",
  geoJsonSchema,
  process.env.G_COL
);

/* =========================
   API ROUTES
========================= */

// -------------------------
// BUILDINGS
// -------------------------
app.get("/api/buildings", async (req, res) => {
  try {
    const geojson = await Buildings.findOne({});
    if (!geojson) {
      return res.status(404).json({
        type: "FeatureCollection",
        features: []
      });
    }
    res.json(geojson);
  } catch (err) {
    console.error("Buildings error:", err);
    res.status(500).json({ error: "Failed to load buildings" });
  }
});

// -------------------------
// CAMPUSES
// -------------------------
app.get("/api/campuses", async (req, res) => {
  try {
    const geojson = await Campuses.findOne({});
    if (!geojson) {
      return res.status(404).json({
        type: "FeatureCollection",
        features: []
      });
    }
    res.json(geojson);
  } catch (err) {
    console.error("Campuses error:", err);
    res.status(500).json({ error: "Failed to load campuses" });
  }
});

// -------------------------
// MAIN GATES
// -------------------------
app.get("/api/main-gates", async (req, res) => {
  try {
    const geojson = await MainGates.findOne({});
    if (!geojson) {
      return res.status(404).json({
        type: "FeatureCollection",
        features: []
      });
    }
    res.json(geojson);
  } catch (err) {
    console.error("Main gates error:", err);
    res.status(500).json({ error: "Failed to load main gates" });
  }
});

/* =========================
   Health Check
========================= */
app.get("/", (req, res) => {
  res.send("🚀 BUNav API is running");
});

/* =========================
   Start Server
========================= */
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
