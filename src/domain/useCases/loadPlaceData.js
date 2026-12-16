/** Select and validate the raw FeatureCollections returned by the API. */

import { getOriginalId } from '../entities/building'

export const selectBuildings = (geojson) => {
  if (geojson?.type !== 'FeatureCollection' || !geojson.features?.length) return null
  return {
    features: geojson.features,
    hiddenIds: geojson.features
      .map((feature) => getOriginalId(feature))
      .filter((id) => id !== undefined && id !== null),
  }
}

export const selectCampuses = (geojson) =>
  geojson?.type === 'FeatureCollection' ? geojson : null

export const selectCollegePoi = (geojson) => {
  if (geojson?.type !== 'FeatureCollection') return null
  return {
    ...geojson,
    features: geojson.features.map((feature) => ({
      ...feature,
      category: feature.properties.category || 'Points of Interest',
    })),
  }
}
