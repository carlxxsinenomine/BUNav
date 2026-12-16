import React, { useState, useEffect, useRef } from 'react'
import { useServices } from '../app/useServices'
import { parseLocationShare } from '../domain/useCases/shareLocation'
import {
  assignBuildingsToCampuses,
  detectCampus,
  searchLocations,
} from '../domain/useCases/searchLocations'

// onSearch is intentionally ignored: suggestions are rendered locally.
export default function SearchBar({ onSelect, userLocation, onShareLocationPaste }) {
  const { placeRepository } = useServices()
  const [input, setInput] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [loading, setLoading] = useState(true)

  const [allData, setAllData] = useState({
    gates: [],
    campuses: [],
    buildings: [],
  })

  const [_currentCampusName, setCurrentCampusName] = useState(null)
  const wrapperRef = useRef(null)

  /* ================================
     1. Load Data from the API through the repository port
  ================================= */
  useEffect(() => {
    const loadData = async () => {
      try {
        const [gatesGeo, campusesGeo, buildingsGeo] = await Promise.all([
          placeRepository.getCollegePoi(),
          placeRepository.getCampuses(),
          placeRepository.getBuildings(),
        ])

        const gates = gatesGeo.features || []
        const campuses = campusesGeo.features || []
        const buildings = buildingsGeo.features || []

        // Assign campus to each building (geofencing)
        const processedBuildings = assignBuildingsToCampuses({ buildings, campuses })

        setAllData({ gates, campuses, buildings: processedBuildings })
        setLoading(false)
      } catch (err) {
        console.error('Search data load failed:', err)
        setLoading(false)
      }
    }

    loadData()

    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [placeRepository])

  /* ================================
     2. Detect User Campus
  ================================= */
  useEffect(() => {
    // Derived from external geolocation data.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentCampusName(detectCampus({ campuses: allData.campuses, userLocation }))
  }, [userLocation, allData.campuses])

  /* ================================
     3. Search Logic
  ================================= */
  useEffect(() => {
    if (!input.trim()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSuggestions([])
      return
    }

    setSuggestions(searchLocations(allData, input))
    setShowSuggestions(true)
  }, [input, allData])

  const handleSelect = (item) => {
    setInput(item.label)
    setShowSuggestions(false)
    onSelect?.(item)
  }

  const handleInputChange = (e) => {
    const val = e.target.value
    setInput(val)
    setShowSuggestions(true)
    // Detect @loc: share string
    const parsed = parseLocationShare(val)
    if (parsed && onShareLocationPaste) {
      setInput(val) // keep the text so user can see it
      setShowSuggestions(false)
      onShareLocationPaste(parsed)
    }
  }

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text')
    const parsed = parseLocationShare(pasted.trim())
    if (parsed && onShareLocationPaste) {
      e.preventDefault()
      setInput(pasted.trim())
      setShowSuggestions(false)
      onShareLocationPaste(parsed)
    }
  }

  /* ================================
     4. UI (UNCHANGED)
  ================================= */
  return (
    <div
      ref={wrapperRef}
      style={{
        position: 'absolute',
        top: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '90%',
        maxWidth: '420px',
        zIndex: 1000,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      <div style={{
        backgroundColor: '#fff',
        borderRadius: '8px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
        display: 'flex',
        alignItems: 'center',
        padding: '10px 16px'
      }}>
        {/* Search Icon */}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>

        <input
          type="text"
          value={input}
          onChange={handleInputChange}
          onPaste={handlePaste}
          onFocus={() => setShowSuggestions(true)}
          placeholder={loading ? 'Loading map data...' : 'Search buildings, campuses...'}
          disabled={loading}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            padding: '12px',
            fontSize: '16px',
            backgroundColor: 'transparent',
            color: '#111827'
          }}
        />

        {input && (
          <button
            onClick={() => {
              setInput('')
              setSuggestions([])
            }}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#9ca3af'
            }}
          >
            ✕
          </button>
        )}
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div style={{
          marginTop: '8px',
          backgroundColor: '#fff',
          borderRadius: '8px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
          overflow: 'hidden'
        }}>
          {suggestions.map((s, i) => (
            <div
              key={i}
              onClick={() => handleSelect(s)}
              style={{
                padding: '14px 16px',
                cursor: 'pointer',
                borderBottom: i !== suggestions.length - 1 ? '1px solid #f3f4f6' : 'none'
              }}
            >
              <div style={{ fontWeight: 500 }}>{s.label}</div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>{s.subLabel}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
