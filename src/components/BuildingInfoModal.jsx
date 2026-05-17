import React from 'react';

export default function BuildingInfoModal({
  showBuildingInfoModal,
  selectedBuildingForInfo,
  setShowBuildingInfoModal,
  buildingInfoInput,
  setBuildingInfoInput,
  savingInfo,
  handleSaveBuildingInfo
}) {
  if (!showBuildingInfoModal || !selectedBuildingForInfo) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', zIndex: 3000, backdropFilter: 'blur(6px)'
    }} onClick={() => setShowBuildingInfoModal(false)}>
      <div style={{
        backgroundColor: 'white', borderRadius: '8px', padding: '28px',
        width: '400px', maxWidth: '92vw', boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '6px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '17px', fontWeight: 800, color: '#111827' }}>
              {selectedBuildingForInfo.properties?.name || 'Building'}
            </div>
            <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>Building Information</div>
          </div>
          <button
            onClick={() => setShowBuildingInfoModal(false)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: '4px' }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        {/* Color accent bar */}
        <div style={{ height: '3px', borderRadius: '8px', backgroundColor: selectedBuildingForInfo.properties?.color || '#3b82f6', marginBottom: '20px', opacity: 0.7 }} />

        {/* Info existing display */}
        {selectedBuildingForInfo.properties?.info && (
          <div style={{ padding: '10px 14px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', marginBottom: '14px', fontSize: '13px', color: '#374151', lineHeight: '1.6' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#16a34a', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Current Info</div>
            <ul style={{ margin: 0, paddingLeft: '20px', listStyleType: 'disc' }}>
              {selectedBuildingForInfo.properties.info.split('\n').filter(line => line.trim() !== '').map((line, idx) => (
                <li key={idx} style={{ marginBottom: '4px' }}>{line}</li>
              ))}
            </ul>
          </div>
        )}

        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
          {selectedBuildingForInfo.properties?.info ? 'Update Information' : 'Add Information'}
        </label>
        <textarea
          id="building-info-textarea"
          placeholder="Describe this building... (e.g. Floors, departments, office hours, notable features)"
          value={buildingInfoInput}
          onChange={e => setBuildingInfoInput(e.target.value)}
          rows={4}
          style={{
            width: '100%', padding: '10px 12px', border: '1.5px solid #d1d5db',
            borderRadius: '8px', fontSize: '13px', resize: 'vertical',
            lineHeight: '1.6', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit'
          }}
          onFocus={e => e.target.style.borderColor = '#3b82f6'}
          onBlur={e => e.target.style.borderColor = '#d1d5db'}
        />
        <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px', textAlign: 'right' }}>{buildingInfoInput.length} chars</div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
          <button
            onClick={() => setShowBuildingInfoModal(false)}
            style={{ flex: 1, padding: '11px', borderRadius: '8px', border: '1.5px solid #e5e7eb', background: 'white', color: '#374151', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}
          >
            Cancel
          </button>
          <button
            onClick={handleSaveBuildingInfo}
            disabled={savingInfo}
            style={{ flex: 2, padding: '11px', borderRadius: '8px', border: 'none', background: savingInfo ? '#93c5fd' : '#3b82f6', color: 'white', fontWeight: 700, cursor: savingInfo ? 'not-allowed' : 'pointer', fontSize: '14px' }}
          >
            {savingInfo ? 'Saving...' : 'Save Information'}
          </button>
        </div>
      </div>
    </div>
  );
}
