import { useRef, useState } from 'react'

export interface Coords {
  lat: number
  lon: number
}

// About a kilometre: enough for the weather, without giving away an address.
const coarse = (degrees: number) => Math.round(degrees * 100) / 100

const unavailable = () => {
  if (!window.isSecureContext) return 'Location needs HTTPS or localhost.'
  if (!navigator.geolocation) return 'This browser has no location service.'
  return ''
}

/**
 * useLocation asks the browser for the position only when turned on. The
 * position lives in memory and is gone with the page.
 */
export function useLocation() {
  const [enabled, setEnabled] = useState(false)
  const [coords, setCoords] = useState<Coords>()
  const [failure, setFailure] = useState('')
  const attempt = useRef(0)
  const reason = unavailable()

  const toggle = () => {
    const current = ++attempt.current
    setFailure('')
    setCoords(undefined)
    setEnabled(!enabled)
    if (enabled) return
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (current !== attempt.current) return
        setCoords({ lat: coarse(coords.latitude), lon: coarse(coords.longitude) })
      },
      (error) => {
        if (current !== attempt.current) return
        setEnabled(false)
        setFailure(
          error.code === error.PERMISSION_DENIED
            ? 'Location is blocked. Allow it in the browser settings to use it.'
            : 'Could not get your location. Try again.',
        )
      },
      { timeout: 10_000, maximumAge: 600_000 },
    )
  }

  return {
    available: !reason,
    enabled,
    locating: enabled && !coords,
    coords,
    message: reason || failure,
    toggle,
  }
}
