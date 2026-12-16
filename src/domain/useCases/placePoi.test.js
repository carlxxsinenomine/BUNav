import { describe, it, expect, vi } from 'vitest'
import { placePoi } from './placePoi'
import { DEFAULT_POI_COLOR } from '../entities/poi'

describe('placePoi', () => {
  it('creates, normalises and persists a POI', async () => {
    const placeRepository = { addPoi: vi.fn(async () => ({})) }
    const { poi, persisted } = await placePoi({
      placeRepository,
      label: '  Cafeteria  ',
      color: '',
      lng: 123.5,
      lat: 13.5,
    })

    expect(poi.label).toBe('Cafeteria')
    expect(poi.color).toBe(DEFAULT_POI_COLOR)
    expect(poi.id).toMatch(/^custom_poi_\d+$/)
    expect(persisted).toBe(true)
    expect(placeRepository.addPoi).toHaveBeenCalledWith(
      expect.objectContaining({
        geometry: { type: 'Point', coordinates: [123.5, 13.5] },
      })
    )
  })

  it('keeps the POI local when persistence fails', async () => {
    const placeRepository = { addPoi: vi.fn(async () => { throw new Error('offline') }) }
    const { poi, persisted } = await placePoi({
      placeRepository,
      label: 'Gate',
      color: '#f00',
      lng: 1,
      lat: 2,
    })
    expect(poi.label).toBe('Gate')
    expect(persisted).toBe(false)
  })

  it('rejects an empty label', async () => {
    const placeRepository = { addPoi: vi.fn() }
    await expect(
      placePoi({ placeRepository, label: '   ', lng: 1, lat: 2 })
    ).rejects.toThrow('Please enter a label.')
  })
})
