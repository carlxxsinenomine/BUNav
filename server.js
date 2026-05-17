import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

/* =========================
   Rate Limiting
========================= */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per windowMs
  message: { error: "Too many requests from this IP, please try again after 15 minutes" },
  standardHeaders: true,
  legacyHeaders: false,
});

const postPatchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 data modification requests per windowMs
  message: { error: "Too many database modification requests. Please wait a while before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

/* =========================
   Middleware
========================= */
app.use(cors());
app.use(express.json());

// Apply global rate limiting to all API routes
app.use("/api/", globalLimiter);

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


const CollegePOI = mongoose.model(
  "CollegePOI",
  geoJsonSchema,
  process.env.P_COL || "college_poi"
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

// PATCH: Update a specific building's info by original_id
app.patch("/api/buildings/:originalId/info", postPatchLimiter, async (req, res) => {
  try {
    const { originalId } = req.params;
    const { info } = req.body;

    const doc = await Buildings.findOne({});
    if (!doc) return res.status(404).json({ error: "Buildings collection not found" });

    const numericId = Number(originalId);
    const featureIndex = doc.features.findIndex(
      f => f.properties?.original_id === numericId
    );

    if (featureIndex === -1) {
      return res.status(404).json({ error: "Building not found" });
    }

    doc.features[featureIndex].properties.info = info;
    doc.markModified("features");
    await doc.save();

    res.json({ success: true, updatedFeature: doc.features[featureIndex] });
  } catch (err) {
    console.error("Building info update error:", err);
    res.status(500).json({ error: "Failed to update building info" });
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
// COLLEGE POI
// -------------------------
app.get("/api/college-poi", async (req, res) => {
  try {
    const geojson = await CollegePOI.findOne({});
    if (!geojson) {
      return res.status(404).json({
        type: "FeatureCollection",
        features: []
      });
    }
    res.json(geojson);
  } catch (err) {
    console.error("College POI error:", err);
    res.status(500).json({ error: "Failed to load college POI" });
  }
});

app.post("/api/college-poi", postPatchLimiter, async (req, res) => {
  try {
    const { feature } = req.body;
    if (!feature) {
      return res.status(400).json({ error: "Feature is required" });
    }

    let geojson = await CollegePOI.findOne({});
    if (!geojson) {
      geojson = new CollegePOI({
        type: "FeatureCollection",
        features: [feature]
      });
    } else {
      geojson.features.push(feature);
      geojson.markModified("features");
    }
    
    await geojson.save();
    res.json({ success: true, feature });
  } catch (err) {
    console.error("Add College POI error:", err);
    res.status(500).json({ error: "Failed to add college POI" });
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
