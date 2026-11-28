import { useEffect, useRef, useState } from 'react'
import type { LatLon } from './geo'
import { fetchWalkingRoute, type WalkingRoute } from './route'

export type RouteState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; route: WalkingRoute }
  | { status: 'failed' }

/** Wait briefly so quickly clicking through the list doesn't hammer the routing server. */
const DEBOUNCE_MS = 400

/** Walking route from `from` to the pharmacy `toId`, cached per pharmacy for the current search. */
export function useRoute(from: LatLon | undefined, to: (LatLon & { id: string }) | undefined): RouteState {
  const cache = useRef(new Map<string, WalkingRoute>())
  const [state, setState] = useState<RouteState>({ status: 'idle' })

  // A new starting point (a new search) invalidates every cached route.
  const fromKey = from ? `${from.lat},${from.lon}` : ''
  useEffect(() => cache.current.clear(), [fromKey])

  useEffect(() => {
    if (!from || !to) {
      setState({ status: 'idle' })
      return
    }
    const cached = cache.current.get(to.id)
    if (cached) {
      setState({ status: 'ready', route: cached })
      return
    }
    setState({ status: 'loading' })
    const ctrl = new AbortController()
    const timer = setTimeout(() => {
      fetchWalkingRoute(from, to, ctrl.signal).then(
        (route) => {
          cache.current.set(to.id, route)
          setState({ status: 'ready', route })
        },
        () => {
          if (!ctrl.signal.aborted) setState({ status: 'failed' })
        },
      )
    }, DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromKey, to?.id])

  return state
}
