// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import LocationSharePopup from './LocationSharePopup'

describe('LocationSharePopup', () => {
  it('renders the shareable @loc string using the domain formatter', () => {
    render(
      <LocationSharePopup
        lngLat={{ lng: 123.7438, lat: 13.139062 }}
        screenPos={{ x: 120, y: 200 }}
        onClose={() => {}}
      />
    )

    expect(screen.getByText('@loc:13.139062,123.743800')).toBeTruthy()
    expect(screen.getByText('Copy Location')).toBeTruthy()
  })

  it('renders nothing without a location', () => {
    const { container } = render(<LocationSharePopup onClose={() => {}} />)
    expect(container.firstChild).toBeNull()
  })
})
