import { useState, useEffect } from 'react'
import { useServices } from '../app/useServices'
import { findClosestCoordIndex } from '../domain/entities/geo'
import { computeRemainingRoute } from '../domain/entities/route'
import { navigateTo } from '../domain/useCases/navigateTo'
import {
  getBoundsFromCoordinates,
  upsertRoute,
  clearRoute,
} from '../infrastructure/mapbox/mapboxMap'

export function useNavigation(mapRef, isLocationEnabled, currentLocation, showSnackbar, setError) {
  const { directionsService } = useServices()
  const [navigationMode, setNavigationMode] = useState(false)
  const [isNavMinimized, setIsNavMinimized] = useState(false)
  const [route, setRoute] = useState(null)
  const [directions, setDirections] = useState([])
  const [currentStep, setCurrentStep] = useState(0)
  const [routingProfile, setRoutingProfile] = useState('walking')
  const [totalDistance, setTotalDistance] = useState(0)
  const [totalTime, setTotalTime] = useState(0)

  const startNavigation = async (destination) => {
    if (!isLocationEnabled || !currentLocation) {
      showSnackbar('Please enable location first to start navigation. Click the location button on the top right.', 'error')
      return
    }

    try {
      const routeData = await navigateTo({
        directionsService,
        profile: routingProfile,
        origin: currentLocation,
        destination,
      })
      if (!routeData) return

      setRoute(routeData)
      setNavigationMode(true)
      setIsNavMinimized(false)
      setCurrentStep(0)
      setTotalDistance(Math.round((routeData.distance / 1000) * 10) / 10)
      setTotalTime(Math.round(routeData.duration / 60))
      setDirections(routeData.steps)

      upsertRoute(mapRef.current, routeData.geometry.coordinates)

      const bounds = getBoundsFromCoordinates(routeData.geometry.coordinates)
      mapRef.current.fitBounds(bounds, { padding: 100 })
    } catch (err) {
      console.error('Error getting directions:', err)
      setError('Failed to get directions. Please try again.')
    }
  }

  const stopNavigation = () => {
    setNavigationMode(false)
    setRoute(null)
    setDirections([])
    setCurrentStep(0)
    clearRoute(mapRef.current)
  }

  // Automatic step updates based on location
  useEffect(() => {
    if (!navigationMode || !currentLocation || !route || !directions.length) return

    const allCoords = route.geometry.coordinates
    const closestIndex = findClosestCoordIndex(
      allCoords,
      currentLocation.latitude,
      currentLocation.longitude
    )
    const futurePath = allCoords.slice(closestIndex)
    const newPath = [[currentLocation.longitude, currentLocation.latitude], ...futurePath]

    if (mapRef.current && mapRef.current.getSource('route')) {
      mapRef.current.getSource('route').setData({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: newPath },
      })
    }

    const remaining = computeRemainingRoute({ directions, currentStep, currentLocation })
    // Live readout derived from external GPS updates.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTotalDistance(remaining.totalDistance)
    setTotalTime(remaining.totalTime)

    if (remaining.arrived) {
      showSnackbar('You have arrived at your destination.', 'success')
      stopNavigation()
      return
    }

    if (remaining.shouldAdvance) {
      setCurrentStep(remaining.nextStepIndex)

      mapRef.current.easeTo({
        center: [currentLocation.longitude, currentLocation.latitude],
        zoom: 18,
        pitch: 55,
        bearing: mapRef.current.getBearing(),
      })
    }
  }, [currentLocation, navigationMode, route, directions, currentStep])

  return {
    navigationMode,
    isNavMinimized,
    setIsNavMinimized,
    route,
    directions,
    currentStep,
    routingProfile,
    setRoutingProfile,
    totalDistance,
    totalTime,
    startNavigation,
    stopNavigation,
  }
}
