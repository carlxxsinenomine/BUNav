import React, { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import MapboxDraw from '@mapbox/mapbox-gl-draw'
import 'mapbox-gl/dist/mapbox-gl.css'
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css'
import SearchBar from './SearchBar'
import Snackbar from './Snackbar'
import { Analytics } from "@vercel/analytics/react"
import { track } from '@vercel/analytics/react'

// CONFIGURATION: API URL
const API_URL = 'https://bu-nav-server.vercel.app/api';

// Helper to calculate distance between two coordinates in meters
const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3 // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const Δφ = ((lat2 - lat1) * Math.PI) / 180
  const Δλ = ((lon2 - lon1) * Math.PI) / 180

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c
}

export default function Map() {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const drawRef = useRef(null)
  const geolocateControlRef = useRef(null) // REF FOR CUSTOM GEOLOCATE TRIGGER
  const CAMPUS_ZOOM_LEVEL = 14

  // State
  const [error, setError] = useState(null)
  const [coloredBuildings, setColoredBuildings] = useState([])
  const [hiddenIds, setHiddenIds] = useState([]) 
  const [isSavedBuilding, setIsSavedBuilding] = useState(false)
  const [showBuildingModal, setShowBuildingModal] = useState(false)
  const [buildingInput, setBuildingInput] = useState({ name: '', color: '#ff0000' })
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [popupPos, setPopupPos] = useState(null)
  
  // Custom Toolbar State
  const [is3DMode, setIs3DMode] = useState(true)
  const [showPOI, setShowPOI] = useState(true)
  const [showInfoModal, setShowInfoModal] = useState(false);
  // Location State
  const [isLocationEnabled, setIsLocationEnabled] = useState(false);

  // Snackbar State
  const [snackbarOpen, setSnackbarOpen] = useState(false)
  const [snackbarMessage, setSnackbarMessage] = useState('')
  const [snackbarVariant, setSnackbarVariant] = useState('info')

  // Navigation State
  const [navigationMode, setNavigationMode] = useState(false)
  const [isNavMinimized, setIsNavMinimized] = useState(false)
  const [currentLocation, setCurrentLocation] = useState(null)
  const [userLocation, setUserLocation] = useState(null)
  const [route, setRoute] = useState(null)
  const [directions, setDirections] = useState([])
  const [currentStep, setCurrentStep] = useState(0)
  const [routingProfile, setRoutingProfile] = useState('walking')
  const [totalDistance, setTotalDistance] = useState(0)
  const [totalTime, setTotalTime] = useState(0)
  // Automatic Step Updates based on Location
  // Automatic Updates: Instructions & Route Line
  // Automatic Step Updates based on Location
  // Automatic Updates: Instructions & Route Line & REMAINING DATA
  useEffect(() => {
    if (!navigationMode || !currentLocation || !route || !directions.length) return

    // --- PART 1: VISUAL LINE UPDATE (Relative to User) ---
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

    // --- PART 2: DATA & INSTRUCTION UPDATES ---
    
    // 1. Calculate Distance to the next maneuver point
    const nextStepIndex = currentStep + 1;
    
    // Check if we are at the end
    if (nextStepIndex >= directions.length) {
       const finalStep = directions[directions.length - 1];
       const distToEnd = getDistance(
          currentLocation.latitude, 
          currentLocation.longitude, 
          finalStep.maneuver.location[1], 
          finalStep.maneuver.location[0]
       );
       
       // Update display for the final stretch
       setTotalDistance((distToEnd / 1000).toFixed(1));
       setTotalTime(Math.ceil((distToEnd / 1.4) / 60)); // Approx walking speed 1.4m/s

       if (distToEnd < 20) {
          showSnackbar("You have arrived at your destination.", "success")
          stopNavigation()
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

    // --- NEW CODE: Calculate Total Remaining Distance & Time ---
    
    // A. Sum up distance/duration of all FUTURE steps (after the upcoming turn)
    let futureDist = 0;
    let futureDuration = 0;
    
    for (let i = nextStepIndex; i < directions.length; i++) {
        futureDist += directions[i].distance;
        futureDuration += directions[i].duration;
    }

    // B. Calculate time for the CURRENT leg (User -> Next Turn)
    // We use the average speed of the current step to estimate remaining time for this leg
    const currentStepObj = directions[currentStep];
    const currentSpeed = (currentStepObj.distance > 0 && currentStepObj.duration > 0) 
        ? (currentStepObj.distance / currentStepObj.duration) 
        : 1.4; // Default to ~1.4 m/s (walking) if data is missing
        
    const timeToNextManeuver = distToNextManeuver / currentSpeed;

    // C. Update State
    const remainingMeters = distToNextManeuver + futureDist;
    const remainingSeconds = timeToNextManeuver + futureDuration;

    setTotalDistance((remainingMeters / 1000).toFixed(1)); // Convert to km
    setTotalTime(Math.round(remainingSeconds / 60));       // Convert to minutes
    // -----------------------------------------------------------

    // Advance to next step if close enough
    if (distToNextManeuver < 30) {
      setCurrentStep(nextStepIndex)
      
      mapRef.current.easeTo({
        center: [currentLocation.longitude, currentLocation.latitude],
        zoom: 18,
        pitch: 55,
        bearing: mapRef.current.getBearing()
      })
    }
  }, [currentLocation, navigationMode, route, directions, currentStep])

  // --- API FUNCTIONS START ---

  const loadBuildingsGeoJSON = async () => {
  try {
      const response = await fetch(`${API_URL}/buildings`)
      if (!response.ok) throw new Error('Failed to load buildings from database')

      const geojson = await response.json()

      if (geojson?.type === 'FeatureCollection' && geojson.features?.length) {
        setColoredBuildings(geojson.features)

        const idsToHide = geojson.features
          .map(f => f.properties?.original_id)
          .filter(id => id !== undefined && id !== null)

        setHiddenIds(idsToHide)
      }
    } catch (err) {
      console.error('Error loading buildings:', err)
      setError('Failed to connect to database for buildings')
    }
  }


  const loadCampusesGeoJSON = async () => {
    try {
      const response = await fetch(`${API_URL}/campuses`)
      if (!response.ok) throw new Error('Failed to load campuses from database')

      const geojson = await response.json()

      if (!geojson || geojson.type !== 'FeatureCollection') return

      mapRef.current.addSource('campuses-source', {
        type: 'geojson',
        data: geojson,
      })

      mapRef.current.addLayer({
        id: 'campuses-fill',
        type: 'fill',
        source: 'campuses-source',
        paint: {
          'fill-color': '#088',
          'fill-opacity': 0.1,
        },
      })

      mapRef.current.addLayer({
        id: 'campuses-outline',
        type: 'line',
        source: 'campuses-source',
        paint: {
          'line-color': '#088',
          'line-width': 2,
        },
      })

      mapRef.current.addLayer({
        id: 'campuses-label',
        type: 'symbol',
        source: 'campuses-source',
        minzoom: 6,
        maxzoom: 13,
        layout: {
          'symbol-placement': 'point',
          'text-field': ['get', 'name'],
          'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
          'text-size': 14,
        },
        paint: {
          'text-color': '#006666',
          'text-halo-color': '#fff',
          'text-halo-width': 1.5,
        },
      })

      mapRef.current.on('click', 'campuses-fill', (e) => {
          if (!e.features?.length) return

          if (mapRef.current.getZoom() < CAMPUS_ZOOM_LEVEL) {
            zoomToCampus(e.features[0])
          }
        })

        mapRef.current.on('mouseenter', 'campuses-fill', () => {
          mapRef.current.getCanvas().style.cursor = 'pointer'
        })

        mapRef.current.on('mouseleave', 'campuses-fill', () => {
          mapRef.current.getCanvas().style.cursor = ''
        })

        mapRef.current.on('click', 'campuses-label', (e) => {
          if (!e.features?.length) return
          zoomToCampus(e.features[0])
        })

        mapRef.current.on('mouseenter', 'campuses-label', () => {
          mapRef.current.getCanvas().style.cursor = 'pointer'
        })

        mapRef.current.on('mouseleave', 'campuses-label', () => {
          mapRef.current.getCanvas().style.cursor = ''
        })
    } catch (err) {
      console.error('Error loading campuses:', err)
    }
  }


  const loadMainGatesGeoJSON = async () => {
  try {
    const response = await fetch(`${API_URL}/main-gates`)
    if (!response.ok) throw new Error('Failed to load main_gates from database')

    const geojson = await response.json()

    if (!geojson || geojson.type !== 'FeatureCollection') return

    mapRef.current.addSource('main-gates-source', {
          type: 'geojson',
          data: geojson,
        })

        mapRef.current.addLayer({
        id: 'main-gates-circle', minzoom: 14, type: 'circle', source: 'main-gates-source',
        layout: { visibility: 'visible' }, // Ensure visibility can be toggled
        paint: { 'circle-radius': 8, 'circle-color': '#ff6b6b', 'circle-opacity': 0.8, 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' },
      })

        mapRef.current.addLayer({
        id: 'main-gates-label', type: 'symbol', source: 'main-gates-source', minzoom: 14,
        layout: { visibility: 'visible', 'text-field': ['get', 'label'], 'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'], 'text-offset': [0, -1.5], 'text-size': 12, 'text-anchor': 'bottom' },
        paint: { 'text-color': '#ff6b6b', 'text-halo-color': '#fff', 'text-halo-width': 1 },
      })

        mapRef.current.on('click', 'main-gates-circle', (e) => {
          if (e.features.length > 0) {
            const feature = e.features[0]
            setSelectedBuilding(feature)
            setBuildingInput({ name: '', color: '#ff0000' })
            setIsSavedBuilding(true)
            setShowBuildingModal(true)
          }
        })

        mapRef.current.on('mouseenter', 'main-gates-circle', () => {
          mapRef.current.getCanvas().style.cursor = 'pointer'
        })
        mapRef.current.on('mouseleave', 'main-gates-circle', () => {
          mapRef.current.getCanvas().style.cursor = ''
        })
  } catch (err) {
    console.error('Error loading main_gates:', err)
  }
}


  // --- API FUNCTIONS END ---

  // --- MAP INITIALIZATION ---
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const apiKey = import.meta.env.VITE_MAPBOX_API_KEY
    mapboxgl.accessToken = apiKey

    mapRef.current = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/outdoors-v12',
      center: [123.74379950, 13.13906210],
      zoom: 9.5,
      pitch: 60, // Initial 3D pitch
      bearing: 0,
      attributionControl: false
    })
    
    mapRef.current.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right');

    drawRef.current = new MapboxDraw({
      displayControlsDefault: false,
      controls: { polygon: true, line_string: true, point: true, trash: true },
    })

    mapRef.current.on('load', () => {
      // 3D Buildings Layer
      mapRef.current.addLayer(
        {
          id: '3d-buildings', source: 'composite', 'source-layer': 'building',
          filter: ['==', 'extrude', 'true'], type: 'fill-extrusion', minzoom: 15,
          paint: {
            'fill-extrusion-color': '#aaa',
            'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 15, 0, 15.05, ['get', 'height']],
            'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 15, 0, 15.05, ['get', 'min_height']],
            'fill-extrusion-opacity': 0.6,
          },
        },
        'waterway-label'
      )

      mapRef.current.on('draw.create', handleDrawComplete)
      mapRef.current.on('draw.update', handleDrawComplete)
      mapRef.current.on('mouseenter', '3d-buildings', () => mapRef.current.getCanvas().style.cursor = 'pointer')
      mapRef.current.on('mouseleave', '3d-buildings', () => mapRef.current.getCanvas().style.cursor = '')

      loadCampusesGeoJSON()
      loadMainGatesGeoJSON()
      loadBuildingsGeoJSON()

      // Colored Buildings Logic
      mapRef.current.addSource('colored-buildings', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      mapRef.current.addLayer({
        id: 'colored-buildings-fill', type: 'fill-extrusion', source: 'colored-buildings',
        paint: { 'fill-extrusion-color': ['get', 'color'], 'fill-extrusion-height': ['+', ['get', 'height'], 0.1], 'fill-extrusion-base': ['get', 'min_height'], 'fill-extrusion-opacity': 0.9 },
      }, '3d-buildings')

      mapRef.current.on('click', 'colored-buildings-fill', (e) => {
        if (e.features.length > 0) {
          const feature = e.features[0]
          setSelectedBuilding(feature)
          setBuildingInput({ name: feature.properties.name || '', color: feature.properties.color || '#ff0000' })
          setIsSavedBuilding(true)
          setShowBuildingModal(true)
        }
      })
      mapRef.current.on('mouseenter', 'colored-buildings-fill', () => mapRef.current.getCanvas().style.cursor = 'pointer')
      mapRef.current.on('mouseleave', 'colored-buildings-fill', () => mapRef.current.getCanvas().style.cursor = '')

      // Initialize GeolocateControl
      const geolocate = new mapboxgl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
        showAccuracyCircle: true,
        showUserHeading: true
      })
      
      geolocateControlRef.current = geolocate; 
      mapRef.current.addControl(geolocate, 'top-right') 

      // --- FIX: Update 3D state when location is found ---
      geolocate.on('geolocate', (position) => {
        setIsLocationEnabled(true);
        const coords = [position.coords.longitude, position.coords.latitude]
        setUserLocation(coords)
        setCurrentLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude })
        
        // 1. Update the state to reflect 2D mode
        setIs3DMode(false) 
        
        // 2. (Optional) Force the map visually to 0 pitch to ensure sync
        mapRef.current.easeTo({ pitch: 0 }) 
      })

      geolocate.on('trackuserlocationstart', () => setIsLocationEnabled(true))
      geolocate.on('trackuserlocationend', () => {
        setTimeout(() => {
          const button = mapRef.current.getContainer().querySelector('.mapboxgl-ctrl-geolocate');
          const isStillOn = button && (button.classList.contains('mapboxgl-ctrl-geolocate-active') || button.classList.contains('mapboxgl-ctrl-geolocate-background') || button.classList.contains('mapboxgl-ctrl-geolocate-waiting'));
          if (isStillOn) setIsLocationEnabled(true);
          else setIsLocationEnabled(false);
        }, 50);
      })
      geolocate.on('error', () => {
        setIsLocationEnabled(false);
        console.warn('Geolocation failed or was denied.');
      })
    })

    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!mapRef.current || !mapRef.current.getLayer('3d-buildings')) return;

    const baseFilter = ['==', 'extrude', 'true'];

    if (hiddenIds.length > 0) {
      const newFilter = [
        'all',
        baseFilter,
        ['!in', ['id'], ['literal', hiddenIds]]
      ];
      mapRef.current.setFilter('3d-buildings', newFilter);
    } else {
      mapRef.current.setFilter('3d-buildings', baseFilter);
    }
  }, [hiddenIds]);

  useEffect(() => {
    if (mapRef.current && mapRef.current.getSource('colored-buildings')) {
      mapRef.current.getSource('colored-buildings').setData({
        type: 'FeatureCollection',
        features: coloredBuildings,
      })
    }
  }, [coloredBuildings])

  // --- CUSTOM TOOLBAR HANDLERS ---
  
  const handleZoomIn = () => {
    mapRef.current?.zoomIn();
  }

  const handleZoomOut = () => {
    mapRef.current?.zoomOut();
  }

  const handleResetBearing = () => {
    mapRef.current?.resetNorthPitch({ duration: 1500 });
    setIs3DMode(false);
  }

  const handleLocateUser = () => {
    // Programmatically trigger the hidden GeolocateControl
    if (geolocateControlRef.current) {
      geolocateControlRef.current.trigger();
    }
  }

  const handleToggle3D = () => {
    if (!mapRef.current) return;
    const nextState = !is3DMode;
    setIs3DMode(nextState);
    
    mapRef.current.easeTo({
      pitch: nextState ? 60 : 0,
      duration: 1000
    });
  }

  const handleTogglePOI = () => {
    if (!mapRef.current) return;
    const nextState = !showPOI;
    setShowPOI(nextState);

    const visibility = nextState ? 'visible' : 'none';
    
    if (mapRef.current.getLayer('main-gates-circle')) {
      mapRef.current.setLayoutProperty('main-gates-circle', 'visibility', visibility);
    }
    if (mapRef.current.getLayer('main-gates-label')) {
      mapRef.current.setLayoutProperty('main-gates-label', 'visibility', visibility);
    }
  }

  const handleDrawComplete = () => {
    const data = drawRef.current.getAll()
    const lastFeature = data.features[data.features.length - 1]

    if (lastFeature && lastFeature.geometry.type === 'Point' && !lastFeature.properties?.label) {
      const label = prompt('Enter a label/name for this location:')
      if (label) {
        drawRef.current.setFeatureProperty(lastFeature.id, 'label', label)
      }
    }
  }

  const zoomToCampus = (feature) => {
    if (!mapRef.current || !feature?.geometry?.coordinates) return

    const currentZoom = mapRef.current.getZoom()

    if (currentZoom >= CAMPUS_ZOOM_LEVEL) return

    const bounds = new mapboxgl.LngLatBounds()
    const polygon = feature.geometry.coordinates[0]

    polygon.forEach(coord => bounds.extend(coord))

    mapRef.current.fitBounds(bounds, {
      padding: 80,
      duration: 1000,
      maxZoom: 16,
    })
  }

  const startNavigation = async (destination) => {
    // STRICT CHECK: Both the flag must be true AND the object must exist
    if (!isLocationEnabled || !currentLocation) {
      showSnackbar('Please enable location first to start navigation. Click the location button on the top right.', 'error')
      return
    }

    try {
      const apiKey = mapboxgl.accessToken
      const url = `https://api.mapbox.com/directions/v5/mapbox/${routingProfile}/${currentLocation.longitude},${currentLocation.latitude};${destination[0]},${destination[1]}?steps=true&geometries=geojson&overview=full&access_token=${apiKey}`

      const response = await fetch(url)
      const data = await response.json()

      if (isLocationEnabled  && data.routes && data.routes.length > 0) {
        const route = data.routes[0]
        setRoute(route)
        setNavigationMode(true)
        setIsNavMinimized(false)
        setCurrentStep(0)
        setTotalDistance(Math.round(route.distance / 1000 * 10) / 10)
        setTotalTime(Math.round(route.duration / 60))

        const steps = []
        route.legs.forEach(leg => {
          leg.steps.forEach(step => {
            steps.push({
              instruction: step.maneuver.instruction,
              distance: step.distance,
              duration: step.duration,
              name: step.name || 'Unnamed Road',
              maneuver: step.maneuver, // Store maneuver to get coordinates
            })
          })
        })
        setDirections(steps)

        displayRoute(route.geometry.coordinates)

        const bounds = getBoundsFromCoordinates(route.geometry.coordinates)
        mapRef.current.fitBounds(bounds, { padding: 100 })
      }
    } catch (err) {
      console.error('Error getting directions:', err)
      setError('Failed to get directions. Please try again.')
    }
  }

  const displayRoute = (coordinates) => {
    if (mapRef.current.getSource('route')) {
      mapRef.current.removeLayer('route-line')
      mapRef.current.removeSource('route')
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
    })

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
    })
  }

  const getBoundsFromCoordinates = (coordinates) => {
    const bounds = coordinates.reduce((bounds, coord) => {
      return bounds.extend(coord)
    }, new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]))
    return bounds
  }

  const stopNavigation = () => {
    setNavigationMode(false)
    setRoute(null)
    setDirections([])
    setCurrentStep(0)
    if (mapRef.current && mapRef.current.getSource('route')) {
      mapRef.current.removeLayer('route-line')
      mapRef.current.removeSource('route')
    }
  }

  // Snackbar helper
  const showSnackbar = (message, variant = 'info', duration = 4000) => {
    setSnackbarMessage(message)
    setSnackbarVariant(variant)
    setSnackbarOpen(true)
    if (duration > 0) {
      try { window.clearTimeout(window.__snackTimer) } catch (e) {}
      window.__snackTimer = window.setTimeout(() => setSnackbarOpen(false), duration)
    }
  }

  const handleSnackbarClose = () => {
    setSnackbarOpen(false)
    try { window.clearTimeout(window.__snackTimer) } catch (e) {}
  }

  const handleSearchSelect = (suggestion) => {
    if (!mapRef.current) return

    const { type, coordinates, data } = suggestion

    // Remove existing search marker if any
    if (mapRef.current.getLayer('search-marker')) {
      mapRef.current.removeLayer('search-marker')
      mapRef.current.removeSource('search-marker')
    }

    if (type === 'gate' || type === 'point') {
      mapRef.current.flyTo({
        center: coordinates,
        zoom: 17,
        pitch: 50,
        duration: 1500,
      })
      
      mapRef.current.addSource('search-marker', {
        type: 'geojson',
        data: {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: coordinates },
        },
      })
      mapRef.current.addLayer({
        id: 'search-marker',
        type: 'circle',
        source: 'search-marker',
        paint: {
          'circle-radius': 12,
          'circle-color': '#EF4444',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#fff',
          'circle-opacity': 0.8
        },
      })

    } else if (type === 'building') {
      try {
        const bounds = new mapboxgl.LngLatBounds()
        
        if (data.geometry.type === 'Polygon') {
          data.geometry.coordinates[0].forEach(coord => bounds.extend(coord))
        } else if (data.geometry.type === 'Point') {
           bounds.extend(data.geometry.coordinates)
        }

        mapRef.current.fitBounds(bounds, {
          padding: 150,
          duration: 1500,
          pitch: 55
        })

        setSelectedBuilding(data)
        setBuildingInput({ 
            name: data.properties.name || '', 
            color: data.properties.color || '#ff0000'
        })
        setIsSavedBuilding(true)
        setShowBuildingModal(true)

      } catch (err) {
        console.error("Error zooming to building", err)
      }

    } else if (type === 'campus') {
      try {
        const bounds = new mapboxgl.LngLatBounds()
        if (Array.isArray(coordinates) && coordinates.length > 0) {
          const polygon = coordinates[0]
          polygon.forEach((point) => {
            if (Array.isArray(point) && point.length === 2) {
              bounds.extend([point[0], point[1]])
            }
          })

          mapRef.current.fitBounds(bounds, { 
            padding: 50, 
            duration: 1500,
            maxZoom: 16
          })
        }
      } catch (err) {
        console.error('Error zooming to campus:', err)
      }
    }
  }

  const handleSearch = (query) => {
    console.log('Searching for:', query)
  }

  // Helper to find the index of the closest coordinate on the route line
