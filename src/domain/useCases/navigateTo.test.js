import { describe, it, expect, vi } from 'vitest'
import { navigateTo } from './navigateTo'

const rawResponse = {
  routes: [
    {
      distance: 1000,
      duration: 600,
      geometry: { type: 'LineString', coordinates: [[123, 13], [123.1, 13.1]] },
      legs: [
        {
          steps: [
            {
              maneuver: { instruction: 'Head north', location: [123, 13] },
              distance: 100,
              duration: 120,
              name: 'Main Road',
            },
            {
              maneuver: { instruction: 'Turn left', location: [123.1, 13.1] },
              distance: 50,
              duration: 60,
              name: '',
            },
          ],
        },
      ],
    },
  ],
}

describe('navigateTo', () => {
  it('normalises the first route into domain steps', async () => {
    const directionsService = { getDirections: vi.fn(async () => rawResponse) }
    const origin = { latitude: 13, longitude: 123 }
    const destination = [123.1, 13.1]

    const route = await navigateTo({
      directionsService,
      profile: 'walking',
      origin,
      destination,
    })

    expect(directionsService.getDirections).toHaveBeenCalledWith({
      profile: 'walking',
      origin,
      destination,
    })
    expect(route.distance).toBe(1000)
    expect(route.steps).toHaveLength(2)
    expect(route.steps[0].name).toBe('Main Road')
    expect(route.steps[1].name).toBe('Unnamed Road')
  })

  it('returns null when there are no routes', async () => {
    const directionsService = { getDirections: vi.fn(async () => ({ routes: [] })) }
    const route = await navigateTo({ directionsService, profile: 'walking', origin: {}, destination: [] })
    expect(route).toBeNull()
  })
})
