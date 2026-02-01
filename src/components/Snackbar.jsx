import React from 'react'

export default function Snackbar({ open, message = '', variant = 'info', onClose }) {
  if (!open) return null

  const backgroundColor = variant === 'success' ? '#059669' : variant === 'error' ? '#dc2626' : variant === 'fatal' ? '#7f1d1d' : '#0ea5e9'

  const containerStyle = {
    position: 'fixed',
    left: '50%',
    bottom: '30px',
    transform: 'translateX(-50%)',
    zIndex: 2000,
    width: 'min(92%, 520px)',
    display: 'flex',
    justifyContent: 'center',
    pointerEvents: 'none',
  }

  const boxStyle = {
    pointerEvents: 'auto',
    backgroundColor,
    color: 'white',
    borderRadius: '10px',
    padding: '12px 16px',
    boxShadow: '0 8px 20px rgba(0,0,0,0.12)',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    animation: 'snackbar-in 220ms ease-out',
  }

  const closeStyle = {
    background: 'transparent',
    border: 'none',
    color: 'rgba(255,255,255,0.9)',
    fontSize: '18px',
    cursor: 'pointer',
    padding: 0,
    lineHeight: 1,
  }

  return (
    <>
      <style>{`@keyframes snackbar-in { from { transform: translateY(10px) scale(0.98); opacity: 0 } to { transform: translateY(0) scale(1); opacity: 1 } }`}</style>
      <div style={containerStyle} aria-live="polite">
        <div style={boxStyle} role="status">
          <div style={{ flex: 1, fontSize: '14px' }}>{message}</div>
          <button aria-label="Close" onClick={onClose} style={closeStyle}>×</button>
        </div>
      </div>
    </>
  )
}
