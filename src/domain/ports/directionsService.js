/**
 * Port (contract) for turn-by-turn directions.
 *
 * @typedef {object} DirectionsService
 * @property {(args: { profile: string, origin: {latitude: number, longitude: number}, destination: [number, number] }) => Promise<object>} getDirections
 *   Returns the raw Directions API response; the navigateTo use case normalises it.
 */

export {}
