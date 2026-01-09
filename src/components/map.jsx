import React, { useEffect, useRef } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

export default function Three3DMap() {
  const containerRef = useRef(null)
  const mapRef = useRef(null)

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
      bearing: -60, // Rotate the map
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
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100vh',
        position: 'relative',
      }}
    />
  )
}
