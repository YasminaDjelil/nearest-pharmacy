import { useCallback, useRef, useState } from 'react'
import { distanceMeters, type LatLon } from './geo'
import { findPharmacies } from './search'
import type { Ranking } from './rank'

export type SearchState =
  | { phase: 'idle' }
  | { phase: 'locating' }
  | { phase: 'searching'; here: LatLon }
  | { phase: 'found'; here: LatLon; ranking: Ranking; radius: number }
  | { phase: 'none'; here: LatLon; radius: number }
  | { phase: 'error'; reason: 'denied' | 'no-location' | 'unsupported' | 'network'; detail?: string }

/** Widen the search until something turns up. */
// Start small: Nominatim returns at most 40 places, and in a city a small box already has
// several. Widen only when nothing turns up (suburbs, countryside).
const RADII = [2500, 8000, 30_000]

function currentPosition(): Promise<LatLon> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      reject,
      // Network-based position is fast and accurate enough to pick a pharmacy; GPS can take 10+ s.
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    ),
  )
}

export function usePharmacies() {
  const [state, setState] = useState<SearchState>({ phase: 'idle' })
  const inflight = useRef<AbortController | null>(null)

  const search = useCallback(async () => {
    inflight.current?.abort()
    const ctrl = new AbortController()
    inflight.current = ctrl

    if (!('geolocation' in navigator)) {
      setState({ phase: 'error', reason: 'unsupported' })
      return
    }

    setState({ phase: 'locating' })
    let here: LatLon
    try {
      here = await currentPosition()
    } catch (err) {
      const denied = (err as GeolocationPositionError)?.code === 1
      setState({ phase: 'error', reason: denied ? 'denied' : 'no-location' })
      return
    }

    setState({ phase: 'searching', here })
    try {
      // The opening-hours parser is large, so it loads in parallel with the first request, not with the page.
      const rankModule = import('./rank')
      for (const radius of RADII) {
        const [list, { rank }] = await Promise.all([findPharmacies(here, radius, ctrl.signal), rankModule])
        // The box's corners reach past the radius; keep only what's really within it.
        const ranking = rank(here, list.filter((p) => distanceMeters(here, p) <= radius))
        if (ranking) {
          setState({ phase: 'found', here, ranking, radius })
          return
        }
      }
      setState({ phase: 'none', here, radius: RADII[RADII.length - 1] })
    } catch (err) {
      if (ctrl.signal.aborted) return
      setState({ phase: 'error', reason: 'network', detail: (err as Error).message })
    }
  }, [])

  return { state, search }
}
