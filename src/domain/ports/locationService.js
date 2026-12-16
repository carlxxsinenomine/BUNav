/**
 * Port (contract) reserved for the planned geofencing work in TODO.md.
 * Today GPS is supplied by Mapbox's GeolocateControl (infrastructure), which
 * already satisfies this shape; no other implementation is required yet.
 *
 * @typedef {object} LocationService
 * @property {() => Promise<{latitude: number, longitude: number}>} getCurrentPosition
 */

export {}
