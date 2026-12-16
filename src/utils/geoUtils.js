/**
 * Compatibility shim. Pure geometry now lives in src/domain/entities/geo.js;
 * the Mapbox-specific bounds helper lives in src/infrastructure/mapbox/mapboxMap.js.
 * New code should import from those modules directly.
 */

export {
  getDistance,
  findClosestCoordIndex,
  getBuildingCenterCoordinates,
} from '../domain/entities/geo'

export { getBoundsFromCoordinates } from '../infrastructure/mapbox/mapboxMap'
