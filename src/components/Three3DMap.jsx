import React, { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import MapboxDraw from '@mapbox/mapbox-gl-draw'
import 'mapbox-gl/dist/mapbox-gl.css'
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css'
import SearchBar from './SearchBar'

export default function Map() {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const drawRef = useRef(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [coloredBuildings, setColoredBuildings] = useState([])
  const [showBuildingModal, setShowBuildingModal] = useState(false)
  const [buildingInput, setBuildingInput] = useState({ name: '', color: '#ff0000' })
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [navigationMode, setNavigationMode] = useState(false)
  const [currentLocation, setCurrentLocation] = useState(null)
  const [route, setRoute] = useState(null)
  const [directions, setDirections] = useState([])
  const [currentStep, setCurrentStep] = useState(0)
  const [routingProfile, setRoutingProfile] = useState('walking') // walking, cycling, or driving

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

      console.log(`Loaded ${features.length} areas from OpenStreetMap`)
      setLoading(false)
    } catch (err) {
      console.error('Error loading from OSM:', err)
      setError('Failed to load data from OpenStreetMap. Please try again.')
      setLoading(false)
    }
  }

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

    console.log('Exported campuses.json:', geojson)
  }

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    // Use a demo token for testing - replace with your own token
    const apiKey = import.meta.env.VITE_MAPBOX_API_KEY || 'pk.eyJ1IjoiZXhhbXBsZSIsImEiOiJjbGV4YW1wbGUifQ.example'

    mapboxgl.accessToken = apiKey

    // Initialize the map
    mapRef.current = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/outdoors-v12',
      center: [123.75, 13.5],
      zoom: 12,
      pitch: 60,
      bearing: 0,
    })

    // Initialize the drawing tool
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
      // Add 3D building layer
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

      mapRef.current.addControl(drawRef.current)

      mapRef.current.on('draw.create', handleDrawComplete)
      mapRef.current.on('draw.update', handleDrawComplete)

      mapRef.current.on('click', '3d-buildings', (e) => {
        if (e.features.length > 0) {
          const feature = e.features[0]
          setSelectedBuilding(feature)
          setBuildingInput({ name: '', color: '#ff0000' })
          setShowBuildingModal(true)
        }
      })

      mapRef.current.on('mouseenter', '3d-buildings', () => {
        mapRef.current.getCanvas().style.cursor = 'pointer'
      })
      mapRef.current.on('mouseleave', '3d-buildings', () => {
        mapRef.current.getCanvas().style.cursor = ''
      })

      loadCampusesGeoJSON()
      loadMainGatesGeoJSON()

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
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'min_height'],
          'fill-extrusion-opacity': 0.8,
        },
      }, '3d-buildings')

      mapRef.current.addControl(new mapboxgl.NavigationControl(), 'top-right')

      const geolocate = new mapboxgl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true,
        },
        trackUserLocation: true,
        showAccuracyCircle: false,
      })

      mapRef.current.addControl(geolocate, 'top-right')

      geolocate.on('geolocate', (position) => {
        setCurrentLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
      })
    })

    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  // Update colored buildings when state changes
  useEffect(() => {
    if (mapRef.current && mapRef.current.getSource('colored-buildings')) {
      mapRef.current.getSource('colored-buildings').setData({
        type: 'FeatureCollection',
        features: coloredBuildings,
      })
    }
  }, [coloredBuildings])

  const handleDrawComplete = () => {
    const data = drawRef.current.getAll()
    const lastFeature = data.features[data.features.length - 1]

    if (lastFeature && lastFeature.geometry.type === 'Point' && !lastFeature.properties?.label) {
      const label = prompt('Enter a label/name for this location:')
      if (label) {
        drawRef.current.setFeatureProperty(lastFeature.id, 'label', label)
        console.log(`Point labeled as: ${label}`)
      }
    }
  }

  const startNavigation = async (destination) => {
    if (!currentLocation) {
      alert('Please enable location first to start navigation')
      return
    }

    try {
      const apiKey = mapboxgl.accessToken
      
      // Use selected routing profile (walking is more accurate for campus)
      const url = `https://api.mapbox.com/directions/v5/mapbox/${routingProfile}/${currentLocation.longitude},${currentLocation.latitude};${destination[0]},${destination[1]}?steps=true&geometries=geojson&overview=full&access_token=${apiKey}`

      const response = await fetch(url)
      const data = await response.json()

      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0]
        setRoute(route)
        setNavigationMode(true)
        setCurrentStep(0)

        const steps = []
        route.legs.forEach(leg => {
          leg.steps.forEach(step => {
            steps.push({
              instruction: step.maneuver.instruction,
              distance: step.distance,
              duration: step.duration,
              name: step.name || 'Unnamed Road',
            })
          })
        })
        setDirections(steps)

        displayRoute(route.geometry.coordinates)

        const bounds = getBoundsFromCoordinates(route.geometry.coordinates)
        mapRef.current.fitBounds(bounds, { padding: 100 })

        console.log(`Navigation started: ${steps.length} steps, ${Math.round(route.distance / 1000)}km`)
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

  const handleSaveBuilding = () => {
    if (!buildingInput.name.trim()) {
      alert('Please enter a building name')
      return
    }

    if (!selectedBuilding) return

    const newBuilding = {
      type: 'Feature',
      properties: {
        name: buildingInput.name,
        color: buildingInput.color,
        height: selectedBuilding.properties?.height || 10,
        min_height: selectedBuilding.properties?.min_height || 0,
      },
      geometry: selectedBuilding.geometry,
    }

    const updatedBuildings = [...coloredBuildings, newBuilding]
    setColoredBuildings(updatedBuildings)
    saveBuildingsToJSON(updatedBuildings)

    console.log(`Building "${buildingInput.name}" colored as ${buildingInput.color}`)
    setShowBuildingModal(false)
    setBuildingInput({ name: '', color: '#ff0000' })
  }

  const saveBuildingsToJSON = (buildings) => {
    const geojson = {
      type: 'FeatureCollection',
      features: buildings,
    }

    const dataStr = JSON.stringify(geojson, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'buildings.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    console.log('Saved colored buildings to buildings.json')
  }

  const loadMainGatesGeoJSON = async () => {
    try {
      const response = await fetch('/main_gates.json')
      if (!response.ok) throw new Error('Failed to load main_gates.json')

      const geojson = await response.json()

      if (geojson.features && geojson.features.length > 0) {
        mapRef.current.addSource('main-gates-source', {
          type: 'geojson',
          data: geojson,
        })

        mapRef.current.addLayer({
          id: 'main-gates-circle',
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

        // Add click handler for gates
        mapRef.current.on('click', 'main-gates-circle', (e) => {
          if (e.features.length > 0) {
            const feature = e.features[0]
            setSelectedBuilding(feature)
            setBuildingInput({ name: '', color: '#ff0000' })
            setShowBuildingModal(true)
          }
        })

        mapRef.current.on('mouseenter', 'main-gates-circle', () => {
          mapRef.current.getCanvas().style.cursor = 'pointer'
        })
        mapRef.current.on('mouseleave', 'main-gates-circle', () => {
          mapRef.current.getCanvas().style.cursor = ''
        })

        console.log(`Loaded ${geojson.features.length} main gates from main_gates.json`)
      }
    } catch (err) {
      console.error('Error loading main_gates.json:', err)
    }
  }

  const handleSearchSelect = (suggestion) => {
    if (!mapRef.current) return

    const { type, coordinates } = suggestion

    if (type === 'gate') {
      // For gates, zoom to the point
      mapRef.current.flyTo({
        center: coordinates,
        zoom: 16,
        pitch: 45,
        duration: 1000,
      })

      // Add a marker or highlight
      if (mapRef.current.getLayer('search-marker')) {
        mapRef.current.removeLayer('search-marker')
        mapRef.current.removeSource('search-marker')
      }

      mapRef.current.addSource('search-marker', {
        type: 'geojson',
        data: {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: coordinates,
          },
        },
      })

      mapRef.current.addLayer({
        id: 'search-marker',
        type: 'circle',
        source: 'search-marker',
        paint: {
          'circle-radius': 12,
          'circle-color': '#FFD700',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#FFA500',
        },
      })
    } else if (type === 'campus') {
      // For campuses, zoom to bounds
      try {
        const bounds = new mapboxgl.LngLatBounds()
        
        // coordinates is [[[lng, lat], [lng, lat], ...]] for polygons
        if (Array.isArray(coordinates) && coordinates.length > 0) {
          const polygon = coordinates[0] // Get the first ring of the polygon
          
          // Iterate through all coordinate pairs in the polygon
          polygon.forEach((point) => {
            if (Array.isArray(point) && point.length === 2) {
              bounds.extend([point[0], point[1]])
            }
          })

          // Only fit bounds if they are valid
          if (bounds.getNorthEast() && bounds.getSouthWest()) {
            mapRef.current.fitBounds(bounds, { 
              padding: 50, 
              duration: 1000,
              maxZoom: 15
            })
          }
        }
      } catch (err) {
        console.error('Error zooming to campus:', err)
      }

      // Highlight the campus
      if (mapRef.current.getLayer('search-marker')) {
        mapRef.current.removeLayer('search-marker')
        mapRef.current.removeSource('search-marker')
      }
    }
  }

  const handleSearch = (query) => {
    // Search functionality for manual search
    const queryLower = query.toLowerCase()
    console.log('Searching for:', query)
    // This would be called if user manually searches using the search button
  }

  const loadCampusesGeoJSON = async () => {
    try {
      const response = await fetch('/campuses.json')
      if (!response.ok) throw new Error('Failed to load campuses.json')

      const geojson = await response.json()

      if (geojson.features && geojson.features.length > 0) {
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

        console.log(`Loaded ${geojson.features.length} campuses from campuses.json`)
      }
    } catch (err) {
      console.error('Error loading campuses.json:', err)
    }
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh' }}>
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100vh',
          position: 'relative',
        }}
      />
      <SearchBar onSearch={handleSearch} onSelect={handleSearchSelect} />
      <button
        onClick={() => setIsDrawing(!isDrawing)}
        style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          padding: '10px 16px',
          backgroundColor: isDrawing ? '#ff6b6b' : '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '14px',
          fontWeight: 'bold',
          zIndex: 10,
        }}
      >
        {isDrawing ? 'Drawing Enabled' : 'Enable Drawing'}
      </button>
      <button
        onClick={exportToJSON}
        style={{
          position: 'absolute',
          top: '20px',
          left: '170px',
          padding: '10px 16px',
          backgroundColor: '#28a745',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '14px',
          fontWeight: 'bold',
          zIndex: 10,
        }}
      >
        Export to JSON
      </button>
      <button
        onClick={loadFromOSM}
        disabled={loading}
        style={{
          position: 'absolute',
          top: '20px',
          left: '330px',
          padding: '10px 16px',
          backgroundColor: loading ? '#6c757d' : '#17a2b8',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: loading ? 'not-allowed' : 'pointer',
          fontSize: '14px',
          fontWeight: 'bold',
          zIndex: 10,
        }}
      >
        {loading ? 'Loading...' : 'Load from OSM'}
      </button>
      {error && (
        <div
          style={{
            position: 'absolute',
            top: '70px',
            left: '20px',
            padding: '10px 16px',
            backgroundColor: '#f8d7da',
            color: '#721c24',
            border: '1px solid #f5c6cb',
            borderRadius: '4px',
            fontSize: '14px',
            maxWidth: '400px',
            zIndex: 10,
          }}
        >
          {error}
        </div>
      )}
      {showBuildingModal && (
        <div
          style={{
            position: 'fixed',
            top: '0',
            left: '0',
            right: '0',
            bottom: '0',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={() => setShowBuildingModal(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '30px',
              borderRadius: '8px',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
              minWidth: '400px',
              zIndex: 1001,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ marginTop: '0', marginBottom: '20px' }}>Building Options</h2>
            
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ marginTop: '0' }}>Color and Name This Building</h3>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Building Name:
                </label>
                <input
                  type="text"
                  value={buildingInput.name}
                  onChange={(e) => setBuildingInput({ ...buildingInput, name: e.target.value })}
                  placeholder="Enter building name"
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ccc',
                    borderRadius: '4px',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Building Color:
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="color"
                    value={buildingInput.color}
                    onChange={(e) => setBuildingInput({ ...buildingInput, color: e.target.value })}
                    style={{
                      width: '60px',
                      height: '40px',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  />
                  <span style={{ fontSize: '14px', color: '#666' }}>{buildingInput.color}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={handleSaveBuilding}
                  style={{
                    flex: 1,
                    padding: '10px 16px',
                    backgroundColor: '#007bff',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: 'bold',
                  }}
                >
                  Save Building
                </button>
              </div>
            </div>

            <hr style={{ margin: '20px 0' }} />

            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ marginTop: '0' }}>Navigation</h3>
              
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Routing Mode:
                </label>
                <select
                  value={routingProfile}
                  onChange={(e) => setRoutingProfile(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ccc',
                    borderRadius: '4px',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                >
                  <option value="walking">🚶 Walking (Best for Campus)</option>
                  <option value="cycling">🚴 Cycling</option>
                  <option value="driving">🚗 Driving</option>
                </select>
              </div>
              
              <button
                onClick={() => {
                  if (currentLocation && selectedBuilding) {
                    // Extract the centroid of the building polygon
                    let coords;
                    if (selectedBuilding.geometry.type === 'Polygon') {
                      const coordinates = selectedBuilding.geometry.coordinates[0]
                      // Calculate centroid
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
                  padding: '10px 16px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 'bold',
                }}
              >
                Navigate to This Location
              </button>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowBuildingModal(false)}
                style={{
                  padding: '10px 16px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 'bold',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {navigationMode && (
        <div
          style={{
            position: 'absolute',
            bottom: '20px',
            left: '20px',
            backgroundColor: 'white',
            borderRadius: '8px',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.2)',
            padding: '20px',
            maxWidth: '400px',
            maxHeight: '400px',
            overflow: 'auto',
            zIndex: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ margin: '0' }}>Turn-by-Turn Directions</h3>
            <button
              onClick={stopNavigation}
              style={{
                backgroundColor: '#dc3545',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                padding: '5px 10px',
                cursor: 'pointer',
                fontSize: '12px',
              }}
            >
              End Navigation
            </button>
          </div>

          {route && (
            <div style={{ marginBottom: '15px', fontSize: '14px', color: '#666' }}>
              <p>
                <strong>Total Distance:</strong> {Math.round(route.distance / 1000 * 10) / 10} km
              </p>
              <p>
                <strong>Estimated Time:</strong> {Math.round(route.duration / 60)} minutes
              </p>
            </div>
          )}

          <div style={{ borderTop: '1px solid #eee', paddingTop: '10px' }}>
            {directions.length > 0 ? (
              <div>
                <div
                  style={{
                    backgroundColor: '#007bff',
                    color: 'white',
                    padding: '10px',
                    borderRadius: '4px',
                    marginBottom: '10px',
                  }}
                >
                  <p style={{ margin: '0', fontWeight: 'bold', marginBottom: '5px' }}>
                    Step {currentStep + 1} of {directions.length}
                  </p>
                  <p style={{ margin: '0', fontSize: '14px' }}>{directions[currentStep].instruction}</p>
                  {directions[currentStep].name && (
                    <p style={{ margin: '5px 0 0 0', fontSize: '12px', opacity: 0.9 }}>
                      on {directions[currentStep].name}
                    </p>
                  )}
                  <p style={{ margin: '5px 0 0 0', fontSize: '12px' }}>
                    {Math.round(directions[currentStep].distance)} m
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                  <button
                    onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                    disabled={currentStep === 0}
                    style={{
                      flex: 1,
                      padding: '8px',
                      backgroundColor: currentStep === 0 ? '#e0e0e0' : '#17a2b8',
                      color: currentStep === 0 ? '#999' : 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
                      fontSize: '12px',
                      fontWeight: 'bold',
                    }}
                  >
                    ← Previous
                  </button>
                  <button
                    onClick={() => setCurrentStep(Math.min(directions.length - 1, currentStep + 1))}
                    disabled={currentStep === directions.length - 1}
                    style={{
                      flex: 1,
                      padding: '8px',
                      backgroundColor: currentStep === directions.length - 1 ? '#e0e0e0' : '#17a2b8',
                      color: currentStep === directions.length - 1 ? '#999' : 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: currentStep === directions.length - 1 ? 'not-allowed' : 'pointer',
                      fontSize: '12px',
                      fontWeight: 'bold',
                    }}
                  >
                    Next →
                  </button>
                </div>

                <div style={{ fontSize: '12px', color: '#666', maxHeight: '150px', overflowY: 'auto' }}>
                  <p style={{ marginTop: '0', fontWeight: 'bold', marginBottom: '8px' }}>Upcoming Steps:</p>
                  {directions.map((step, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '8px',
                        backgroundColor: idx === currentStep ? '#e7f3ff' : '#f9f9f9',
                        borderLeft: idx === currentStep ? '3px solid #007bff' : '3px solid #ddd',
                        marginBottom: '5px',
                        borderRadius: '2px',
                        cursor: 'pointer',
                      }}
                      onClick={() => setCurrentStep(idx)}
                    >
                      <p style={{ margin: '0', fontSize: '12px' }}>
                        <strong>{idx + 1}.</strong> {step.instruction}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p style={{ color: '#666', textAlign: 'center' }}>Loading directions...</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}