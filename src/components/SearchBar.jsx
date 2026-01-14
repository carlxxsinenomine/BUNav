import React, { useState, useEffect, useRef } from 'react'
import * as turf from '@turf/turf'

export default function SearchBar({ onSearch, onSelect, userLocation }) {
  const [input, setInput] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [loading, setLoading] = useState(true)
  const [allData, setAllData] = useState({ gates: [], campuses: [], buildings: [] })
  const [currentCampusName, setCurrentCampusName] = useState(null)
  
  const wrapperRef = useRef(null)

  // 1. Load Data & Perform Geofencing Pre-calculation
  useEffect(() => {
    const loadData = async () => {
      try {
        const [gatesRes, campusesRes, buildingsRes] = await Promise.all([
          fetch('/main_gates.json'),
          fetch('/campuses.json'),
          fetch('/buildings.json')
        ])

        const gates = await gatesRes.json()
        const campuses = await campusesRes.json()
        const buildings = await buildingsRes.json()

        // Process Buildings: Use Turf to find which campus each building belongs to
        const processedBuildings = (buildings.features || []).map(building => {
          let parentCampusName = 'Unknown Location'
          
          // Calculate center of building to check containment
          let buildingCenter
          if (building.geometry.type === 'Polygon') {
             buildingCenter = turf.centerOfMass(building)
          } else if (building.geometry.type === 'Point') {
             buildingCenter = building
          }

          if (buildingCenter) {
            // Check this building against all campuses
            for (const campus of (campuses.features || [])) {
              if (campus.geometry && campus.geometry.type === 'Polygon') { // Ensure geometry exists
                 // Using turf.booleanPointInPolygon for geofencing check
                 if (turf.booleanPointInPolygon(buildingCenter, campus)) {
                   parentCampusName = campus.properties.name
                   break // Found the campus, stop looking
                 }
              }
            }
          }

          return {
            ...building,
            properties: {
              ...building.properties,
              campus: parentCampusName // Add campus info to building properties
            }
          }
        })

        setAllData({
          gates: gates.features || [],
          campuses: campuses.features || [],
          buildings: processedBuildings,
        })
        setLoading(false)
      } catch (err) {
        console.error('Error loading search data:', err)
        setLoading(false)
      }
    }

    loadData()

    // Click outside listener
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // 2. EFFECT: Detect User's Campus (Geofencing Check)
  useEffect(() => {
    if (!userLocation || !allData.campuses.length) {
      setCurrentCampusName(null)
      return
    }

    // Convert user location array to a Turf point [lng, lat]
    const userPoint = turf.point(userLocation)
    
    // Check if user is inside any campus polygon
    const foundCampus = allData.campuses.find(campus => {
      if (campus.geometry && campus.geometry.type === 'Polygon') {
        return turf.booleanPointInPolygon(userPoint, campus)
      }
      return false
    })

    if (foundCampus) {
      setCurrentCampusName(foundCampus.properties.name)
    } else {
      setCurrentCampusName(null)
    }
  }, [userLocation, allData.campuses])

  // 3. Filter Logic (Triggered when input changes OR when user moves/campus changes)
  useEffect(() => {
    if (!input.trim()) {
      setSuggestions([])
      return
    }

    const query = input.toLowerCase()
    const newSuggestions = []

    // Search Campuses (Always visible)
    allData.campuses.forEach(campus => {
      if (campus.properties?.name?.toLowerCase().includes(query)) {
        newSuggestions.push({
          type: 'campus',
          label: campus.properties.name,
          subLabel: 'University Campus',
          coordinates: campus.geometry.coordinates,
          data: campus
        })
      }
    })

    // Search Buildings (Geofenced visibility)
    allData.buildings.forEach(building => {
      // Check text match first
      if (building.properties?.name?.toLowerCase().includes(query)) {
        
        // Geofencing Logic: 
        // Only show building if user is inside the same campus
        if (currentCampusName === building.properties.campus) {
          newSuggestions.push({
            type: 'building',
            label: building.properties.name,
            subLabel: building.properties.campus,
            coordinates: building.geometry.coordinates,
            data: building
          })
        }
      }
    })

    // Search Gates (Always visible)
    allData.gates.forEach(gate => {
      if (gate.properties?.label?.toLowerCase().includes(query)) {
        newSuggestions.push({
          type: 'gate',
          label: gate.properties.label,
          subLabel: 'Entrance/Exit',
          coordinates: gate.geometry.coordinates,
          data: gate
        })
      }
    })

    setSuggestions(newSuggestions.slice(0, 8)) // Limit results
    setShowSuggestions(true)
  }, [input, allData, currentCampusName]) // Re-run when currentCampusName changes

  const handleSelect = (suggestion) => {
    setInput(suggestion.label)
    setShowSuggestions(false)
    if (onSelect) onSelect(suggestion)
  }

  // 4. Modern UI Layout
  return (
    <div 
      ref={wrapperRef}
      style={{
        position: 'absolute',
        top: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '90%',
        maxWidth: '400px',
        zIndex: 1000,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      <div style={{
        position: 'relative',
        backgroundColor: 'white',
        borderRadius: '12px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.1)',
        display: 'flex',
        alignItems: 'center',
        padding: '2px 6px',
        border: '1px solid rgba(0,0,0,0.05)'
      }}>
        {/* Search Icon */}
        <div style={{ padding: '0 12px', color: '#6b7280', display: 'flex', alignItems: 'center' }}>
          {/* Fallback to simple SVG if no react-icons */}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </div>

        {/* Input Field */}
        <input
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            setShowSuggestions(true)
          }}
          onFocus={() => setShowSuggestions(true)}
          placeholder={loading ? "Loading map data..." : "Search buildings, campuses..."}
          disabled={loading}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            padding: '14px 0',
            fontSize: '16px',
            color: '#1f2937',
            backgroundColor: 'transparent',
            width: '100%'
          }}
        />

        {/* Clear Button (only shows when typing) */}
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
              color: '#9ca3af',
              padding: '10px',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}
      </div>

      {/* Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 8px)',
          left: 0,
          right: 0,
          backgroundColor: 'white',
          borderRadius: '12px',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
          overflow: 'hidden',
          border: '1px solid #f3f4f6'
        }}>
          {suggestions.map((suggestion, index) => (
            <div
              key={index}
              onClick={() => handleSelect(suggestion)}
              style={{
                padding: '12px 16px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                borderBottom: index !== suggestions.length - 1 ? '1px solid #f3f4f6' : 'none',
                transition: 'background-color 0.1s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
            >
              {/* Icon Container based on type */}
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: suggestion.type === 'campus' ? '#e0f2fe' : suggestion.type === 'building' ? '#fef3c7' : '#dcfce7',
                color: suggestion.type === 'campus' ? '#0284c7' : suggestion.type === 'building' ? '#d97706' : '#16a34a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px'
              }}>
                 {suggestion.type === 'campus' ? '🏫' : suggestion.type === 'building' ? '🏢' : '🚪'}
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '15px', fontWeight: '500', color: '#111827' }}>
                  {suggestion.label}
                </div>
                <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
                  {suggestion.subLabel}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}