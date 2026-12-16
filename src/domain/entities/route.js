/**
 * Route entity: normalises the Mapbox Directions response into the shape the
 * UI consumes, and computes the live "remaining distance/time" readout.
 */

import { getDistance } from './geo'

export const normalizeDirectionsRoute = (rawRoute) => {
  if (!rawRoute) return null

  const steps = []
  rawRoute.legs?.forEach((leg) => {
    leg.steps?.forEach((step) => {
      steps.push({
        instruction: step.maneuver.instruction,
        distance: step.distance,
        duration: step.duration,
        name: step.name || 'Unnamed Road',
        maneuver: step.maneuver,
      })
    })
  })

  return {
    distance: rawRoute.distance,
    duration: rawRoute.duration,
    geometry: rawRoute.geometry,
    legs: rawRoute.legs || [],
    steps,
  }
}

/**
 * Pure version of the step-advancement math previously inline in useNavigation.
 * Mirrors the original calculations exactly (including toFixed/round/ceil).
 */
export const computeRemainingRoute = ({ directions, currentStep, currentLocation }) => {
  const nextStepIndex = currentStep + 1

  if (nextStepIndex >= directions.length) {
    const finalStep = directions[directions.length - 1]
    const distToEnd = getDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      finalStep.maneuver.location[1],
      finalStep.maneuver.location[0]
    )

    return {
      totalDistance: (distToEnd / 1000).toFixed(1),
      totalTime: Math.ceil(distToEnd / 1.4 / 60),
      nextStepIndex: null,
      shouldAdvance: false,
      arrived: distToEnd < 20,
    }
  }

  const nextStep = directions[nextStepIndex]
  const distToNextManeuver = getDistance(
    currentLocation.latitude,
    currentLocation.longitude,
    nextStep.maneuver.location[1],
    nextStep.maneuver.location[0]
  )

  let futureDist = 0
  let futureDuration = 0
  for (let i = nextStepIndex; i < directions.length; i++) {
    futureDist += directions[i].distance
    futureDuration += directions[i].duration
  }

  const currentStepObj = directions[currentStep]
  const currentSpeed =
    currentStepObj.distance > 0 && currentStepObj.duration > 0
      ? currentStepObj.distance / currentStepObj.duration
      : 1.4
  const timeToNextManeuver = distToNextManeuver / currentSpeed
  const remainingMeters = distToNextManeuver + futureDist
  const remainingSeconds = timeToNextManeuver + futureDuration

  return {
    totalDistance: (remainingMeters / 1000).toFixed(1),
    totalTime: Math.round(remainingSeconds / 60),
    nextStepIndex,
    shouldAdvance: distToNextManeuver < 30,
    arrived: false,
  }
}
