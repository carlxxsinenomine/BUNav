import mongoose from "mongoose";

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

/**
 * Factory for a model backed by a single raw FeatureCollection document.
 * @param {string} modelName Mongoose model name (e.g. "Buildings").
 * @param {string|undefined} collectionName Collection name from env.
 */
export function createGeoJsonModel(modelName, collectionName) {
  return mongoose.model(modelName, geoJsonSchema, collectionName);
}

export default createGeoJsonModel;
