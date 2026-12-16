/** Request directions through the port and return a normalised domain Route. */

import { normalizeDirectionsRoute } from '../entities/route'

export const navigateTo = async ({ directionsService, profile, origin, destination }) => {
  const data = await directionsService.getDirections({ profile, origin, destination })
  if (!data?.routes?.length) return null
  return normalizeDirectionsRoute(data.routes[0])
}
