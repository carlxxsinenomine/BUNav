import React from 'react';

export default function PoiListPanel({
  poiList,
  hiddenPoiLabels,
  setHiddenPoiLabels,
  onClose
}) {

  // Group 1: All gates
  const gatesLabels = poiList
    .filter(p => p.category === 'Main Gates' || (p.properties.label && p.properties.label.toLowerCase().includes('gate')))
    .map(p => p.properties.label);

  // Group 2: CS Canteen (or any canteen to be safe)
  const canteenLabels = poiList
    .filter(p => p.properties.label && p.properties.label.toLowerCase().includes('canteen'))
    .map(p => p.properties.label);

  const toggleGroup = (labels, isChecked) => {
    setHiddenPoiLabels(prev => {
      const next = new Set(prev);
      labels.forEach(label => {
        if (isChecked) {
          next.delete(label); // show
        } else {
          next.add(label); // hide
        }
      });
      return next;
    });
  };

  const areAllHidden = (labels) => labels.length > 0 && labels.every(l => hiddenPoiLabels.has(l));
  const areSomeHidden = (labels) => labels.length > 0 && labels.some(l => hiddenPoiLabels.has(l));

  const gatesAllHidden = areAllHidden(gatesLabels);
  const gatesSomeHidden = areSomeHidden(gatesLabels);

  const canteenAllHidden = areAllHidden(canteenLabels);
  const canteenSomeHidden = areSomeHidden(canteenLabels);

  return (
    <div style={{
      position: 'absolute',
      right: '80px',
      top: 'calc(50% + 85px)',
      transform: 'translateY(-50%)',
      width: '240px',
      backgroundColor: 'white',
      borderRadius: '8px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 1000,
      overflow: 'hidden'
    }}>
      <div style={{
        padding: '16px',
        borderBottom: '1px solid #f3f4f6',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#f9fafb'
      }}>
        <h3 style={{ margin: 0, fontSize: '16px', color: '#111827', fontWeight: '700' }}>Points of Interest</h3>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>

      <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* GATES TOGGLE */}
        <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
          <input 
            type="checkbox" 
            checked={!gatesAllHidden}
            ref={input => {
              if (input) input.indeterminate = gatesSomeHidden && !gatesAllHidden;
            }}
            onChange={(e) => toggleGroup(gatesLabels, e.target.checked)}
            style={{ marginRight: '12px', width: '18px', height: '18px', cursor: 'pointer', accentColor: '#10b981' }}
          />
          <span style={{ fontSize: '15px', color: '#374151', fontWeight: '600' }}>Gates</span>
        </label>

        {/* CS CANTEEN TOGGLE */}
        <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
          <input 
            type="checkbox" 
            checked={!canteenAllHidden}
            ref={input => {
              if (input) input.indeterminate = canteenSomeHidden && !canteenAllHidden;
            }}
            onChange={(e) => toggleGroup(canteenLabels, e.target.checked)}
            style={{ marginRight: '12px', width: '18px', height: '18px', cursor: 'pointer', accentColor: '#10b981' }}
          />
          <span style={{ fontSize: '15px', color: '#374151', fontWeight: '600' }}>CS Canteen</span>
        </label>

      </div>
    </div>
  );
}