const findClosestCoordIndex = (coords, userLat, userLon) => {
  let minDist = Infinity
  let index = 0
  for (let i = 0; i < coords.length; i++) {
    const dist = getDistance(userLat, userLon, coords[i][1], coords[i][0])
    if (dist < minDist) {
      minDist = dist
      index = i
    }
  }
  return index
}
  // Building popup helpers: compute center and track position
  const getBuildingCenterCoordinates = (building) => {
    if (!building || !building.geometry) return null
    if (building.geometry.type === 'Polygon') {
      const coordinates = building.geometry.coordinates[0]
      const lngs = coordinates.map(c => c[0]); const lats = coordinates.map(c => c[1])
      return [lngs.reduce((a, b) => a + b, 0) / lngs.length, lats.reduce((a, b) => a + b, 0) / lats.length]
    } else if (building.geometry.type === 'Point') {
      return building.geometry.coordinates
    } else if (Array.isArray(building.geometry.coordinates[0])) {
      return building.geometry.coordinates[0]
    }
    return null
  }

  useEffect(() => {
    if (!showBuildingModal || !selectedBuilding || !mapRef.current) {
      setPopupPos(null)
      return
    }

    const updatePos = () => {
      const center = getBuildingCenterCoordinates(selectedBuilding)
      if (!center) return setPopupPos(null)
      const point = mapRef.current.project([center[0], center[1]])
      setPopupPos({ x: point.x, y: point.y, lng: center[0], lat: center[1] })
    }

    updatePos()
    const onMove = () => updatePos()
    mapRef.current.on('move', onMove)
    mapRef.current.on('zoom', onMove)
    mapRef.current.on('resize', onMove)

    return () => {
      if (mapRef.current) {
        mapRef.current.off('move', onMove)
        mapRef.current.off('zoom', onMove)
        mapRef.current.off('resize', onMove)
      }
    }
  }, [showBuildingModal, selectedBuilding, mapRef.current])

  // --- BUTTON STYLE ---
  const toolButtonStyle = {
    width: '45px',
    height: '45px',
    backgroundColor: 'white',
    borderRadius: '12px',
    border: 'none',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#374151',
    fontWeight: '600',
    fontSize: '18px',
    transition: 'background-color 0.2s, transform 0.1s',
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}>
      
      {/* Hide standard Mapbox controls top-right to avoid duplication */}
      <style>{`.mapboxgl-ctrl-top-right { display: none !important; }`}</style>
      
      <div ref={containerRef} style={{ width: '100%', height: '100vh', position: 'relative' }} />
      
      <SearchBar onSearch={handleSearch} onSelect={handleSearchSelect} userLocation={userLocation} />

      {/* --- CUSTOM VERTICAL TOOLBAR --- */}
      <div style={{
        position: 'absolute',
        right: '20px',
        top: '50%',
        transform: 'translateY(-50%)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        zIndex: 10
      }}>
        {/* Zoom In */}
        <button onClick={handleZoomIn} style={toolButtonStyle} title="Zoom In">
           <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        </button>

        {/* Zoom Out */}
        <button onClick={handleZoomOut} style={toolButtonStyle} title="Zoom Out">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        </button>

        {/* Reset Bearing */}
        <button onClick={handleResetBearing} style={toolButtonStyle} title="Reset North">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
        </button>

        {/* Locate User */}
        <button 
          onClick={handleLocateUser} 
          style={{ ...toolButtonStyle, color: isLocationEnabled ? '#2563eb' : '#374151' }} 
          title="Locate Me"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="22" y1="12" x2="18" y2="12"></line><line x1="6" y1="12" x2="2" y2="12"></line><line x1="12" y1="6" x2="12" y2="2"></line><line x1="12" y1="22" x2="12" y2="18"></line></svg>
        </button>

        {/* 3D Toggle */}
        <button 
          onClick={handleToggle3D} 
          style={{ 
            ...toolButtonStyle, 
            color: is3DMode ? '#10b981' : '#6b7280',
            fontSize: '14px' 
          }}
          title="Toggle 3D"
        >
          3D
        </button>

        {/* POI Toggle */}
        <button 
          onClick={handleTogglePOI} 
          style={{ 
            ...toolButtonStyle, 
            color: showPOI ? '#10b981' : '#6b7280',
            fontSize: '14px'
          }}
          title="Toggle POIs"
        >
          POI
        </button>

        {/* Information Button */}
        <button 
          onClick={() => setShowInfoModal(true)} 
          style={toolButtonStyle}
          title="Information"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
          </svg>
        </button>
      </div>

      {/* --- ERROR MESSAGE --- */}
      {error && (
        <div style={{
            position: 'absolute', top: '90px', left: '20px', right: '20px', padding: '12px 16px',
            backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca', borderRadius: '8px',
            fontSize: '14px', zIndex: 10, maxWidth: '400px',
        }}>
          {error}
        </div>
      )}

      {/* --- BUILDING POPUP --- */}
      {showBuildingModal && selectedBuilding && popupPos && (
        (() => {
          const cardWidth = 260
          const cardHeight = 170
          const container = containerRef.current
          const cw = container ? container.clientWidth : window.innerWidth
          const ch = container ? container.clientHeight : window.innerHeight
          let left = popupPos.x - cardWidth / 2
          let top = popupPos.y - cardHeight - 12
          left = Math.max(8, Math.min(left, cw - cardWidth - 8))
          top = Math.max(8, Math.min(top, ch - cardHeight - 8))

          return (
            <div style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, zIndex: 1001, width: `${cardWidth}px` }}>
              <div style={{ backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.12)', padding: '12px', border: '1px solid rgba(0,0,0,0.06)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'baseline' }}>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>{selectedBuilding.properties?.name || 'Selected Building'}</div>
                      {selectedBuilding.properties?.type && <div style={{ color: '#1d4ed8', fontWeight: 700, fontSize: '13px' }}>{selectedBuilding.properties.type}</div>}
                    </div>
                    {selectedBuilding.properties?.description && <div style={{ fontSize: '13px', color: '#4b5563', marginTop: '6px' }}>{selectedBuilding.properties.description}</div>}
                  </div>
                  <button aria-label='Close' onClick={() => setShowBuildingModal(false)} style={{ marginLeft: '8px', background: 'transparent', border: 'none', fontSize: '18px', color: '#374151', cursor: 'pointer' }}>×</button>
                </div>
                {/* Transport Mode Selector */}
                <div style={{ marginTop: '10px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#374151', fontSize: '13px' }}>Transport Mode</label>
                  <select value={routingProfile} onChange={(e) => setRoutingProfile(e.target.value)} style={{ width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '13px', backgroundColor: 'white', cursor: 'pointer' }}>
                    <option value="walking">Walking</option>
                    <option value="cycling">Cycling</option>
                    <option value="driving">Driving</option>
                  </select>
                </div>

                <div style={{ marginTop: '12px' }}>
                  <button onClick={() => {
                    const coords = getBuildingCenterCoordinates(selectedBuilding)
                    if (coords && currentLocation && isLocationEnabled) {
                      startNavigation(coords)
                      setShowBuildingModal(false)
                    } else {
                      showSnackbar('Please enable location first. We will try to locate you now... Please wait for the location to be enabled automatically.', 'warning')
                      handleLocateUser()
                    }
                  }} style={{ width: '100%', padding: '10px', borderRadius: '12px', border: '2px solid #3b82f6', background: 'white', color: '#0f172a', fontWeight: 800, cursor: 'pointer', fontSize: '14px' }}>
                    Navigate Here
                  </button>
                </div>
              </div>
              {/* arrow caret - position it so the tip points to the building center */}
              {
                (() => {
                  const arrowWidth = 20
                  const arrowHalf = arrowWidth / 2
                  // Compute the arrow left relative to the card. Keep some padding from edges.
                  let arrowLeft = popupPos.x - left - arrowHalf
                  const minLeft = 12
                  const maxLeft = cardWidth - 12 - arrowWidth
                  arrowLeft = Math.max(minLeft, Math.min(arrowLeft, maxLeft))

                  return (
                    <div style={{ position: 'absolute', left: `${arrowLeft}px`, top: `${cardHeight - 2}px`, width: 0, height: 0, borderLeft: '10px solid transparent', borderRight: '10px solid transparent', borderTop: '10px solid white' }} />
                  )
                })()
              }
            </div>
          )
        })()
      )}

      {/* --- SNACKBAR --- */}
      <Snackbar open={snackbarOpen} message={snackbarMessage} variant={snackbarVariant} onClose={handleSnackbarClose} />

      {/* --- NAVIGATION PANEL --- */}
      {/* --- NAVIGATION PANEL --- */}
      {navigationMode && (
        <>
          {/* MINIMIZED VIEW: Small pill button to restore panel */}
          {isNavMinimized ? (
            <div 
              onClick={() => setIsNavMinimized(false)}
              style={{ 
                position: 'absolute', bottom: '30px', left: '50%', transform: 'translateX(-50%)', zIndex: 20,
                backgroundColor: 'white', padding: '10px 20px', borderRadius: '30px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.15)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', color: '#1f2937',
                border: '1px solid rgba(0,0,0,0.05)'
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: '1' }}>
                <span style={{ fontSize: '10px', color: '#6b7280', marginBottom: '2px' }}>REMAINING</span>
                <span style={{ color: '#2563eb' }}>{totalTime} min</span> 
              </div>
              <div style={{ height: '24px', width: '1px', backgroundColor: '#e5e7eb' }}></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#4b5563', fontSize: '14px' }}>
                <span>Show Navigation</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>
              </div>
            </div>
          ) : (
            /* EXPANDED VIEW: Full Panel */
            <div style={{ position: 'absolute', bottom: '30px', left: '20px', right: '20px', maxWidth: '380px', zIndex: 20 }}>
              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(12px)', borderRadius: '16px', boxShadow: '0 13px 30px -5px rgba(0, 0, 0, 0.15)', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.5)' }}>
                
                {/* Header with Minimize and Close buttons */}
                <div style={{ padding: '20px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
                  <div>
                    <div style={{ fontSize: '13px', color: '#6b7280', fontWeight: '600', letterSpacing: '0.05em', marginBottom: '4px' }}>REMAINING</div>
                    <div style={{ fontSize: '18px', fontWeight: '700', color: '#111827' }}>{totalTime} min <span style={{ color: '#9ca3af', fontWeight: '400' }}>•</span> {totalDistance} km</div>
                  </div>
                  
                  {/* BUTTONS CONTAINER */}
                  <div style={{ position: 'absolute', top: '20px', right: '20px', display: 'flex', gap: '8px' }}>
                    {/* Minimize Button */}
                    <button 
                      onClick={() => setIsNavMinimized(true)}
                      style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#9ca3af', padding: '4px' }}
                      title="Minimize"
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                    </button>
                    {/* Stop Button */}
                    <button 
                      onClick={stopNavigation}
                      style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#676565', padding: '4px' }}
                      title="Exit Navigation"
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                  </div>
                </div>

                {/* Directions Content */}
                {directions.length > 0 && (
                  <div style={{ padding: '20px' }}>
                    <div style={{ marginBottom: '16px' }}>
                      <div style={{ fontSize: '12px', fontWeight: '600', color: '#2563eb', textTransform: 'uppercase', marginBottom: '8px' }}>Current Instruction</div>
                      <div style={{ fontSize: '22px', fontWeight: '700', color: '#1f2937', lineHeight: '1.3' }}>{directions[currentStep].instruction}</div>
                      {directions[currentStep].name && ( <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px', fontWeight: '500' }}>on {directions[currentStep].name}</div> )}
                    </div>
                    <div style={{ height: '4px', backgroundColor: '#e5e7eb', borderRadius: '2px', marginBottom: '16px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', backgroundColor: '#2563eb', width: `${((currentStep + 1) / directions.length) * 100}%`, transition: 'width 0.5s ease-out' }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>
                      <span>Step {currentStep + 1} of {directions.length}</span>
                      <span>{Math.round(directions[currentStep].distance)}m to next</span>
                    </div>
                  </div>
                )}
                
                {/* Next Step Preview */}
                {directions[currentStep + 1] && (
                  <div style={{ backgroundColor: '#f9fafb', padding: '16px 20px', borderTop: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#e5e7eb', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '700' }}>{currentStep + 2}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '11px', color: '#9ca3af', fontWeight: '600', textTransform: 'uppercase' }}>Next</div>
                      <div style={{ fontSize: '13px', color: '#4b5563', fontWeight: '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{directions[currentStep + 1].instruction}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* --- INFORMATION MODAL --- */}
      {showInfoModal && (
        <div style={{
          position: 'fixed', top: '0', left: '0', right: '0', bottom: '0', 
          backgroundColor: 'rgba(0, 0, 0, 0.6)', display: 'flex', alignItems: 'center', 
          justifyContent: 'center', zIndex: 2000, backdropFilter: 'blur(8px)'
        }} onClick={() => setShowInfoModal(false)}>
          <div style={{
            backgroundColor: 'white', padding: '32px', borderRadius: '20px', 
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', width: '450px', 
            maxWidth: '90vw', position: 'relative'
          }} onClick={(e) => e.stopPropagation()}>
            
            <button 
              onClick={() => setShowInfoModal(false)}
              style={{ position: 'absolute', top: '20px', right: '20px', border: 'none', background: 'none', cursor: 'pointer', color: '#9ca3af' }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>

            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div style={{ backgroundColor: '#eff6ff', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
              </div>
              <h2 style={{ margin: '0', color: '#111827', fontSize: '24px', fontWeight: '800' }}>About BU-Nav</h2>
              <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '4px' }}>Version 1.0.0</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <section>
                <h3 style={{ fontSize: '12px', fontWeight: '700', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Project Information</h3>
                <p style={{ fontSize: '13px', color: '#4b5563', lineHeight: '1.5', margin: '0' }}>
                  BU-Nav is an interactive campus navigation system designed to help students and visitors find buildings, gates, and points of interest across the university campuses.
                  Inspired by Kuya <a href='https://www.facebook.com/Laryll1414'>Laryll Paraiso</a>'s NEUST Navigation app.'
                </p>
              </section>
              <section>
                <h3 style={{ fontSize: '12px', fontWeight: '700', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>How to use</h3>
                <p style={{ fontSize: '13px', color: '#4b5563', lineHeight: '1.5', margin: '0' }}>
                  - Make sure location is enabled.
                  <br/>
                  - Click the Locate me button on the right and wait for the system to locate you.
                  <br/>
                  - Now you can use the Navigation feature of the app. Enjoy!
                </p>
              </section>
              <section>
                <h3 style={{ fontSize: '12px', fontWeight: '700', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Developer</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '40px', height: '40px', backgroundColor: '#f3f4f6', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: '#374151' }}>CJ</div>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827' }}>Carl Johannes Munoz</div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>Developer</div>
                  </div>
                </div>
              </section>
              <section>
                <h3 style={{ fontSize: '12px', fontWeight: '700', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Open to programming commissions</h3>
                <p style={{ fontSize: '13px', color: '#4b5563', lineHeight: '1.5', margin: '0' }}>
                  Message me nalang <a href="https://www.facebook.com/est.carlxx">Carl Sy Munoz</a>. Mobile, Web, and Desktop Applications. I also do 2D Game Development for Desktop.
                </p>
              </section>
              <div style={{ backgroundColor: '#f9fafb', padding: '16px', borderRadius: '12px', border: '1px solid #f3f4f6' }}>
                <p style={{ fontSize: '12px', color: '#9ca3af', margin: '0', textAlign: 'center' }}>
                  Powered by Mapbox GL JS & BU-Nav Server API. <br/> © 2026 University Navigation Project.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD THIS AT THE VERY END INSIDE THE PARENT DIV */}
      <Analytics />
    </div>
  )
}