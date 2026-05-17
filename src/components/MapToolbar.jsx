import React from 'react';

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

export default function MapToolbar({
  onZoomIn,
  onZoomOut,
  onResetBearing,
  onLocateUser,
  onToggle3D,
  onTogglePOI,
  onToggleTapPoiMode,
  onShowInfoModal,
  isLocationEnabled,
  is3DMode,
  showPoiListPanel,
  tapPoiMode
}) {
  return (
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
      <button onClick={onZoomIn} style={toolButtonStyle} title="Zoom In">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
      </button>
      <button onClick={onZoomOut} style={toolButtonStyle} title="Zoom Out">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
      </button>
      <button onClick={onResetBearing} style={toolButtonStyle} title="Reset North">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
      </button>
      <button onClick={onLocateUser} style={{ ...toolButtonStyle, color: isLocationEnabled ? '#2563eb' : '#374151' }} title="Locate Me">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="22" y1="12" x2="18" y2="12"></line><line x1="6" y1="12" x2="2" y2="12"></line><line x1="12" y1="6" x2="12" y2="2"></line><line x1="12" y1="22" x2="12" y2="18"></line></svg>
      </button>
      <button onClick={onToggle3D} style={{ ...toolButtonStyle, color: is3DMode ? '#10b981' : '#6b7280', fontSize: '14px' }} title="Toggle 3D">
        3D
      </button>
      <button onClick={onTogglePOI} style={{ ...toolButtonStyle, color: showPoiListPanel ? '#10b981' : '#6b7280', fontSize: '14px' }} title="Toggle POI List">
        POI
      </button>
      {/*
      <button onClick={onToggleTapPoiMode} style={{ ...toolButtonStyle, color: tapPoiMode ? '#f59e0b' : '#374151', backgroundColor: tapPoiMode ? '#fffbeb' : 'white', border: tapPoiMode ? '2px solid #f59e0b' : 'none' }} title="Tap to Place POI">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
          <circle cx="12" cy="10" r="3"></circle>
        </svg>
      </button>
      */}
      <button onClick={onShowInfoModal} style={toolButtonStyle} title="Information">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
      </button>
    </div>
  );
}
