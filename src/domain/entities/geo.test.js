import { describe, it, expect } from 'vitest'
import {
  getDistance,
  findClosestCoordIndex,
  getBuildingCenterCoordinates,
} from './geo'

describe('geo entities', () => {
  it('computes haversine distance in meters', () => {
    expect(getDistance(0, 0, 0, 0)).toBe(0)
    // One degree of latitude is roughly 111 km.
    expect(getDistance(0, 0, 1, 0)).toBeGreaterThan(110000)
    expect(getDistance(0, 0, 1, 0)).toBeLessThan(112000)
  })

  it('finds the closest [lng, lat] coordinate', () => {
    const coords = [
      [123.0, 13.0],
      [123.5, 13.5],
      [124.0, 14.0],
    ]
    expect(findClosestCoordIndex(coords, 13.49, 123.49)).toBe(1)
  })

  it('gets a polygon center and a point center', () => {
    const polygon = {
      geometry: {
        type: 'Polygon',
        coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]],
      },
    }
    // The ring's closing coordinate is included in the original average.
    expect(getBuildingCenterCoordinates(polygon)).toEqual([0.8, 0.8])

    const point = { geometry: { type: 'Point', coordinates: [5, 6] } }
    expect(getBuildingCenterCoordinates(point)).toEqual([5, 6])
    expect(getBuildingCenterCoordinates(null)).toBeNull()
  })
})
