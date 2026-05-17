import React from 'react';

export default function NavigationPanel({
  isNavMinimized,
  setIsNavMinimized,
  totalTime,
  totalDistance,
  stopNavigation,
  directions,
  currentStep
}) {
  return (
    <>
      {/* MINIMIZED VIEW: Small pill button to restore panel */}
      {isNavMinimized ? (
        <div 
          onClick={() => setIsNavMinimized(false)}
          style={{ 
            position: 'absolute', bottom: '30px', left: '50%', transform: 'translateX(-50%)', zIndex: 20,
            backgroundColor: 'white', padding: '10px 20px', borderRadius: '8px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', color: '#1f2937',
            border: '1px solid rgba(0,0,0,0.05)'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: '1' }}>
            <span style={{ fontSize: '10px', color: '#6b7280', marginBottom: '2px' }}>REMAINING</span>
            <span style={{ color: '#2563eb' }}>{totalTime} min</span> 
          </div>
          <div style={{ height: '24px', width: '1px', backgroundColor: '#e5e7eb' }}></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#4b5563', fontSize: '14px' }}>
            <span>Show Navigation</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>
          </div>
        </div>
      ) : (
        /* EXPANDED VIEW: Full Panel */
        <div style={{ position: 'absolute', bottom: '30px', left: '20px', right: '20px', maxWidth: '380px', zIndex: 20 }}>
          <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(12px)', borderRadius: '8px', boxShadow: '0 13px 30px -5px rgba(0, 0, 0, 0.15)', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.5)' }}>
            
            {/* Header with Minimize and Close buttons */}
            <div style={{ padding: '20px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
              <div>
                <div style={{ fontSize: '13px', color: '#6b7280', fontWeight: '600', letterSpacing: '0.05em', marginBottom: '4px' }}>REMAINING</div>
                <div style={{ fontSize: '18px', fontWeight: '700', color: '#111827' }}>{totalTime} min <span style={{ color: '#9ca3af', fontWeight: '400' }}>•</span> {totalDistance} km</div>
              </div>
              
              {/* BUTTONS CONTAINER */}
              <div style={{ position: 'absolute', top: '20px', right: '20px', display: 'flex', gap: '8px' }}>
                {/* Minimize Button */}
                <button 
                  onClick={() => setIsNavMinimized(true)}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#9ca3af', padding: '4px' }}
                  title="Minimize"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </button>
                {/* Stop Button */}
                <button 
                  onClick={stopNavigation}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#676565', padding: '4px' }}
                  title="Exit Navigation"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              </div>
            </div>

            {/* Directions Content */}
            {directions.length > 0 && (
              <div style={{ padding: '20px' }}>
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '12px', fontWeight: '600', color: '#2563eb', textTransform: 'uppercase', marginBottom: '8px' }}>Current Instruction</div>
                  <div style={{ fontSize: '22px', fontWeight: '700', color: '#1f2937', lineHeight: '1.3' }}>{directions[currentStep].instruction}</div>
                  {directions[currentStep].name && (<div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px', fontWeight: '500' }}>on {directions[currentStep].name}</div>)}
                </div>
                <div style={{ height: '4px', backgroundColor: '#e5e7eb', borderRadius: '8px', marginBottom: '16px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', backgroundColor: '#2563eb', width: `${((currentStep + 1) / directions.length) * 100}%`, transition: 'width 0.5s ease-out' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>
                  <span>Step {currentStep + 1} of {directions.length}</span>
                  <span>{Math.round(directions[currentStep].distance)}m to next</span>
                </div>
              </div>
            )}
            
            {/* Next Step Preview */}
            {directions[currentStep + 1] && (
              <div style={{ backgroundColor: '#f9fafb', padding: '16px 20px', borderTop: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#e5e7eb', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '700' }}>{currentStep + 2}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '11px', color: '#9ca3af', fontWeight: '600', textTransform: 'uppercase' }}>Next</div>
                  <div style={{ fontSize: '13px', color: '#4b5563', fontWeight: '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{directions[currentStep + 1].instruction}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
