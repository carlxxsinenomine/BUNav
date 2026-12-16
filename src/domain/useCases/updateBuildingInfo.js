/** Validate and persist an info update for one building feature. */

import { getOriginalId } from '../entities/building'

export const updateBuildingInfo = async ({ placeRepository, feature, info }) => {
  const originalId = getOriginalId(feature)
  if (!originalId) throw new Error('This building has no original_id, cannot save info.')

  await placeRepository.updateBuildingInfo(originalId, info)
  return { originalId, info }
}
