/**
 * The shareable "@loc:lat,lng" format used by the search bar and the
 * copy-location popup. Kept in the domain so both adapters use one parser.
 */

export const LOCATION_SHARE_PREFIX = '@loc:'
const LOCATION_SHARE_PATTERN = /^@loc:(-?\d+\.\d+),(-?\d+\.\d+)$/

export const encodeLocationShare = ({ lat, lng }) =>
  `${LOCATION_SHARE_PREFIX}${lat.toFixed(6)},${lng.toFixed(6)}`

export const parseLocationShare = (text) => {
  const match = String(text ?? '').trim().match(LOCATION_SHARE_PATTERN)
  if (!match) return null
  return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) }
}

/** Description shown on the synthesised "Shared Location" popup. */
export const formatSharedDescription = ({ lat, lng }) =>
  `${lat.toFixed(6)}, ${lng.toFixed(6)}`
