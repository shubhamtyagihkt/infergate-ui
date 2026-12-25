import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useLocation } from './useLocation'

const getCurrentPosition = vi.fn()

beforeEach(() => {
  vi.stubGlobal('isSecureContext', true)
  Object.defineProperty(navigator, 'geolocation', {
    value: { getCurrentPosition },
    configurable: true,
  })
  getCurrentPosition.mockReset()
})
afterEach(() => vi.unstubAllGlobals())

test('asks only when turned on, and coarsens the position', () => {
  const { result } = renderHook(useLocation)
  expect(getCurrentPosition).not.toHaveBeenCalled()
  getCurrentPosition.mockImplementation((ok) =>
    ok({ coords: { latitude: 12.34567, longitude: -45.6789 } }),
  )
  act(() => result.current.toggle())
  expect(result.current.coords).toEqual({ lat: 12.35, lon: -45.68 })
  act(() => result.current.toggle())
  expect(result.current).toMatchObject({ enabled: false, coords: undefined })
})

test('turns itself off when permission is denied', () => {
  getCurrentPosition.mockImplementation((_, fail) => fail({ code: 1, PERMISSION_DENIED: 1 }))
  const { result } = renderHook(useLocation)
  act(() => result.current.toggle())
  expect(result.current.enabled).toBe(false)
  expect(result.current.message).toContain('blocked')
})

test('ignores a position that arrives after being turned off', () => {
  let arrive!: (position: object) => void
  getCurrentPosition.mockImplementation((ok) => void (arrive = ok))
  const { result } = renderHook(useLocation)
  act(() => result.current.toggle())
  expect(result.current.locating).toBe(true)
  act(() => result.current.toggle())
  act(() => arrive({ coords: { latitude: 1, longitude: 2 } }))
  expect(result.current.coords).toBeUndefined()
})

test('is unavailable on an insecure origin', () => {
  vi.stubGlobal('isSecureContext', false)
  const { result } = renderHook(useLocation)
  expect(result.current.available).toBe(false)
  expect(result.current.message).toContain('HTTPS')
})
