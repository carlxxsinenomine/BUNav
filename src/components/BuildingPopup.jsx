import React from 'react';
import { getBuildingCenterCoordinates } from '../utils/geoUtils';

export default function BuildingPopup({
  showBuildingModal,
  selectedBuilding,
  popupPos,
  containerRef,
  setShowBuildingModal,
  routingProfile,
  setRoutingProfile,
  startNavigation,
  currentLocation,
  isLocationEnabled,
  showSnackbar,
  handleLocateUser
}) {
  if (!showBuildingModal || !selectedBuilding || !popupPos) return null;

  const cardWidth = 260;
  const cardHeight = 170;
  /* eslint-disable react-hooks/refs -- container size is read here to clamp the popup */
  const container = containerRef.current;
  const cw = container ? container.clientWidth : window.innerWidth;
  const ch = container ? container.clientHeight : window.innerHeight;
  let left = popupPos.x - cardWidth / 2;
  let top = popupPos.y - cardHeight - 12;
  left = Math.max(8, Math.min(left, cw - cardWidth - 8));
  top = Math.max(8, Math.min(top, ch - cardHeight - 8));
  /* eslint-enable react-hooks/refs */

  const arrowWidth = 20;
  const arrowHalf = arrowWidth / 2;
  let arrowLeft = popupPos.x - left - arrowHalf;
  const minLeft = 12;
  const maxLeft = cardWidth - 12 - arrowWidth;
  arrowLeft = Math.max(minLeft, Math.min(arrowLeft, maxLeft));

  return (
    <div style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, zIndex: 1001, width: `${cardWidth}px` }}>
      <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 10px 30px rgba(0,0,0,0.12)', padding: '12px', border: '1px solid rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'baseline' }}>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>{selectedBuilding.properties?.name || selectedBuilding.properties?.label || 'Selected Point'}</div>
              {selectedBuilding.properties?.type && <div style={{ color: '#1d4ed8', fontWeight: 700, fontSize: '13px' }}>{selectedBuilding.properties.type}</div>}
            </div>
            {selectedBuilding.properties?.description && <div style={{ fontSize: '13px', color: '#4b5563', marginTop: '6px' }}>{selectedBuilding.properties.description}</div>}
            {/* Show building info if present */}
            {selectedBuilding.properties?.info && (
              <div style={{ fontSize: '13px', color: '#374151', marginTop: '6px', padding: '6px 8px', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0', lineHeight: '1.5' }}>
                <ul style={{ margin: 0, paddingLeft: '20px', listStyleType: 'disc' }}>
                  {selectedBuilding.properties.info.split('\n').filter(line => line.trim() !== '').map((line, idx) => (
                    <li key={idx} style={{ marginBottom: '4px' }}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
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
          }} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '2px solid #3b82f6', background: 'white', color: '#0f172a', fontWeight: 800, cursor: 'pointer', fontSize: '14px' }}>
            Navigate Here
          </button>
        </div>
      </div>
      {/* arrow caret - position it so the tip points to the building center */}
      <div style={{ position: 'absolute', left: `${arrowLeft}px`, top: `${cardHeight - 2}px`, width: 0, height: 0, borderLeft: '10px solid transparent', borderRight: '10px solid transparent', borderTop: '10px solid white' }} />
    </div>
  );
}
