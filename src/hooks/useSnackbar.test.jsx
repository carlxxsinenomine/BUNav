// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useSnackbar } from './useSnackbar'

describe('useSnackbar', () => {
  afterEach(() => vi.useRealTimers())

  it('opens with a variant and auto-closes after the duration', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useSnackbar())

    act(() => result.current.showSnackbar('Saved!', 'success'))

    expect(result.current.snackbarOpen).toBe(true)
    expect(result.current.snackbarMessage).toBe('Saved!')
    expect(result.current.snackbarVariant).toBe('success')

    act(() => vi.advanceTimersByTime(4000))
    expect(result.current.snackbarOpen).toBe(false)
  })

  it('does not auto-close when duration is 0', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useSnackbar())

    act(() => result.current.showSnackbar('Stay', 'info', 0))
    act(() => vi.advanceTimersByTime(10000))
    expect(result.current.snackbarOpen).toBe(true)
  })
})
