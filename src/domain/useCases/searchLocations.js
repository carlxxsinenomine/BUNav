/**
 * Search/discovery logic extracted from SearchBar.jsx.
 * Turf is a pure geometry library, so it is acceptable in the domain ring.
 */

import * as turf from '@turf/turf'

/** Attach the containing campus name to each building (geofencing). */
export const assignBuildingsToCampuses = ({ buildings, campuses }) =>
  buildings.map((building) => {
    let campusName = 'Outside Campus'
    let point = null

    if (building.geometry?.type === 'Polygon') {
      point = turf.centerOfMass(building)
    } else if (building.geometry?.type === 'Point') {
      point = building
    }

    if (point) {
      for (const campus of campuses) {
        if (
          campus.geometry?.type === 'Polygon' &&
          turf.booleanPointInPolygon(point, campus)
        ) {
          campusName = campus.properties?.name
          break
        }
      }
    }

    return { ...building, properties: { ...building.properties, campus: campusName } }
  })

/** Campus containing the user's [lng, lat], or null. */
export const detectCampus = ({ campuses, userLocation }) => {
  if (!userLocation || !campuses.length) return null
  const userPoint = turf.point(userLocation)
  const campus = campuses.find(
    (c) => c.geometry?.type === 'Polygon' && turf.booleanPointInPolygon(userPoint, c)
  )
  return campus?.properties?.name || null
}

/** Up to 8 deduplicated suggestions, preserving campus → building → gate order. */
export const searchLocations = ({ gates, campuses, buildings }, query) => {
  const normalizedQuery = query.toLowerCase()
  const results = []
  const seenLabels = new Set()

  const addResult = (item) => {
    if (!seenLabels.has(item.label)) {
      seenLabels.add(item.label)
      results.push(item)
    }
  }

  campuses.forEach((campus) => {
    if (campus.properties?.name?.toLowerCase().includes(normalizedQuery)) {
      addResult({
        type: 'campus',
        label: campus.properties.name,
        subLabel: 'University Campus',
        coordinates: campus.geometry.coordinates,
        data: campus,
      })
    }
  })

  buildings.forEach((building) => {
    const nameMatch = building.properties?.name?.toLowerCase().includes(normalizedQuery)
    const infoMatch = building.properties?.info?.toLowerCase().includes(normalizedQuery)
    if (nameMatch || infoMatch) {
      addResult({
        type: 'building',
        label: building.properties.name || 'Unnamed Building',
        subLabel: building.properties.campus || 'Outside Campus',
        coordinates: building.geometry.coordinates,
        data: building,
      })
    }
  })

  gates.forEach((gate) => {
    if (gate.properties?.label?.toLowerCase().includes(normalizedQuery)) {
      addResult({
        type: 'gate',
        label: gate.properties.label,
        subLabel:
          gate.category === 'Main Gates' || gate.properties?.category === 'Main Gates'
            ? 'Entrance / Exit'
            : 'Point of Interest',
        coordinates: gate.geometry.coordinates,
        data: gate,
      })
    }
  })

  return results.slice(0, 8)
}
