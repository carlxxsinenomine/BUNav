import mapboxgl from 'mapbox-gl'

export const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3 // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const Δφ = ((lat2 - lat1) * Math.PI) / 180
  const Δλ = ((lon2 - lon1) * Math.PI) / 180

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c
}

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

export const getBoundsFromCoordinates = (coordinates) => {
  const bounds = coordinates.reduce((b, coord) => {
    return b.extend(coord)
  }, new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]))
  return bounds
}

export const getBuildingCenterCoordinates = (building) => {
  if (!building || !building.geometry) return null
  if (building.geometry.type === 'Polygon') {
    const coordinates = building.geometry.coordinates[0]
    const lngs = coordinates.map(c => c[0]); const lats = coordinates.map(c => c[1])
    return [lngs.reduce((a, b) => a + b, 0) / lngs.length, lats.reduce((a, b) => a + b, 0) / lats.length]
  } else if (building.geometry.type === 'Point') {
    return building.geometry.coordinates
  } else if (Array.isArray(building.geometry.coordinates[0])) {
    return building.geometry.coordinates[0]
  }
  return null
}
