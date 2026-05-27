import React, { useEffect, useRef, useState, useCallback } from 'react'
import mapboxgl from 'mapbox-gl'
import MapboxDraw from '@mapbox/mapbox-gl-draw'
import 'mapbox-gl/dist/mapbox-gl.css'
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css'
import SearchBar from './SearchBar'
import Snackbar from './Snackbar'
import { Analytics } from "@vercel/analytics/react"
import { track } from '@vercel/analytics/react'
import { getDistance, findClosestCoordIndex, getBoundsFromCoordinates, getBuildingCenterCoordinates } from '../utils/geoUtils'
import MapToolbar from './MapToolbar'
import NavigationPanel from './NavigationPanel'
import AppInfoModal from './AppInfoModal'
import PoiModal from './PoiModal'
import BuildingInfoModal from './BuildingInfoModal'
import BuildingPopup from './BuildingPopup'
import PoiListPanel from './PoiListPanel'
import LocationSharePopup from './LocationSharePopup'
import { useNavigation } from '../hooks/useNavigation'
import { useSnackbar } from '../hooks/useSnackbar'
import { useBuildingSelection } from '../hooks/useBuildingSelection'
import { useBuildingInfo } from '../hooks/useBuildingInfo'
import { usePoi } from '../hooks/usePoi'

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_API_KEY
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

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

  // Custom Toolbar State
  const [is3DMode, setIs3DMode] = useState(true)
  const [showPoiListPanel, setShowPoiListPanel] = useState(false)
  const [showInfoModal, setShowInfoModal] = useState(false);
  // Location State
  const [isLocationEnabled, setIsLocationEnabled] = useState(false);

  // POI List State
  const [poiList, setPoiList] = useState([]);
  const [hiddenPoiLabels, setHiddenPoiLabels] = useState(new Set());

  // Location Share State
  const [locationShareEnabled, setLocationShareEnabled] = useState(true); // on by default
  const locationShareEnabledRef = useRef(true); // readable inside map callbacks
  const [clickedLocation, setClickedLocation] = useState(null); // { lngLat, screenPos }
  const clickedLocationRef = useRef(null); // keep in sync for move handler

  // --- CUSTOM HOOKS ---
  const { snackbarOpen, snackbarMessage, snackbarVariant, showSnackbar, handleSnackbarClose } = useSnackbar();

  const {
    isSavedBuilding, setIsSavedBuilding,
    showBuildingModal, setShowBuildingModal,
    buildingInput, setBuildingInput,
    selectedBuilding, setSelectedBuilding,
    popupPos, setPopupPos
  } = useBuildingSelection();

  const {
    showBuildingInfoModal, setShowBuildingInfoModal,
    buildingInfoInput, setBuildingInfoInput,
    selectedBuildingForInfo, setSelectedBuildingForInfo,
    savingInfo, handleSaveBuildingInfo
  } = useBuildingInfo(API_URL, setColoredBuildings, showSnackbar);

  const {
    tapPoiMode, tapPoiModeRef,
    showPoiModal, setShowPoiModal,
    pendingPoiCoords, setPendingPoiCoords,
    poiInput, setPoiInput,
    customPois,
    poiMarkersRef,
    handleToggleTapPoiMode,
    handlePoiModalConfirm,
    handlePoiModalCancel
  } = usePoi(API_URL, mapRef, showSnackbar, setSelectedBuilding, setIsSavedBuilding, setShowBuildingModal);

  const [userLocation, setUserLocation] = useState(null)
  const [currentLocation, setCurrentLocation] = useState(null)

  const {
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
  } = useNavigation(mapRef, isLocationEnabled, currentLocation, showSnackbar, setError)
  // Automatic Step Updates based on Location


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



  const loadCollegePOIGeoJSON = async () => {
    try {
      const response = await fetch(`${API_URL}/college-poi`)
      if (!response.ok) throw new Error('Failed to load college_poi from database')

      const geojson = await response.json()
      if (!geojson || geojson.type !== 'FeatureCollection') return

      setPoiList(geojson.features.map(f => ({ ...f, category: f.properties.category || 'Points of Interest' })))

      mapRef.current.addSource('college-poi-source', {
        type: 'geojson',
        data: geojson,
      })

      mapRef.current.addLayer({
        id: 'college-poi-circle',
        minzoom: 14,
        type: 'circle',
        source: 'college-poi-source',
        layout: { visibility: 'visible' },
        paint: {
          'circle-radius': 9,
          'circle-color': ['coalesce', ['get', 'color'], '#f59e0b'],
          'circle-opacity': 0.9,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#fff',
        },
      })

      mapRef.current.addLayer({
        id: 'college-poi-label',
        type: 'symbol',
        source: 'college-poi-source',
        minzoom: 14,
        layout: {
          visibility: 'visible',
          'text-field': ['get', 'label'],
          'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
          'text-offset': [0, -1.6],
          'text-size': 12,
          'text-anchor': 'bottom',
        },
        paint: {
          'text-color': ['coalesce', ['get', 'color'], '#f59e0b'],
          'text-halo-color': '#fff',
          'text-halo-width': 1.5,
        },
      })

      mapRef.current.on('click', 'college-poi-circle', (e) => {
        if (e.features.length > 0) {
          const feature = e.features[0]
          setSelectedBuilding(feature)
          setBuildingInput({ name: feature.properties?.label || '', color: feature.properties?.color || '#f59e0b' })
          setIsSavedBuilding(true)
          setShowBuildingModal(true)
        }
      })

      mapRef.current.on('mouseenter', 'college-poi-circle', () => {
        mapRef.current.getCanvas().style.cursor = 'pointer'
      })
      mapRef.current.on('mouseleave', 'college-poi-circle', () => {
        mapRef.current.getCanvas().style.cursor = ''
      })
    } catch (err) {
      console.error('Error loading college_poi:', err)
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

      // --- TAP-TO-PLACE POI: map click handler ---
      mapRef.current.on('click', (e) => {
        if (tapPoiModeRef.current) {
          // TAP-POI mode: place a POI
          const features = mapRef.current.queryRenderedFeatures(e.point, {
            layers: ['colored-buildings-fill', 'college-poi-circle']
          })
          if (features.length > 0) return
          setPendingPoiCoords([e.lngLat.lng, e.lngLat.lat])
          setPoiInput({ label: '', color: '#f59e0b' })
          setShowPoiModal(true)
          return
        }

        // --- LOCATION SHARE: show copy popup on any empty-map click ---
        // Guard: feature must be enabled
        if (!locationShareEnabledRef.current) return
        // Only skip if the user clicked a colored building or a POI marker
        const interactiveFeatures = mapRef.current.queryRenderedFeatures(e.point, {
          layers: ['colored-buildings-fill', 'college-poi-circle']
        })
        if (interactiveFeatures.length > 0) return // let those layers handle it

        const point = mapRef.current.project(e.lngLat)
        const payload = {
          lngLat: { lng: e.lngLat.lng, lat: e.lngLat.lat },
          screenPos: { x: point.x, y: point.y },
        }
        clickedLocationRef.current = payload
        setClickedLocation({ ...payload })
      })

      loadCampusesGeoJSON()
      loadBuildingsGeoJSON()
      loadCollegePOIGeoJSON()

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
          // Also open building info view (commented out for now)
          // setSelectedBuildingForInfo(feature)
          // setBuildingInfoInput(feature.properties?.info || '')
          // setShowBuildingInfoModal(true)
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

      // Keep location-share popup anchored during pan/zoom
      const updateSharePopupPos = () => {
        if (!clickedLocationRef.current) return
        const { lngLat } = clickedLocationRef.current
        const point = mapRef.current.project([lngLat.lng, lngLat.lat])
        const updated = { lngLat, screenPos: { x: point.x, y: point.y } }
        clickedLocationRef.current = updated
        setClickedLocation({ ...updated })
      }
      mapRef.current.on('move', updateSharePopupPos)
      mapRef.current.on('zoom', updateSharePopupPos)
      mapRef.current.on('resize', updateSharePopupPos)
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
    setShowPoiListPanel(prev => !prev);
  }

  const handleToggleLocationShare = () => {
    setLocationShareEnabled(prev => {
      const next = !prev
      locationShareEnabledRef.current = next
      // Dismiss any open popup when disabling
      if (!next) {
        setClickedLocation(null)
        clickedLocationRef.current = null
      }
      return next
    })
  }

  // Effect to filter layers and markers when hiddenPoiLabels changes
  useEffect(() => {
    if (!mapRef.current) return;
    const hiddenArray = Array.from(hiddenPoiLabels);
    let filter = null;
    
    if (hiddenArray.length > 0) {
      filter = ['!', ['in', ['get', 'label'], ['literal', hiddenArray]]];
    }


    if (mapRef.current.getLayer('college-poi-circle')) {
      mapRef.current.setFilter('college-poi-circle', filter);
      mapRef.current.setFilter('college-poi-label', filter);
    }

    // Also hide custom POI DOM markers
    poiMarkersRef.current.forEach(item => {
      const poiData = customPois.find(p => p.id === item.id);
      if (poiData && item.marker) {
        const el = item.marker.getElement();
        if (hiddenPoiLabels.has(poiData.label)) {
          el.style.display = 'none';
        } else {
          el.style.display = 'block';
        }
      }
    });
  }, [hiddenPoiLabels, customPois]);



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
    borderRadius: '8px',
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

      <SearchBar
        onSearch={handleSearch}
        onSelect={handleSearchSelect}
        userLocation={userLocation}
        onShareLocationPaste={(lngLat) => {
          if (!mapRef.current) return
          const coords = [lngLat.lng, lngLat.lat]

          // Remove existing search-marker if any
          if (mapRef.current.getLayer('search-marker')) {
            mapRef.current.removeLayer('search-marker')
            mapRef.current.removeSource('search-marker')
          }

          // Add a purple pin on the map
          mapRef.current.addSource('search-marker', {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'Point', coordinates: coords } },
          })
          mapRef.current.addLayer({
            id: 'search-marker',
            type: 'circle',
            source: 'search-marker',
            paint: {
              'circle-radius': 12,
              'circle-color': '#6366f1',
              'circle-stroke-width': 3,
              'circle-stroke-color': '#fff',
              'circle-opacity': 0.9
            },
          })

          // Fly to the location
          mapRef.current.flyTo({ center: coords, zoom: 17, pitch: 50, duration: 1500 })

          // Synthesise a GeoJSON feature so BuildingPopup + Navigate Here work
          const sharedFeature = {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: coords },
            properties: {
              name: `Shared Location`,
              description: `${lngLat.lat.toFixed(6)}, ${lngLat.lng.toFixed(6)}`,
            },
          }
          setSelectedBuilding(sharedFeature)
          setBuildingInput({ name: 'Shared Location', color: '#6366f1' })
          setIsSavedBuilding(false)
          setShowBuildingModal(true)
        }}
      />

      {/* --- CUSTOM VERTICAL TOOLBAR --- */}
      <MapToolbar 
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetBearing={handleResetBearing}
        onLocateUser={handleLocateUser}
        onToggle3D={handleToggle3D}
        onTogglePOI={handleTogglePOI}
        onToggleTapPoiMode={handleToggleTapPoiMode}
        onToggleLocationShare={handleToggleLocationShare}
        onShowInfoModal={() => setShowInfoModal(true)}
        isLocationEnabled={isLocationEnabled}
        is3DMode={is3DMode}
        showPoiListPanel={showPoiListPanel}
        tapPoiMode={tapPoiMode}
        locationShareEnabled={locationShareEnabled}
      />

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

      {/* --- POI LIST PANEL --- */}
      {showPoiListPanel && (
        <PoiListPanel
          poiList={[...poiList, ...customPois.map(p => ({ properties: p, category: 'Points of Interest' }))]}
          hiddenPoiLabels={hiddenPoiLabels}
          setHiddenPoiLabels={setHiddenPoiLabels}
          onClose={() => setShowPoiListPanel(false)}
        />
      )}

      {/* --- BUILDING POPUP --- */}
      <BuildingPopup 
        showBuildingModal={showBuildingModal}
        selectedBuilding={selectedBuilding}
        popupPos={popupPos}
        containerRef={containerRef}
        setShowBuildingModal={setShowBuildingModal}
        routingProfile={routingProfile}
        setRoutingProfile={setRoutingProfile}
        startNavigation={startNavigation}
        currentLocation={currentLocation}
        isLocationEnabled={isLocationEnabled}
        showSnackbar={showSnackbar}
        handleLocateUser={handleLocateUser}
      />

      {/* --- LOCATION SHARE POPUP --- */}
      {clickedLocation && (
        <LocationSharePopup
          lngLat={clickedLocation.lngLat}
          screenPos={clickedLocation.screenPos}
          onClose={() => {
            setClickedLocation(null)
            clickedLocationRef.current = null
          }}
        />
      )}

      {/* --- SNACKBAR --- */}
      <Snackbar open={snackbarOpen} message={snackbarMessage} variant={snackbarVariant} onClose={handleSnackbarClose} />

      {/* --- TAP-TO-PLACE POI MODAL --- */}
      <PoiModal 
        showPoiModal={showPoiModal}
        handlePoiModalCancel={handlePoiModalCancel}
        pendingPoiCoords={pendingPoiCoords}
        poiInput={poiInput}
        setPoiInput={setPoiInput}
        handlePoiModalConfirm={handlePoiModalConfirm}
      />

      {/* --- BUILDING INFO MODAL (temporarily disabled) --- */}
      {/*
      <BuildingInfoModal 
        showBuildingInfoModal={showBuildingInfoModal}
        selectedBuildingForInfo={selectedBuildingForInfo}
        setShowBuildingInfoModal={setShowBuildingInfoModal}
        buildingInfoInput={buildingInfoInput}
        setBuildingInfoInput={setBuildingInfoInput}
        savingInfo={savingInfo}
        handleSaveBuildingInfo={handleSaveBuildingInfo}
      />
      */}

      {/* --- NAVIGATION PANEL --- */}
      {navigationMode && (
        <NavigationPanel
          isNavMinimized={isNavMinimized}
          setIsNavMinimized={setIsNavMinimized}
          totalTime={totalTime}
          totalDistance={totalDistance}
          stopNavigation={stopNavigation}
          directions={directions}
          currentStep={currentStep}
        />
      )}

      {/* --- INFORMATION MODAL --- */}
      <AppInfoModal showInfoModal={showInfoModal} setShowInfoModal={setShowInfoModal} />

      {/* ADD THIS AT THE VERY END INSIDE THE PARENT DIV */}
      <Analytics />
    </div>
  )
}