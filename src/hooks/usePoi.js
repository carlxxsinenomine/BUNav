import { useState, useRef } from 'react';
import mapboxgl from 'mapbox-gl';

export function usePoi(API_URL, mapRef, showSnackbar, setSelectedBuilding, setIsSavedBuilding, setShowBuildingModal) {
  const [tapPoiMode, setTapPoiMode] = useState(false);
  const tapPoiModeRef = useRef(false);
  const [showPoiModal, setShowPoiModal] = useState(false);
  const [pendingPoiCoords, setPendingPoiCoords] = useState(null);
  const [poiInput, setPoiInput] = useState({ label: '', color: '#f59e0b' });
  const [customPois, setCustomPois] = useState([]);
  const poiMarkersRef = useRef([]);

  const handleToggleTapPoiMode = () => {
    const next = !tapPoiMode;
    setTapPoiMode(next);
    tapPoiModeRef.current = next;
    if (mapRef.current) {
      mapRef.current.getCanvas().style.cursor = next ? 'crosshair' : '';
    }
    if (next) {
      showSnackbar('Tap anywhere on the map to place a point of interest.', 'info', 3000);
    }
  };

  const handlePoiModalConfirm = async () => {
    if (!pendingPoiCoords || !poiInput.label.trim()) {
      showSnackbar('Please enter a label.', 'error');
      return;
    }

    const id = `custom_poi_${Date.now()}`;
    const newPoi = {
      id,
      label: poiInput.label.trim(),
      color: poiInput.color,
      lng: pendingPoiCoords[0],
      lat: pendingPoiCoords[1],
    };

    const geojsonFeature = {
      id,
      type: "Feature",
      properties: {
        label: newPoi.label,
        color: newPoi.color
      },
      geometry: {
        type: "Point",
        coordinates: [newPoi.lng, newPoi.lat]
      }
    };

    try {
      const res = await fetch(`${API_URL}/college-poi`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feature: geojsonFeature })
      });
      if (!res.ok) throw new Error('Failed to save POI to database');
    } catch (err) {
      console.error('Error saving POI:', err);
      showSnackbar('Warning: Failed to save POI to database. It will only be visible locally.', 'error');
    }

    // --- Build marker DOM ---
    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      position: relative;
      width: 36px;
      height: 50px;
      cursor: pointer;
    `;
    wrapper.title = poiInput.label;

    const labelEl = document.createElement('div');
    labelEl.innerText = poiInput.label.trim();
    labelEl.style.cssText = `
      position: absolute;
      bottom: 100%;
      left: 50%;
      transform: translateX(-50%);
      margin-bottom: 4px;
      background: white;
      color: ${poiInput.color};
      font-size: 11px;
      font-weight: 700;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      padding: 3px 8px;
      border-radius: 6px;
      white-space: nowrap;
      box-shadow: 0 2px 8px rgba(0,0,0,0.18);
      border: 1.5px solid ${poiInput.color};
      pointer-events: none;
    `;

    const pinEl = document.createElement('div');
    pinEl.style.cssText = `
      position: absolute;
      bottom: 0;
      left: 0;
      width: 36px;
      height: 36px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      background-color: ${poiInput.color};
      border: 3px solid white;
      box-shadow: 0 4px 12px rgba(0,0,0,0.25);
    `;

    wrapper.appendChild(labelEl);
    wrapper.appendChild(pinEl);

    const marker = new mapboxgl.Marker({ element: wrapper, anchor: 'bottom' })
      .setLngLat(pendingPoiCoords)
      .addTo(mapRef.current);

    wrapper.addEventListener('click', () => {
      setSelectedBuilding({
        properties: { name: newPoi.label, label: newPoi.label },
        geometry: { type: 'Point', coordinates: [newPoi.lng, newPoi.lat] }
      });
      setIsSavedBuilding(true);
      setShowBuildingModal(true);
    });

    poiMarkersRef.current.push({ id, marker });
    setCustomPois(prev => [...prev, newPoi]);

    setShowPoiModal(false);
    setPendingPoiCoords(null);
    setPoiInput({ label: '', color: '#f59e0b' });

    setTapPoiMode(false);
    tapPoiModeRef.current = false;
    if (mapRef.current) mapRef.current.getCanvas().style.cursor = '';

    showSnackbar(`"${newPoi.label}" placed on the map!`, 'success');
  };

  const handlePoiModalCancel = () => {
    setShowPoiModal(false);
    setPendingPoiCoords(null);
  };

  return {
    tapPoiMode, setTapPoiMode, tapPoiModeRef,
    showPoiModal, setShowPoiModal,
    pendingPoiCoords, setPendingPoiCoords,
    poiInput, setPoiInput,
    customPois, setCustomPois,
    poiMarkersRef,
    handleToggleTapPoiMode,
    handlePoiModalConfirm,
    handlePoiModalCancel
  };
}
