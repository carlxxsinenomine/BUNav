/**
 * Frontend composition root. This is the one place that knows which concrete
 * implementations satisfy the domain ports. Everything else depends on the
 * contracts only.
 */

import mapboxgl from 'mapbox-gl'
import { createApiClient } from '../infrastructure/api/apiClient'
import { createHttpPlaceRepository } from '../infrastructure/http/httpPlaceRepository'
import { createMapboxDirectionsService } from '../infrastructure/mapbox/mapboxDirections'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

export const createServices = (overrides = {}) => {
  const apiClient = overrides.apiClient || createApiClient(API_URL)
  const placeRepository =
    overrides.placeRepository || createHttpPlaceRepository(apiClient)
  const directionsService =
    overrides.directionsService || createMapboxDirectionsService(() => mapboxgl.accessToken)

  return { API_URL, apiClient, placeRepository, directionsService }
}
