import React, { useState } from 'react';
import { encodeLocationShare } from '../domain/useCases/shareLocation';

/**
 * LocationSharePopup
 * A floating pill/card shown at the clicked map position.
 * Lets users copy a shareable "@loc:lat,lng" string to their clipboard.
 *
 * Props:
 *  - lngLat   : { lng, lat }
 *  - screenPos: { x, y } — pixel position on the map canvas
 *  - onClose  : () => void
 */
export default function LocationSharePopup({ lngLat, screenPos, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!lngLat || !screenPos) return null;

  const shareString = encodeLocationShare(lngLat);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const ta = document.createElement('textarea');
      ta.value = shareString;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Clamp popup so it doesn't overflow the viewport
  const POPUP_W = 260;
  const POPUP_H = 90; // approximate
  const OFFSET_Y = 16; // gap above the pin

  const left = Math.min(
    Math.max(screenPos.x - POPUP_W / 2, 12),
    window.innerWidth - POPUP_W - 12
  );
  const top = Math.max(screenPos.y - POPUP_H - OFFSET_Y, 12);

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width: POPUP_W,
        zIndex: 1100,
        pointerEvents: 'auto',
        animation: 'locShareFadeIn 0.18s ease',
      }}
    >
      <style>{`
        @keyframes locShareFadeIn {
          from { opacity: 0; transform: translateY(6px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0)   scale(1); }
        }
      `}</style>

      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          boxShadow: '0 8px 28px rgba(0,0,0,0.18)',
          padding: '12px 14px 10px',
          position: 'relative',
          border: '1px solid rgba(0,0,0,0.06)',
        }}
      >
        {/* Close */}
        <button
          onClick={onClose}
          title="Dismiss"
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: '#9ca3af',
            fontSize: 14,
            lineHeight: 1,
            padding: '2px 4px',
            borderRadius: 4,
          }}
        >
          ✕
        </button>

        {/* Pin icon + label */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Share Location
          </span>
        </div>

        {/* Coords display */}
        <div
          style={{
            fontFamily: 'monospace',
            fontSize: 12,
            color: '#374151',
            background: '#f9fafb',
            borderRadius: 6,
            padding: '5px 8px',
            marginBottom: 8,
            border: '1px solid #e5e7eb',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={shareString}
        >
          {shareString}
        </div>

        {/* Copy Button */}
        <button
          onClick={handleCopy}
          style={{
            width: '100%',
            padding: '7px 0',
            borderRadius: 7,
            border: 'none',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            transition: 'background 0.2s, transform 0.1s',
            background: copied
              ? 'linear-gradient(135deg, #10b981, #059669)'
              : 'linear-gradient(135deg, #6366f1, #4f46e5)',
            color: '#fff',
            boxShadow: copied
              ? '0 2px 8px rgba(16,185,129,0.35)'
              : '0 2px 8px rgba(99,102,241,0.35)',
          }}
        >
          {copied ? (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              Copy Location
            </>
          )}
        </button>
      </div>

      {/* Caret / pointer triangle */}
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: '8px solid transparent',
          borderRight: '8px solid transparent',
          borderTop: '8px solid #fff',
          margin: '0 auto',
          filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.06))',
        }}
      />
    </div>
  );
}
