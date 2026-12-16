import { Router } from "express";
import { postPatchLimiter } from "../middleware/rateLimiter.js";
import {
  Buildings,
  findOne,
  updateFeatureInfo
} from "../repositories/geoJsonRepository.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const geojson = await findOne(Buildings);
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
router.patch("/:originalId/info", postPatchLimiter, async (req, res) => {
  try {
    const { originalId } = req.params;
    const { info } = req.body;

    const result = await updateFeatureInfo(Buildings, originalId, info);

    if (result.status === "collection_not_found") {
      return res.status(404).json({ error: "Buildings collection not found" });
    }
    if (result.status === "feature_not_found") {
      return res.status(404).json({ error: "Building not found" });
    }

    res.json({ success: true, updatedFeature: result.updatedFeature });
  } catch (err) {
    console.error("Building info update error:", err);
    res.status(500).json({ error: "Failed to update building info" });
  }
});

export default router;
