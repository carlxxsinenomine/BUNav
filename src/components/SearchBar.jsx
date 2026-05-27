import React, { useState, useEffect, useRef } from 'react'
import * as turf from '@turf/turf'

// 🔗 MongoDB API
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function SearchBar({ onSearch, onSelect, userLocation, onShareLocationPaste }) {
  const [input, setInput] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [loading, setLoading] = useState(true)

  const [allData, setAllData] = useState({
    gates: [],
    campuses: [],
    buildings: []
  })

  const [currentCampusName, setCurrentCampusName] = useState(null)
  const wrapperRef = useRef(null)

  /* ================================
     Parse a @loc: share string
  ================================= */
  const parseShareString = (text) => {
    const match = text.trim().match(/^@loc:(-?\d+\.\d+),(-?\d+\.\d+)$/)
    if (!match) return null
    return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) }
  }

  /* ================================
     1. Load Data from MongoDB
  ================================= */
  useEffect(() => {
    const loadData = async () => {
      try {
        const [gatesRes, campusesRes, buildingsRes] = await Promise.all([
          fetch(`${API_URL}/college-poi`),
          fetch(`${API_URL}/campuses`),
          fetch(`${API_URL}/buildings`)
        ])

        const gatesGeo = await gatesRes.json()
        const campusesGeo = await campusesRes.json()
        const buildingsGeo = await buildingsRes.json()

        const gates = gatesGeo.features || []
        const campuses = campusesGeo.features || []
        const buildings = buildingsGeo.features || []

        // 🧠 Assign campus to each building (geofencing)
        const processedBuildings = buildings.map(building => {
          let campusName = 'Outside Campus'
          let point = null

          if (building.geometry?.type === 'Polygon') {
            point = turf.centerOfMass(building)
          } else if (building.geometry?.type === 'Point') {
            point = building
          }

          if (point) {
            for (const campus of campuses) {
              if (
                campus.geometry?.type === 'Polygon' &&
                turf.booleanPointInPolygon(point, campus)
              ) {
                campusName = campus.properties?.name
                break
              }
            }
          }

          return {
            ...building,
            properties: {
              ...building.properties,
              campus: campusName
            }
          }
        })

        setAllData({
          gates,
          campuses,
          buildings: processedBuildings
        })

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
  }, [])

  /* ================================
     2. Detect User Campus
  ================================= */
  useEffect(() => {
    if (!userLocation || !allData.campuses.length) {
      setCurrentCampusName(null)
      return
    }

    const userPoint = turf.point(userLocation)

    const campus = allData.campuses.find(c =>
      c.geometry?.type === 'Polygon' &&
      turf.booleanPointInPolygon(userPoint, c)
    )

    setCurrentCampusName(campus?.properties?.name || null)
  }, [userLocation, allData.campuses])

  /* ================================
     3. Search Logic
  ================================= */
  useEffect(() => {
    if (!input.trim()) {
      setSuggestions([])
      return
    }

    const query = input.toLowerCase()
    const results = []
    const seenLabels = new Set() // For deduplication

    const addResult = (item) => {
      if (!seenLabels.has(item.label)) {
        seenLabels.add(item.label)
        results.push(item)
      }
    }

    // 🏫 Campuses
    allData.campuses.forEach(campus => {
      if (campus.properties?.name?.toLowerCase().includes(query)) {
        addResult({
          type: 'campus',
          label: campus.properties.name,
          subLabel: 'University Campus',
          coordinates: campus.geometry.coordinates,
          data: campus
        })
      }
    })

    // 🏢 Buildings (Searchable from anywhere)
    allData.buildings.forEach(building => {
      const nameMatch = building.properties?.name?.toLowerCase().includes(query)
      const infoMatch = building.properties?.info?.toLowerCase().includes(query)
      
      if (nameMatch || infoMatch) {
        addResult({
          type: 'building',
          label: building.properties.name || 'Unnamed Building',
          subLabel: building.properties.campus || 'Outside Campus',
          coordinates: building.geometry.coordinates,
          data: building
        })
      }
    })

    // 🚪 Gates
    allData.gates.forEach(gate => {
      if (gate.properties?.label?.toLowerCase().includes(query)) {
        addResult({
          type: 'gate',
          label: gate.properties.label,
          subLabel: (gate.category === 'Main Gates' || gate.properties?.category === 'Main Gates') ? 'Entrance / Exit' : 'Point of Interest',
          coordinates: gate.geometry.coordinates,
          data: gate
        })
      }
    })

    setSuggestions(results.slice(0, 8))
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
    const parsed = parseShareString(val)
    if (parsed && onShareLocationPaste) {
      setInput(val)          // keep the text so user can see it
      setShowSuggestions(false)
      onShareLocationPaste(parsed)
    }
  }

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text')
    const parsed = parseShareString(pasted.trim())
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
