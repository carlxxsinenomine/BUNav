import React from 'react';

export default function AppInfoModal({ showInfoModal, setShowInfoModal }) {
  if (!showInfoModal) return null;

  return (
    <div style={{
      position: 'fixed', top: '0', left: '0', right: '0', bottom: '0',
      backgroundColor: 'rgba(0, 0, 0, 0.6)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', zIndex: 2000, backdropFilter: 'blur(8px)'
    }} onClick={() => setShowInfoModal(false)}>
      <div style={{
        backgroundColor: 'white', padding: '32px', borderRadius: '8px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', width: '450px',
        maxWidth: '90vw', position: 'relative'
      }} onClick={(e) => e.stopPropagation()}>

        <button
          onClick={() => setShowInfoModal(false)}
          style={{ position: 'absolute', top: '20px', right: '20px', border: 'none', background: 'none', cursor: 'pointer', color: '#9ca3af' }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>

        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ backgroundColor: '#eff6ff', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
          </div>
          <h2 style={{ margin: '0', color: '#111827', fontSize: '24px', fontWeight: '800' }}>About BU-Nav</h2>
          <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '4px' }}>Version 1.0.0</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <section>
            <h3 style={{ fontSize: '12px', fontWeight: '700', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Project Information</h3>
            <p style={{ fontSize: '13px', color: '#4b5563', lineHeight: '1.5', margin: '0' }}>
              BU-Nav is an interactive campus navigation system designed to help students and visitors find buildings, gates, and points of interest across the university campuses.
              Inspired by Kuya <a href='https://www.facebook.com/Laryll1414'>Laryll Paraiso</a>'s NEUST Navigation app.
            </p>
          </section>
          <section>
            <h3 style={{ fontSize: '12px', fontWeight: '700', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>How to use</h3>
            <p style={{ fontSize: '13px', color: '#4b5563', lineHeight: '1.5', margin: '0' }}>
              - Make sure location is enabled.
              <br />
              - Simply select any building on the map or search using the search bar above.
              <br />
              - Now you can use the Navigation feature of the app. Enjoy!
            </p>
          </section>
          {/* <section>
            <h3 style={{ fontSize: '12px', fontWeight: '700', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Developer</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', backgroundColor: '#f3f4f6', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: '#374151' }}>CJ</div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827' }}>Carl Johannes Munoz</div>
                <div style={{ fontSize: '13px', color: '#6b7280' }}>Developer</div>
              </div>
            </div>
          </section> */}

          {/* <div style={{ backgroundColor: '#f9fafb', padding: '16px', borderRadius: '8px', border: '1px solid #f3f4f6' }}>
            <p style={{ fontSize: '12px', color: '#9ca3af', margin: '0', textAlign: 'center' }}>
              Powered by Mapbox GL JS & BU-Nav Server API. <br /> © 2026 University Navigation Project.
            </p>
          </div> */}
        </div>
      </div>
    </div>
  );
}
