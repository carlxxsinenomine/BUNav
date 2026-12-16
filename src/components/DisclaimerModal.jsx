import React, { useState, useEffect } from 'react';

export default function DisclaimerModal() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hasSeenDisclaimer = localStorage.getItem('hasSeenDisclaimer');
    if (!hasSeenDisclaimer) {
      // One-time localStorage gate; intentionally shown on first mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShow(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem('hasSeenDisclaimer', 'true');
    setShow(false);
  };

  if (!show) return null;

  return (
    <div style={{
      position: 'fixed', top: '0', left: '0', right: '0', bottom: '0',
      backgroundColor: 'rgba(0, 0, 0, 0.6)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', zIndex: 3000, backdropFilter: 'blur(8px)'
    }}>
      <div style={{
        backgroundColor: 'white', padding: '32px', borderRadius: '8px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', width: '400px',
        maxWidth: '90vw', position: 'relative', textAlign: 'center'
      }}>
        <div style={{ width: '70px', height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <img src="/BUNav_logo.svg" alt="BUNav Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>
        <h2 style={{ margin: '0 0 12px', color: '#111827', fontSize: '20px', fontWeight: '800' }}>Disclaimer</h2>
        <p style={{ color: '#4b5563', fontSize: '14px', lineHeight: '1.5', margin: '0 0 24px' }}>
          Welcome to BU-Nav! Please be aware that the map data, including the default building labels provided by Mapbox, may be outdated or inaccurate. But rest assured that the colorized buildings are labelled correctly Please navigate safely.
        </p>
        <button
          onClick={handleDismiss}
          style={{
            width: '100%', padding: '12px', backgroundColor: '#3b82f6', color: 'white',
            border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '15px',
            cursor: 'pointer', transition: 'background-color 0.2s'
          }}
          onMouseOver={(e) => e.target.style.backgroundColor = '#2563eb'}
          onMouseOut={(e) => e.target.style.backgroundColor = '#3b82f6'}
        >
          I Understand
        </button>
      </div>
    </div>
  );
}
