import { useState, useEffect } from 'react';
import mapboxgl from 'mapbox-gl';
import { getDistance, findClosestCoordIndex, getBoundsFromCoordinates } from '../utils/geoUtils';

export function useNavigation(mapRef, isLocationEnabled, currentLocation, showSnackbar, setError) {
  const [navigationMode, setNavigationMode] = useState(false);
  const [isNavMinimized, setIsNavMinimized] = useState(false);
  const [route, setRoute] = useState(null);
  const [directions, setDirections] = useState([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [routingProfile, setRoutingProfile] = useState('walking');
  const [totalDistance, setTotalDistance] = useState(0);
  const [totalTime, setTotalTime] = useState(0);

  const displayRoute = (coordinates) => {
    if (mapRef.current.getSource('route')) {
      mapRef.current.removeLayer('route-line');
      mapRef.current.removeSource('route');
    }

    mapRef.current.addSource('route', {
      type: 'geojson',
      data: {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: coordinates,
        },
      },
    });

    mapRef.current.addLayer({
      id: 'route-line',
      type: 'line',
      source: 'route',
      layout: {
        'line-join': 'round',
        'line-cap': 'round',
      },
      paint: {
        'line-color': '#0066ff',
        'line-width': 4,
        'line-opacity': 0.8,
      },
    });
  };

  const startNavigation = async (destination) => {
    if (!isLocationEnabled || !currentLocation) {
      showSnackbar('Please enable location first to start navigation. Click the location button on the top right.', 'error');
      return;
    }

    try {
      const apiKey = mapboxgl.accessToken;
      const url = `https://api.mapbox.com/directions/v5/mapbox/${routingProfile}/${currentLocation.longitude},${currentLocation.latitude};${destination[0]},${destination[1]}?steps=true&geometries=geojson&overview=full&access_token=${apiKey}`;

      const response = await fetch(url);
      const data = await response.json();

      if (isLocationEnabled && data.routes && data.routes.length > 0) {
        const routeData = data.routes[0];
        setRoute(routeData);
        setNavigationMode(true);
        setIsNavMinimized(false);
        setCurrentStep(0);
        setTotalDistance(Math.round(routeData.distance / 1000 * 10) / 10);
        setTotalTime(Math.round(routeData.duration / 60));

        const steps = [];
        routeData.legs.forEach(leg => {
          leg.steps.forEach(step => {
            steps.push({
              instruction: step.maneuver.instruction,
              distance: step.distance,
              duration: step.duration,
              name: step.name || 'Unnamed Road',
              maneuver: step.maneuver,
            });
          });
        });
        setDirections(steps);

        displayRoute(routeData.geometry.coordinates);

        const bounds = getBoundsFromCoordinates(routeData.geometry.coordinates);
        mapRef.current.fitBounds(bounds, { padding: 100 });
      }
    } catch (err) {
      console.error('Error getting directions:', err);
      setError('Failed to get directions. Please try again.');
    }
  };

  const stopNavigation = () => {
    setNavigationMode(false);
    setRoute(null);
    setDirections([]);
    setCurrentStep(0);
    if (mapRef.current && mapRef.current.getSource('route')) {
      mapRef.current.removeLayer('route-line');
      mapRef.current.removeSource('route');
    }
  };

  // Automatic Step Updates based on Location
  useEffect(() => {
    if (!navigationMode || !currentLocation || !route || !directions.length) return;

    const allCoords = route.geometry.coordinates;
    const closestIndex = findClosestCoordIndex(allCoords, currentLocation.latitude, currentLocation.longitude);
    const futurePath = allCoords.slice(closestIndex);
    const newPath = [[currentLocation.longitude, currentLocation.latitude], ...futurePath];

    if (mapRef.current && mapRef.current.getSource('route')) {
      mapRef.current.getSource('route').setData({
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: newPath,
        },
      });
    }

    const nextStepIndex = currentStep + 1;

    if (nextStepIndex >= directions.length) {
      const finalStep = directions[directions.length - 1];
      const distToEnd = getDistance(
        currentLocation.latitude,
        currentLocation.longitude,
        finalStep.maneuver.location[1],
        finalStep.maneuver.location[0]
      );

      setTotalDistance((distToEnd / 1000).toFixed(1));
      setTotalTime(Math.ceil((distToEnd / 1.4) / 60));

      if (distToEnd < 20) {
        showSnackbar("You have arrived at your destination.", "success");
        stopNavigation();
      }
      return;
    }

    const nextStep = directions[nextStepIndex];
    const distToNextManeuver = getDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      nextStep.maneuver.location[1],
      nextStep.maneuver.location[0]
    );

    let futureDist = 0;
    let futureDuration = 0;

    for (let i = nextStepIndex; i < directions.length; i++) {
      futureDist += directions[i].distance;
      futureDuration += directions[i].duration;
    }

    const currentStepObj = directions[currentStep];
    const currentSpeed = (currentStepObj.distance > 0 && currentStepObj.duration > 0)
      ? (currentStepObj.distance / currentStepObj.duration)
      : 1.4;

    const timeToNextManeuver = distToNextManeuver / currentSpeed;

    const remainingMeters = distToNextManeuver + futureDist;
    const remainingSeconds = timeToNextManeuver + futureDuration;

    setTotalDistance((remainingMeters / 1000).toFixed(1));
    setTotalTime(Math.round(remainingSeconds / 60));

    if (distToNextManeuver < 30) {
      setCurrentStep(nextStepIndex);

      mapRef.current.easeTo({
        center: [currentLocation.longitude, currentLocation.latitude],
        zoom: 18,
        pitch: 55,
        bearing: mapRef.current.getBearing()
      });
    }
  }, [currentLocation, navigationMode, route, directions, currentStep]);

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
  };
}
