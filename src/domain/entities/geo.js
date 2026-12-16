/**
 * Pure geospatial helpers — the innermost ring of the architecture.
 * No React, Mapbox, or network dependencies.
 *
 * NOTE: GeoJSON coordinates are always [lng, lat]; UI location state uses
 * { latitude, longitude }. Convert explicitly with the latLng helpers.
 */

const EARTH_RADIUS_METERS = 6371e3

/** Haversine distance in meters between two [lat, lng] pairs. */
export const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = EARTH_RADIUS_METERS
  const phi1 = (lat1 * Math.PI) / 180
  const phi2 = (lat2 * Math.PI) / 180
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c
}

/** Index of the route coordinate closest to the given [lat, lng]. */
export const findClosestCoordIndex = (coords, userLat, userLon) => {
  let minDist = Infinity
  let index = 0
  for (let i = 0; i < coords.length; i++) {
    const dist = getDistance(userLat, userLon, coords[i][1], coords[i][0])
    if (dist < minDist) {
      minDist = dist
      index = i
    }
  }
  return index
}

/** Center of a building feature as [lng, lat], or null when unsupported. */
export const getBuildingCenterCoordinates = (building) => {
  if (!building || !building.geometry) return null
  if (building.geometry.type === 'Polygon') {
    const coordinates = building.geometry.coordinates[0]
    const lngs = coordinates.map((c) => c[0])
    const lats = coordinates.map((c) => c[1])
    return [
      lngs.reduce((a, b) => a + b, 0) / lngs.length,
      lats.reduce((a, b) => a + b, 0) / lats.length,
    ]
  } else if (building.geometry.type === 'Point') {
    return building.geometry.coordinates
  } else if (Array.isArray(building.geometry.coordinates[0])) {
    return building.geometry.coordinates[0]
  }
  return null
}
