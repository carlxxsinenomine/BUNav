import React, { useState, useEffect, useRef } from 'react'

export default function SearchBar({ onSearch, onSelect }) {
  const [input, setInput] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [allData, setAllData] = useState({ gates: [], campuses: [] })
  const suggestionRef = useRef(null)

  // Load all gates and campuses on component mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [gatesRes, campusesRes] = await Promise.all([
          fetch('/main_gates.json'),
          fetch('/campuses.json'),
        ])

        const gates = await gatesRes.json()
        const campuses = await campusesRes.json()

        setAllData({
          gates: gates.features || [],
          campuses: campuses.features || [],
        })
      } catch (err) {
        console.error('Error loading search data:', err)
      }
    }

    loadData()
  }, [])

  // Generate suggestions based on input
  useEffect(() => {
    if (!input.trim()) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    const query = input.toLowerCase()
    const newSuggestions = []

    // Search in gates
    allData.gates.forEach((gate) => {
      const label = gate.properties?.label || ''
      if (label.toLowerCase().includes(query)) {
        newSuggestions.push({
          type: 'gate',
          label: label,
          coordinates: gate.geometry.coordinates,
          originalData: gate,
        })
      }
    })

    // Search in campuses
    allData.campuses.forEach((campus) => {
      const name = campus.properties?.name || ''
      if (name.toLowerCase().includes(query)) {
        newSuggestions.push({
          type: 'campus',
          label: name,
          coordinates: campus.geometry.coordinates,
          originalData: campus,
        })
      }
    })

    setSuggestions(newSuggestions.slice(0, 8)) // Limit to 8 suggestions
    setShowSuggestions(true)
  }, [input, allData])

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target)) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelectSuggestion = (suggestion) => {
    setInput(suggestion.label)
    setShowSuggestions(false)
    onSelect(suggestion)
  }

  const handleSearch = (e) => {
    e.preventDefault()
    if (input.trim()) {
      onSearch(input)
    }
  }

  return (
    <div
      ref={suggestionRef}
      style={{
        position: 'absolute',
        top: '20px',
        right: '20px',
        zIndex: 100,
        width: '300px',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      <form onSubmit={handleSearch} style={{ position: 'relative' }}>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onFocus={() => input.trim() && setShowSuggestions(true)}
            placeholder="Search gates, campuses..."
            style={{
              width: '100%',
              padding: '12px 16px',
              fontSize: '14px',
              border: '2px solid #007bff',
              borderRadius: '4px',
              boxSizing: 'border-box',
              backgroundColor: 'white',
              color: '#333',
            }}
          />
          <button
            type="submit"
            style={{
              position: 'absolute',
              right: '4px',
              top: '50%',
              transform: 'translateY(-50%)',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '3px',
              padding: '6px 12px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 'bold',
            }}
          >
            Search
          </button>
        </div>

        {/* Autocomplete suggestions dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: '0',
              right: '0',
              backgroundColor: 'white',
              border: '2px solid #007bff',
              borderTop: 'none',
              borderRadius: '0 0 4px 4px',
              maxHeight: '250px',
              overflowY: 'auto',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            }}
          >
            {suggestions.map((suggestion, idx) => (
              <div
                key={idx}
                onClick={() => handleSelectSuggestion(suggestion)}
                style={{
                  padding: '10px 16px',
                  cursor: 'pointer',
                  borderBottom: idx < suggestions.length - 1 ? '1px solid #eee' : 'none',
                  backgroundColor: '#fff',
                  transition: 'background-color 0.2s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f0f0')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#fff')}
              >
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#333' }}>
                  {suggestion.type === 'gate' ? '🚪 ' : '🏫 '}
                  {suggestion.label}
                </div>
                <div style={{ fontSize: '12px', color: '#999' }}>
                  {suggestion.type === 'gate' ? 'Gate/Point' : 'Campus'}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* No results message */}
        {showSuggestions && input.trim() && suggestions.length === 0 && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: '0',
              right: '0',
              backgroundColor: 'white',
              border: '2px solid #007bff',
              borderTop: 'none',
              borderRadius: '0 0 4px 4px',
              padding: '12px 16px',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
              color: '#999',
              fontSize: '14px',
              textAlign: 'center',
            }}
          >
            No results found
          </div>
        )}
      </form>
    </div>
  )
}
