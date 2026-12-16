import { describe, it, expect } from 'vitest'
import { encodeLocationShare, parseLocationShare } from './locationShare'

describe('location share format', () => {
  it('encodes lat,lng with six decimals', () => {
    expect(encodeLocationShare({ lat: 13.139062, lng: 123.7438 })).toBe(
      '@loc:13.139062,123.743800'
    )
  })

  it('round-trips a shared location', () => {
    const original = { lat: -7.25, lng: 112.75 }
    expect(parseLocationShare(encodeLocationShare(original))).toEqual(original)
  })

  it('rejects malformed strings', () => {
    expect(parseLocationShare('13.1,123.2')).toBeNull()
    expect(parseLocationShare('@loc:abc,123.2')).toBeNull()
    expect(parseLocationShare('')).toBeNull()
    expect(parseLocationShare(null)).toBeNull()
  })
})
