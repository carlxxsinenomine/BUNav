import React, { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import MapboxDraw from '@mapbox/mapbox-gl-draw'
import 'mapbox-gl/dist/mapbox-gl.css'
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css'

export default function Map() {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const drawRef = useRef(null)
  const [isDrawing, setIsDrawing] = useState(false)

  const exportToJSON = () => {
    if (!drawRef.current) return

    const data = drawRef.current.getAll()
    const geojson = {
      type: 'FeatureCollection',
      features: data.features,
    }

    // Create a blob and download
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
    if (!containerRef.current) return

    const apiKey = import.meta.env.VITE_MAPBOX_API_KEY

    if (!apiKey) {
      console.error('Mapbox API key not found. Please set VITE_MAPBOX_API_KEY in your .env file.')
      return
    }

    mapboxgl.accessToken = apiKey

    // Initialize the map
    mapRef.current = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/outdoors-v12',
      center: [-74.5, 40], // Default to New York area
      zoom: 15,
      pitch: 60, // Tilt the map for 3D effect
      bearing: 0, // Face north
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

    // Wait for the map to load before adding layers
    mapRef.current.on('load', () => {
      // Add 3D building layer from Mapbox tileset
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

      // Add draw control to the map
      mapRef.current.addControl(drawRef.current)

      // Add navigation controls
      mapRef.current.addControl(new mapboxgl.NavigationControl(), 'top-right')

      // Add geolocate control to find user's current location
      const geolocate = new mapboxgl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true,
        },
        trackUserLocation: true,
        showAccuracyCircle: true,
      })

      mapRef.current.addControl(geolocate, 'top-right')

      // Automatically trigger geolocation on first load (optional)
      // Uncomment the line below if you want to automatically find user location
      // geolocate.trigger()
    })

    // Cleanup on unmount
    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
      }
    }
  }, [])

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
    </div>
  )
}
