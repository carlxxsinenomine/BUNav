import { describe, it, expect, vi } from 'vitest'
import { createHttpPlaceRepository } from './httpPlaceRepository'

const makeClient = () => ({
  get: vi.fn(async () => ({})),
  post: vi.fn(async () => ({})),
  patch: vi.fn(async () => ({})),
})

describe('httpPlaceRepository', () => {
  it('maps each port method to the correct endpoint', async () => {
    const client = makeClient()
    const repo = createHttpPlaceRepository(client)

    await repo.getBuildings()
    await repo.getCampuses()
    await repo.getCollegePoi()
    await repo.addPoi({ id: 'p1' })
    await repo.updateBuildingInfo(42, 'Open daily')

    expect(client.get).toHaveBeenCalledWith('/buildings', {
      errorMessage: 'Failed to load buildings from database',
    })
    expect(client.get).toHaveBeenCalledWith('/campuses', {
      errorMessage: 'Failed to load campuses from database',
    })
    expect(client.get).toHaveBeenCalledWith('/college-poi', {
      errorMessage: 'Failed to load college_poi from database',
    })
    expect(client.post).toHaveBeenCalledWith(
      '/college-poi',
      { feature: { id: 'p1' } },
      { errorMessage: 'Failed to save POI to database' }
    )
    expect(client.patch).toHaveBeenCalledWith(
      '/buildings/42/info',
      { info: 'Open daily' },
      { errorMessage: 'Failed to update building info' }
    )
  })
})
