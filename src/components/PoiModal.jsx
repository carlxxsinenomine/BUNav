import React from 'react';

export default function PoiModal({
  showPoiModal,
  handlePoiModalCancel,
  pendingPoiCoords,
  poiInput,
  setPoiInput,
  handlePoiModalConfirm
}) {
  if (!showPoiModal) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', zIndex: 3000, backdropFilter: 'blur(6px)'
    }} onClick={handlePoiModalCancel}>
      <div style={{
        backgroundColor: 'white', borderRadius: '8px', padding: '28px',
        width: '340px', maxWidth: '92vw', boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
        position: 'relative'
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '17px', fontWeight: 800, color: '#111827' }}>Place Point of Interest</div>
            <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
              {pendingPoiCoords ? `${pendingPoiCoords[1].toFixed(5)}, ${pendingPoiCoords[0].toFixed(5)}` : ''}
            </div>
          </div>
        </div>

        {/* Label Input */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
            Label / Name
          </label>
          <input
            id="poi-label-input"
            type="text"
            autoFocus
            placeholder="e.g. Canteen, Parking, Restroom..."
            value={poiInput.label}
            onChange={e => setPoiInput(p => ({ ...p, label: e.target.value }))}
            onKeyDown={e => e.key === 'Enter' && handlePoiModalConfirm()}
            style={{
              width: '100%', padding: '10px 12px', border: '1.5px solid #d1d5db',
              borderRadius: '8px', fontSize: '14px', outline: 'none',
              boxSizing: 'border-box', transition: 'border-color 0.2s'
            }}
            onFocus={e => e.target.style.borderColor = '#f59e0b'}
            onBlur={e => e.target.style.borderColor = '#d1d5db'}
          />
        </div>

        {/* Color Picker */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>
            Marker Color
          </label>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            {['#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899', '#f97316', '#06b6d4'].map(c => (
              <button
                key={c}
                onClick={() => setPoiInput(p => ({ ...p, color: c }))}
                style={{
                  width: '28px', height: '28px', borderRadius: '50%', backgroundColor: c,
                  border: poiInput.color === c ? '3px solid #111827' : '3px solid transparent',
                  cursor: 'pointer', transition: 'transform 0.15s',
                  transform: poiInput.color === c ? 'scale(1.25)' : 'scale(1)'
                }}
              />
            ))}
            <input
              type="color"
              value={poiInput.color}
              onChange={e => setPoiInput(p => ({ ...p, color: e.target.value }))}
              style={{ width: '28px', height: '28px', borderRadius: '50%', border: '2px solid #e5e7eb', cursor: 'pointer', padding: 0 }}
              title="Custom color"
            />
          </div>
        </div>

        {/* Preview */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '10px 14px', backgroundColor: '#f9fafb', borderRadius: '8px', marginBottom: '20px' }}>
          {/* Mini marker preview */}
          <div style={{ position: 'relative', width: '24px', height: '34px', flexShrink: 0 }}>
            <div style={{ position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)', marginBottom: '2px', background: 'white', color: poiInput.color, fontSize: '9px', fontWeight: 700, padding: '1px 5px', borderRadius: '8px', whiteSpace: 'nowrap', border: `1px solid ${poiInput.color}`, pointerEvents: 'none' }}>
              {poiInput.label || 'Label'}
            </div>
            <div style={{ position: 'absolute', bottom: 0, left: 0, width: '24px', height: '24px', borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)', backgroundColor: poiInput.color, border: '2px solid white', boxShadow: '0 2px 6px rgba(0,0,0,0.2)' }} />
          </div>
          <div style={{ fontSize: '13px', color: '#374151', fontWeight: 600 }}>{poiInput.label || <span style={{ color: '#9ca3af', fontWeight: 400 }}>Enter a label above…</span>}</div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={handlePoiModalCancel}
            style={{ flex: 1, padding: '11px', borderRadius: '8px', border: '1.5px solid #e5e7eb', background: 'white', color: '#374151', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}
          >
            Cancel
          </button>
          <button
            onClick={handlePoiModalConfirm}
            style={{ flex: 2, padding: '11px', borderRadius: '8px', border: 'none', background: poiInput.color, color: 'white', fontWeight: 700, cursor: 'pointer', fontSize: '14px', boxShadow: `0 4px 12px ${poiInput.color}66` }}
          >
            Place on Map
          </button>
        </div>
      </div>
    </div>
  );
}
