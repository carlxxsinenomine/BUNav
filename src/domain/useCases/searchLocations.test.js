import { describe, it, expect } from 'vitest'
import { searchLocations, detectCampus } from './searchLocations'

const data = {
  campuses: [
    {
      type: 'Feature',
      properties: { name: 'Bicol University West Campus' },
      geometry: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]] },
    },
  ],
  buildings: [
    {
      type: 'Feature',
      properties: { name: 'Main Library', campus: 'West Campus', info: 'Books and study area' },
      geometry: { type: 'Point', coordinates: [0.5, 0.5] },
    },
  ],
  gates: [
    {
      type: 'Feature',
      properties: { label: 'Main Gate', category: 'Main Gates' },
      geometry: { type: 'Point', coordinates: [0.1, 0.1] },
    },
  ],
}

describe('searchLocations', () => {
  it('matches names and info, and labels gates as entrances', () => {
    const results = searchLocations(data, 'library')
    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({ type: 'building', label: 'Main Library' })

    const gateResults = searchLocations(data, 'gate')
    expect(gateResults[0]).toMatchObject({ type: 'gate', subLabel: 'Entrance / Exit' })

    const infoResults = searchLocations(data, 'study')
    expect(infoResults[0].label).toBe('Main Library')
  })

  it('deduplicates identical labels and caps at 8 results', () => {
    const many = {
      campuses: [],
      buildings: Array.from({ length: 12 }, (_, i) => ({
        type: 'Feature',
        properties: { name: `Building ${i}` },
        geometry: { type: 'Point', coordinates: [i, i] },
      })),
      gates: [],
    }
    expect(searchLocations(many, 'building')).toHaveLength(8)
  })

  it('detects the campus containing the user', () => {
    expect(detectCampus({ campuses: data.campuses, userLocation: [0.5, 0.5] })).toBe(
      'Bicol University West Campus'
    )
    expect(detectCampus({ campuses: data.campuses, userLocation: [9, 9] })).toBeNull()
  })
})
