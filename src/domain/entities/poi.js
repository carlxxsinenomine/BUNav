/** Point-of-interest entity and its GeoJSON representation. */

export const DEFAULT_POI_COLOR = '#f59e0b'

export const createPoi = ({ label, color, lng, lat }) => {
  const trimmedLabel = typeof label === 'string' ? label.trim() : ''
  if (!trimmedLabel) throw new Error('Please enter a label.')

  return {
    id: `custom_poi_${Date.now()}`,
    label: trimmedLabel,
    color: color || DEFAULT_POI_COLOR,
    lng,
    lat,
  }
}

export const toPoiFeature = (poi) => ({
  id: poi.id,
  type: 'Feature',
  properties: { label: poi.label, color: poi.color },
  geometry: { type: 'Point', coordinates: [poi.lng, poi.lat] },
})
