/** Building entity helpers. Raw GeoJSON is never restructured. */

export const getOriginalId = (feature) => feature?.properties?.original_id

export const withBuildingInfo = (feature, info) => ({
  ...feature,
  properties: { ...feature.properties, info },
})
