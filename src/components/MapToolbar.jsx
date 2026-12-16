import React, { useState } from 'react';

const btn = {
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
  transition: 'background-color 0.2s, transform 0.1s, box-shadow 0.2s',
  flexShrink: 0,
};

/* Kept for caller compatibility; the POI-mode toggle is currently not rendered. */
/* eslint-disable no-unused-vars */
export default function MapToolbar({
  onZoomIn,
  onZoomOut,
  onResetBearing,
  onLocateUser,
  onToggle3D,
  onTogglePOI,
  onToggleTapPoiMode,
  onToggleLocationShare,
  onShowInfoModal,
  isLocationEnabled,
  is3DMode,
  showPoiListPanel,
  tapPoiMode,
  locationShareEnabled,
}) {
  /* eslint-enable no-unused-vars */
  const [expanded, setExpanded] = useState(true);

  return (
    <div
      style={{
        position: 'absolute',
        right: '20px',
        top: '50%',
        transform: 'translateY(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '10px',
        zIndex: 10,
      }}
    >
      <style>{`
        @keyframes locSharePulse {
          0%   { box-shadow: 0 0 0 0   rgba(99,102,241,0.6); }
          70%  { box-shadow: 0 0 0 7px rgba(99,102,241,0);   }
          100% { box-shadow: 0 0 0 0   rgba(99,102,241,0);   }
        }
        .toolbar-collapsible {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          overflow: hidden;
          max-height: 400px;
          opacity: 1;
          transition: max-height 0.35s cubic-bezier(0.4,0,0.2,1),
                      opacity    0.25s ease;
        }
        .toolbar-collapsible.collapsed {
          max-height: 0;
          opacity: 0;
          pointer-events: none;
        }
        .toolbar-btn:hover {
          background-color: #f3f4f6 !important;
          transform: scale(1.07);
          box-shadow: 0 6px 16px rgba(0,0,0,0.13) !important;
        }
        .toolbar-chevron {
          transition: transform 0.3s cubic-bezier(0.4,0,0.2,1);
        }
        .toolbar-chevron.open {
          transform: rotate(180deg);
        }
      `}</style>

      {/* ── Always visible: Zoom In ── */}
      <button
        className="toolbar-btn"
        onClick={onZoomIn}
        style={btn}
        title="Zoom In"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {/* ── Always visible: Zoom Out ── */}
      <button
        className="toolbar-btn"
        onClick={onZoomOut}
        style={btn}
        title="Zoom Out"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {/* ── Toggle / Chevron button ── */}
      <button
        className="toolbar-btn"
        onClick={() => setExpanded(v => !v)}
        title={expanded ? 'Collapse toolbar' : 'Expand toolbar'}
        style={{
          ...btn,
          backgroundColor: expanded ? '#f0fdf4' : 'white',
          border: expanded ? '1.5px solid #d1fae5' : 'none',
          color: expanded ? '#059669' : '#6b7280',
        }}
      >
        <svg
          className={`toolbar-chevron${expanded ? ' open' : ''}`}
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="18 15 12 9 6 15" />
        </svg>
      </button>

      {/* ── Collapsible section ── */}
      <div className={`toolbar-collapsible${expanded ? '' : ' collapsed'}`}>

        {/* Reset North */}
        <button className="toolbar-btn" onClick={onResetBearing} style={btn} title="Reset North">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M23 4v6h-6" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
        </button>

        {/* Locate Me */}
        <button
          className="toolbar-btn"
          onClick={onLocateUser}
          style={{ ...btn, color: isLocationEnabled ? '#2563eb' : '#374151' }}
          title="Locate Me"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="22" y1="12" x2="18" y2="12" />
            <line x1="6"  y1="12" x2="2"  y2="12" />
            <line x1="12" y1="6"  x2="12" y2="2"  />
            <line x1="12" y1="22" x2="12" y2="18" />
          </svg>
        </button>

        {/* Toggle 3D */}
        <button
          className="toolbar-btn"
          onClick={onToggle3D}
          style={{ ...btn, color: is3DMode ? '#10b981' : '#6b7280', fontSize: '14px' }}
          title="Toggle 3D"
        >
          3D
        </button>

        {/* Toggle POI */}
        <button
          className="toolbar-btn"
          onClick={onTogglePOI}
          style={{ ...btn, color: showPoiListPanel ? '#10b981' : '#6b7280', fontSize: '14px' }}
          title="Toggle POI List"
        >
          POI
        </button>

        {/* Location Share toggle */}
        <button
          className="toolbar-btn"
          onClick={onToggleLocationShare}
          title={locationShareEnabled ? 'Disable Location Sharing' : 'Enable Location Sharing'}
          style={{
            ...btn,
            color: locationShareEnabled ? '#6366f1' : '#9ca3af',
            backgroundColor: locationShareEnabled ? '#eef2ff' : 'white',
            border: locationShareEnabled ? '2px solid #6366f1' : 'none',
            position: 'relative',
          }}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {locationShareEnabled && (
            <span style={{
              position: 'absolute',
              top: 6, right: 6,
              width: 7, height: 7,
              borderRadius: '50%',
              backgroundColor: '#6366f1',
              animation: 'locSharePulse 1.8s infinite',
            }} />
          )}
        </button>

        {/* Info */}
        <button className="toolbar-btn" onClick={onShowInfoModal} style={btn} title="Information">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8"  x2="12.01" y2="8" />
          </svg>
        </button>

      </div>
    </div>
  );
}
