/**
 * Coordinate conversions. The app uses two representations:
 *   - GeoJSON / Mapbox: [lng, lat]
 *   - UI / GeolocateControl: { latitude, longitude } or { lat, lng }
 * All conversions live here so the ordering is never guessed ad hoc.
 */

export const toGeoJsonPoint = ({ latitude, longitude }) => [longitude, latitude]

export const fromGeoJsonPoint = ([lng, lat]) => ({ latitude: lat, longitude: lng })

export const toLngLatArray = ({ lat, lng }) => [lng, lat]

export const isValidPoint = (point) => {
  if (!Array.isArray(point) || point.length < 2) return false
  const [lng, lat] = point
  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= -180 &&
    lng <= 180 &&
    lat >= -90 &&
    lat <= 90
  )
}

/** "lat, lng" display string used by the shared-location popup. */
export const formatCoordinates = (lat, lng) => `${lat.toFixed(6)}, ${lng.toFixed(6)}`
