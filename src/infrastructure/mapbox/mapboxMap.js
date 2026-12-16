/**
 * Imperative Mapbox helpers. Keeps source/layer bookkeeping out of React
 * components and hooks. Same ids, colors and options as the original code.
 */

import mapboxgl from 'mapbox-gl'

export const getBoundsFromCoordinates = (coordinates) =>
  coordinates.reduce(
    (bounds, coordinate) => bounds.extend(coordinate),
    new mapboxgl.LngLatBounds(coordinates[0], coordinates[0])
  )

export const upsertRoute = (map, coordinates) => {
  if (map.getSource('route')) {
    map.removeLayer('route-line')
    map.removeSource('route')
  }

  map.addSource('route', {
    type: 'geojson',
    data: {
      type: 'Feature',
      geometry: { type: 'LineString', coordinates },
    },
  })

  map.addLayer({
    id: 'route-line',
    type: 'line',
    source: 'route',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#0066ff', 'line-width': 4, 'line-opacity': 0.8 },
  })
}

export const clearRoute = (map) => {
  if (map && map.getSource('route')) {
    map.removeLayer('route-line')
    map.removeSource('route')
  }
}

export const showSearchMarker = (
  map,
  coordinates,
  { color = '#EF4444', opacity = 0.8 } = {}
) => {
  clearSearchMarker(map)

  map.addSource('search-marker', {
    type: 'geojson',
    data: { type: 'Feature', geometry: { type: 'Point', coordinates } },
  })
  map.addLayer({
    id: 'search-marker',
    type: 'circle',
    source: 'search-marker',
    paint: {
      'circle-radius': 12,
      'circle-color': color,
      'circle-stroke-width': 3,
      'circle-stroke-color': '#fff',
      'circle-opacity': opacity,
    },
  })
}

export const clearSearchMarker = (map) => {
  if (map.getLayer('search-marker')) {
    map.removeLayer('search-marker')
    map.removeSource('search-marker')
  }
}
