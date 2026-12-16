import { Router } from "express";
import { postPatchLimiter } from "../middleware/rateLimiter.js";
import {
  CollegePOI,
  findOne,
  addFeature
} from "../repositories/geoJsonRepository.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const geojson = await findOne(CollegePOI);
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

router.post("/", postPatchLimiter, async (req, res) => {
  try {
    const { feature } = req.body;
    if (!feature) {
      return res.status(400).json({ error: "Feature is required" });
    }

    await addFeature(CollegePOI, feature);
    res.json({ success: true, feature });
  } catch (err) {
    console.error("Add College POI error:", err);
    res.status(500).json({ error: "Failed to add college POI" });
  }
});

export default router;
