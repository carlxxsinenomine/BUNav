import env from "../config/env.js";
import { createGeoJsonModel } from "../models/geoJsonFeatureCollection.js";

/* =========================
   Models (one doc per collection)
========================= */
export const Buildings = createGeoJsonModel("Buildings", env.B_COL);
export const Campuses = createGeoJsonModel("Campuses", env.C_COL);
export const CollegePOI = createGeoJsonModel("CollegePOI", env.P_COL);

/* =========================
   Data access helpers
========================= */

export async function findOne(model) {
  return model.findOne({});
}

/** Create a collection doc with the first feature, or push onto the existing one. */
export async function addFeature(model, feature) {
  let doc = await model.findOne({});
  if (!doc) {
    doc = new model({
      type: "FeatureCollection",
      features: [feature]
    });
  } else {
    doc.features.push(feature);
    doc.markModified("features");
  }

  await doc.save();
  return doc;
}

/**
 * Update a feature's info by its numeric original_id.
 * Returns a status object so the route can keep its exact 404 responses.
 */
export async function updateFeatureInfo(model, originalId, info) {
  const doc = await model.findOne({});
  if (!doc) {
    return { status: "collection_not_found" };
  }

  const numericId = Number(originalId);
  const featureIndex = doc.features.findIndex(
    f => f.properties?.original_id === numericId
  );

  if (featureIndex === -1) {
    return { status: "feature_not_found" };
  }

  doc.features[featureIndex].properties.info = info;
  doc.markModified("features");
  await doc.save();

  return { status: "ok", updatedFeature: doc.features[featureIndex] };
}
