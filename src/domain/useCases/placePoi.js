/** Create a POI and persist it. Local placement survives a failed save. */

import { createPoi, toPoiFeature } from '../entities/poi'

export const placePoi = async ({ placeRepository, label, color, lng, lat }) => {
  const poi = createPoi({ label, color, lng, lat })

  let persisted = true
  try {
    await placeRepository.addPoi(toPoiFeature(poi))
  } catch {
    persisted = false
  }

  return { poi, persisted }
}
