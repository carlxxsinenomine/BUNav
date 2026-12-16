import { Router } from "express";
import {
  Campuses,
  findOne
} from "../repositories/geoJsonRepository.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const geojson = await findOne(Campuses);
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

export default router;
