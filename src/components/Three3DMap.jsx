import React, { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import MapboxDraw from '@mapbox/mapbox-gl-draw'
import 'mapbox-gl/dist/mapbox-gl.css'
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css'
import SearchBar from './SearchBar'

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
  const CAMPUS_ZOOM_LEVEL = 14

  // State
  const [isDrawing, setIsDrawing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [coloredBuildings, setColoredBuildings] = useState([])
  const [hiddenIds, setHiddenIds] = useState([]) 
  const [isSavedBuilding, setIsSavedBuilding] = useState(false)
  const [showBuildingModal, setShowBuildingModal] = useState(false)
  const [buildingInput, setBuildingInput] = useState({ name: '', color: '#ff0000' })
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [isLocationEnabled, setIsLocationEnabled] = useState(false);

  // Navigation State
  const [navigationMode, setNavigationMode] = useState(false)
  const [currentLocation, setCurrentLocation] = useState(null)
  const [userLocation, setUserLocation] = useState(null)
  const [route, setRoute] = useState(null)
  const [directions, setDirections] = useState([])
  const [currentStep, setCurrentStep] = useState(0)
  const [routingProfile, setRoutingProfile] = useState('walking')
  const [totalDistance, setTotalDistance] = useState(0)
  const [totalTime, setTotalTime] = useState(0)

  // Automatic Step Updates based on Location
  useEffect(() => {
    if (!navigationMode || !directions.length || !currentLocation || currentStep >= directions.length) return

    const targetStep = directions[currentStep]
    const targetLng = targetStep.maneuver.location[0]
    const targetLat = targetStep.maneuver.location[1]

    const distanceToNextManeuver = getDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      targetLat,
      targetLng
    )

    if (distanceToNextManeuver < 20) {
      const nextStep = currentStep + 1
      if (nextStep < directions.length) {
        setCurrentStep(nextStep)
        
        mapRef.current.easeTo({
          center: [currentLocation.longitude, currentLocation.latitude],
          zoom: 18,
          pitch: 50,
          bearing: mapRef.current.getBearing()
        })
      } else {
        alert("You have arrived at your destination.")
        stopNavigation()
      }
    }
  }, [currentLocation, navigationMode, directions, currentStep])

  const loadFromOSM = async () => {
    if (!mapRef.current || !drawRef.current) return

    setLoading(true)
    setError(null)

    try {
      const bounds = mapRef.current.getBounds()
      const bbox = `${bounds.getSouth()},${bounds.getWest()},${bounds.getNorth()},${bounds.getEast()}`

      const query = `
        [out:json][timeout:25];
        (
          way["amenity"="university"](${bbox});
          relation["amenity"="university"](${bbox});
          way["leisure"="park"](${bbox});
          relation["leisure"="park"](${bbox});
        );
        out geom;
      `

      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: query,
      })

      if (!response.ok) throw new Error('Failed to fetch from OpenStreetMap')

      const data = await response.json()
      
      if (!data.elements || data.elements.length === 0) {
        setError('No campus or park areas found in this area. Try zooming to a university campus.')
        setLoading(false)
        return
      }

      const features = data.elements.map(element => {
        let coordinates = []
        
        if (element.type === 'way' && element.geometry) {
          coordinates = [element.geometry.map(node => [node.lon, node.lat])]
        } else if (element.type === 'relation' && element.members) {
          const outerWays = element.members.filter(m => m.role === 'outer')
          if (outerWays.length > 0 && outerWays[0].geometry) {
            coordinates = [outerWays[0].geometry.map(node => [node.lon, node.lat])]
          }
        }

        return {
          type: 'Feature',
          properties: {
            name: element.tags?.name || 'Unnamed Area',
            amenity: element.tags?.amenity,
            leisure: element.tags?.leisure,
          },
          geometry: {
            type: 'Polygon',
            coordinates: coordinates,
          },
        }
      }).filter(f => f.geometry.coordinates.length > 0)

      drawRef.current.add({
        type: 'FeatureCollection',
        features: features,
      })

      setLoading(false)
    } catch (err) {
      console.error('Error loading from OSM:', err)
      setError('Failed to load data from OpenStreetMap. Please try again.')
      setLoading(false)
    }
  }

  // Helper: Export currently drawn items (still useful for backups)
  const exportToJSON = () => {
    if (!drawRef.current) return

    const data = drawRef.current.getAll()
    const geojson = {
      type: 'FeatureCollection',
      features: data.features,
    }

    const dataStr = JSON.stringify(geojson, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'campuses.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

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
          id: 'main-gates-circle',
          minzoom: 14,
          type: 'circle',
          source: 'main-gates-source',
          paint: {
            'circle-radius': 8,
            'circle-color': '#ff6b6b',
            'circle-opacity': 0.8,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#fff',
          },
        })

        mapRef.current.addLayer({
          id: 'main-gates-label',
          type: 'symbol',
          source: 'main-gates-source',
          minzoom: 14,
          layout: {
            'text-field': ['get', 'label'],
            'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
            'text-offset': [0, -1.5],
            'text-size': 12,
            'text-anchor': 'bottom',
          },
          paint: {
            'text-color': '#ff6b6b',
            'text-halo-color': '#fff',
            'text-halo-width': 1,
          },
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


  // Modified Save Function to POST to Database
  const handleSaveBuilding = async () => {
    if (!buildingInput.name.trim()) {
      alert('Please enter a building name')
      return
    }

    if (!selectedBuilding) return

    // 1. Prepare Data
    const newBuilding = {
      type: 'Feature',
      properties: {
        name: buildingInput.name,
        color: buildingInput.color,
        height: Number(selectedBuilding.properties?.height) || 10,
        min_height: Number(selectedBuilding.properties?.min_height) || 0,
        original_id: selectedBuilding.id 
      },
      geometry: selectedBuilding.geometry,
    }

    // 2. Optimistic UI Update (Update map immediately)
    if (selectedBuilding.id !== undefined) {
      setHiddenIds(prev => {
        if (!prev.includes(selectedBuilding.id)) {
          return [...prev, selectedBuilding.id];
        }
        return prev;
      });
    }

    const updatedBuildings = [...coloredBuildings, newBuilding]
    setColoredBuildings(updatedBuildings)
    setIsSavedBuilding(true)
    setShowBuildingModal(false)

    // 3. Send to Backend
    try {
      const response = await fetch(`${API_URL}/buildings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newBuilding),
      })

      if (!response.ok) {
        throw new Error('Failed to save to database')
      }
      alert("Building Saved Successfully to Database!")
    } catch (error) {
      console.error("Save Error:", error)
      alert("Building saved locally, but failed to save to database.")
    }
  }

  // --- API FUNCTIONS END ---

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const apiKey = import.meta.env.VITE_MAPBOX_API_KEY
    mapboxgl.accessToken = apiKey

    mapRef.current = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/outdoors-v12',
      center: [123.74379950, 13.13906210],
      zoom: 9.5,
      pitch: 60,
      bearing: 0,
    })

    drawRef.current = new MapboxDraw({
      displayControlsDefault: false,
      controls: {
        polygon: true,
        line_string: true,
        point: true,
        trash: true,
      },
    })

    mapRef.current.on('load', () => {
      mapRef.current.addLayer(
        {
          id: '3d-buildings',
          source: 'composite',
          'source-layer': 'building',
          filter: ['==', 'extrude', 'true'],
          type: 'fill-extrusion',
          minzoom: 15,
          paint: {
            'fill-extrusion-color': '#aaa',
            'fill-extrusion-height': [
              'interpolate',
              ['linear'],
              ['zoom'],
              15,
              0,
              15.05,
              ['get', 'height'],
            ],
            'fill-extrusion-base': [
              'interpolate',
              ['linear'],
              ['zoom'],
              15,
              0,
              15.05,
              ['get', 'min_height'],
            ],
            'fill-extrusion-opacity': 0.6,
          },
        },
        'waterway-label'
      )
      

      // mapRef.current.addControl(drawRef.current)

      mapRef.current.on('draw.create', handleDrawComplete)
      mapRef.current.on('draw.update', handleDrawComplete)

      // Click handler for gray buildings
      // mapRef.current.on('click', '3d-buildings', (e) => {
      //   if (e.features.length > 0) {
      //     const feature = e.features[0]
      //     setSelectedBuilding(feature)
      //     setBuildingInput({ name: '', color: '#ff0000' })
      //     setIsSavedBuilding(false)
      //     setShowBuildingModal(true)
      //   }
      // })

      mapRef.current.on('mouseenter', '3d-buildings', () => {
        mapRef.current.getCanvas().style.cursor = 'pointer'
      })
      mapRef.current.on('mouseleave', '3d-buildings', () => {
        mapRef.current.getCanvas().style.cursor = ''
      })

      // LOAD DATA FROM MONGO DB
      loadCampusesGeoJSON()
      loadMainGatesGeoJSON()
      loadBuildingsGeoJSON()

      // Source for colored buildings
      mapRef.current.addSource('colored-buildings', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [],
        },
      })

      mapRef.current.addLayer({
        id: 'colored-buildings-fill',
        type: 'fill-extrusion',
        source: 'colored-buildings',
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': ['+', ['get', 'height'], 0.1],
          'fill-extrusion-base': ['get', 'min_height'],
          'fill-extrusion-opacity': 0.9,
        },
      }, '3d-buildings')

      // Click handler for colored buildings
      mapRef.current.on('click', 'colored-buildings-fill', (e) => {
        if (e.features.length > 0) {
          const feature = e.features[0]
          setSelectedBuilding(feature)
          setBuildingInput({ 
            name: feature.properties.name || '', 
            color: feature.properties.color || '#ff0000'
          })
          setIsSavedBuilding(true)
          setShowBuildingModal(true)
        }
      })

      mapRef.current.on('mouseenter', 'colored-buildings-fill', () => {
        mapRef.current.getCanvas().style.cursor = 'pointer'
      })
      mapRef.current.on('mouseleave', 'colored-buildings-fill', () => {
        mapRef.current.getCanvas().style.cursor = ''
      })

      mapRef.current.addControl(new mapboxgl.NavigationControl(), 'top-right')

      const geolocate = new mapboxgl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true,
        },
        trackUserLocation: true,
        showAccuracyCircle: true,
        showUserHeading: true
      })

      mapRef.current.addControl(geolocate, 'top-right')

      setTimeout(() => {
        

        if (!navigator.geolocation) {
          console.warn('Geolocation not supported');
          return;
        }
        if(geolocate.trigger()) {
          // Check permission status (modern browsers)
          if (navigator.permissions) {
            navigator.permissions.query({ name: 'geolocation' }).then((result) => {
              if (result.state === 'granted') {
                requestUserLocation();
              } else if (result.state === 'prompt') {
                requestUserLocation(); // This triggers the permission popup
              } else {
                console.warn('Location permission denied');
              }
            });
          } else {
            // Fallback for older browsers
            requestUserLocation();
          }
        }
        
      }, 500);
      
      geolocate.on('geolocate', (position) => {
                setIsLocationEnabled(true);

        const coords = [position.coords.longitude, position.coords.latitude]
        setUserLocation(coords)
        setCurrentLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
      })

      geolocate.on('error', () => {
        setIsLocationEnabled(false);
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

  const requestUserLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        setCurrentLocation({ latitude, longitude });
        setUserLocation([longitude, latitude]);

        // Smoothly move map to user
        if (mapRef.current) {
          mapRef.current.easeTo({
            center: [longitude, latitude],
            zoom: 17,
            pitch: 50,
            duration: 1200,
          });
        }
      },
      (error) => {
        console.warn('Location error:', error.message);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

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
    if (!currentLocation) {
      alert('Please enable location first to start navigation. Ung sa right side na bilog par')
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

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}>
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100vh',
          position: 'relative',
        }}
      />
      <SearchBar 
        onSearch={handleSearch} 
        onSelect={handleSearchSelect} 
        userLocation={userLocation} // Passed for Geofencing
      />
      
      {/* Control Buttons
      <div style={{
        position: 'absolute',
        top: '20px',
        left: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        zIndex: 10,
      }}>
        <button
          onClick={() => setIsDrawing(!isDrawing)}
          style={{
            padding: '12px 20px',
            backgroundColor: isDrawing ? '#ff6b6b' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
            transition: 'all 0.2s ease',
          }}
        >
          {isDrawing ? 'Drawing Active' : 'Enable Drawing'}
        </button>
        
        <button
          onClick={exportToJSON}
          style={{
            padding: '12px 20px',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
            transition: 'all 0.2s ease',
          }}
        >
          Export to JSON
        </button>
        
        <button
          onClick={loadFromOSM}
          disabled={loading}
          style={{
            padding: '12px 20px',
            backgroundColor: loading ? '#6c757d' : '#17a2b8',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
            transition: 'all 0.2s ease',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? 'Loading Data...' : 'Load from OSM'}
        </button>
      </div> */}

      {error && (
        <div
          style={{
            position: 'absolute',
            top: '90px',
            left: '20px',
            right: '20px',
            padding: '12px 16px',
            backgroundColor: '#fee2e2',
            color: '#991b1b',
            border: '1px solid #fecaca',
            borderRadius: '8px',
            fontSize: '14px',
            zIndex: 10,
            maxWidth: '400px',
          }}
        >
          {error}
        </div>
      )}

      {/* Building Modal */}
      {showBuildingModal && (
        <div
          style={{
            position: 'fixed',
            top: '0',
            left: '0',
            right: '0',
            bottom: '0',
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(4px)',
          }}
          onClick={() => setShowBuildingModal(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '30px',
              borderRadius: '16px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              width: '420px',
              maxWidth: '90vw',
              zIndex: 1001,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ 
              marginTop: '0', 
              marginBottom: '20px', 
              color: '#111827',
              fontWeight: '700',
              fontSize: '24px',
            }}>
              {isSavedBuilding ? selectedBuilding?.properties?.name || 'Selected Building' : 'New Building'}
            </h2>
            
            {/* {!isSavedBuilding && (
              <div style={{ marginBottom: '24px' }}>
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151', fontSize: '14px' }}>
                    Building Name
                  </label>
                  <input
                    type="text"
                    value={buildingInput.name}
                    onChange={(e) => setBuildingInput({ ...buildingInput, name: e.target.value })}
                    placeholder="Enter name"
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151', fontSize: '14px' }}>
                    Color Code
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <input
                      type="color"
                      value={buildingInput.color}
                      onChange={(e) => setBuildingInput({ ...buildingInput, color: e.target.value })}
                      style={{
                        width: '50px',
                        height: '50px',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '0',
                        backgroundColor: 'transparent'
                      }}
                    />
                  </div>
                </div>

                <button
                  onClick={handleSaveBuilding}
                  style={{
                    width: '100%',
                    padding: '14px',
                    backgroundColor: '#007bff',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '15px',
                    fontWeight: '600',
                  }}
                >
                  Save Building
                </button>
              </div>
            )} */}

            {isSavedBuilding && (
              <div style={{ marginBottom: '24px' }}>
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#374151', fontSize: '14px' }}>
                    Transport Mode
                  </label>
                  <select
                    value={routingProfile}
                    onChange={(e) => setRoutingProfile(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '14px',
                      backgroundColor: 'white',
                      cursor: 'pointer',
                    }}
                  >
                    <option value="walking">Walking</option>
                    <option value="cycling">Cycling</option>
                    <option value="driving">Driving</option>
                  </select>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#b93b0d', fontSize: '10px' }}>
                    note: make sure location is enabled.
                  </label>
                </div>
                
                <button
                  onClick={() => {
                    if (isLocationEnabled && currentLocation && selectedBuilding) {
                      let coords;
                      if (selectedBuilding.geometry.type === 'Polygon') {
                        const coordinates = selectedBuilding.geometry.coordinates[0]
                        const lngs = coordinates.map(c => c[0])
                        const lats = coordinates.map(c => c[1])
                        coords = [
                          lngs.reduce((a, b) => a + b, 0) / lngs.length,
                          lats.reduce((a, b) => a + b, 0) / lats.length
                        ]
                      } else if (selectedBuilding.geometry.type === 'Point') {
                        coords = selectedBuilding.geometry.coordinates
                      } else {
                        coords = selectedBuilding.geometry.coordinates[0]
                      }
                      startNavigation(coords)
                      setShowBuildingModal(false)
                    } else {
                      alert('Please enable location first')
                    }
                  }}
                  style={{
                    width: '100%',
                    padding: '14px',
                    backgroundColor: '#059669',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '15px',
                    fontWeight: '600',
                  }}
                >
                  Start Navigation
                </button>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowBuildingModal(false)}
                style={{
                  padding: '10px 20px',
                  backgroundColor: 'transparent',
                  color: '#6b7280',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Panel */}
      {navigationMode && (
        <div
          style={{
            position: 'absolute',
            bottom: '30px',
            left: '20px',
            right: '20px',
            maxWidth: '380px',
            zIndex: 20,
          }}
        >
          <div style={{
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(12px)',
            borderRadius: '16px',
            boxShadow: '0 10px 30px -5px rgba(0, 0, 0, 0.15)',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.5)',
          }}>
            {/* Header */}
            <div style={{ 
              padding: '20px',
              borderBottom: '1px solid #f3f4f6',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <div style={{ fontSize: '13px', color: '#6b7280', fontWeight: '600', letterSpacing: '0.05em', marginBottom: '4px' }}>
                  REMAINING
                </div>
                <div style={{ fontSize: '18px', fontWeight: '700', color: '#111827' }}>
                  {totalTime} min <span style={{ color: '#9ca3af', fontWeight: '400' }}>•</span> {totalDistance} km
                </div>
              </div>
              <button
                onClick={stopNavigation}
                style={{
                  backgroundColor: '#fee2e2',
                  color: '#991b1b',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: '600',
                  transition: 'background 0.2s'
                }}
              >
                Exit
              </button>
            </div>

            {/* Active Step */}
            {directions.length > 0 && (
              <div style={{ padding: '20px' }}>
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ 
                    fontSize: '12px', 
                    fontWeight: '600', 
                    color: '#2563eb', 
                    textTransform: 'uppercase',
                    marginBottom: '8px' 
                  }}>
                    Current Instruction
                  </div>
                  <div style={{ 
                    fontSize: '22px', 
                    fontWeight: '700', 
                    color: '#1f2937', 
                    lineHeight: '1.3' 
                  }}>
                    {directions[currentStep].instruction}
                  </div>
                  {directions[currentStep].name && (
                     <div style={{ 
                      fontSize: '15px', 
                      color: '#6b7280', 
                      marginTop: '4px',
                      fontWeight: '500' 
                    }}>
                      on {directions[currentStep].name}
                    </div>
                  )}
                </div>

                {/* Progress Bar */}
                <div style={{ 
                  height: '4px', 
                  backgroundColor: '#e5e7eb', 
                  borderRadius: '2px', 
                  marginBottom: '16px',
                  overflow: 'hidden'
                }}>
                  <div style={{ 
                    height: '100%', 
                    backgroundColor: '#2563eb',
                    width: `${((currentStep + 1) / directions.length) * 100}%`,
                    transition: 'width 0.5s ease-out'
                  }} />
                </div>
                
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  fontSize: '13px',
                  color: '#6b7280',
                  fontWeight: '500'
                }}>
                  <span>Step {currentStep + 1} of {directions.length}</span>
                  <span>{Math.round(directions[currentStep].distance)}m to next</span>
                </div>
              </div>
            )}
            
            {/* Next Step Preview */}
            {directions[currentStep + 1] && (
              <div style={{ 
                backgroundColor: '#f9fafb', 
                padding: '16px 20px',
                borderTop: '1px solid #f3f4f6',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}>
                <div style={{ 
                  width: '24px', 
                  height: '24px', 
                  borderRadius: '50%', 
                  backgroundColor: '#e5e7eb',
                  color: '#6b7280',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  fontWeight: '700'
                }}>
                  {currentStep + 2}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '11px', color: '#9ca3af', fontWeight: '600', textTransform: 'uppercase' }}>Next</div>
                  <div style={{ fontSize: '13px', color: '#4b5563', fontWeight: '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {directions[currentStep + 1].instruction}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}