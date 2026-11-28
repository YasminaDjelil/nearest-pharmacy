import type { LatLon } from './geo'

/**
 * Walking routes from the FOSSGIS OSRM server (open source, OpenStreetMap data, no key).
 * Its usage policy allows at most one request per second, so callers fetch only on selection,
 * debounce, and cache.
 */
const ENDPOINT = 'https://routing.openstreetmap.de/routed-foot/route/v1/driving'

export interface WalkingRoute {
  /** [lat, lon] pairs, ready for Leaflet */
  path: [number, number][]
  meters: number
  seconds: number
}

interface OsrmResponse {
  code: string
  routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[]
}

export function buildRouteUrl(from: LatLon, to: LatLon): string {
  const pair = (p: LatLon) => `${p.lon.toFixed(6)},${p.lat.toFixed(6)}`
  return `${ENDPOINT}/${pair(from)};${pair(to)}?overview=full&geometries=geojson&alternatives=false&steps=false`
}

export function parseRoute(json: OsrmResponse): WalkingRoute {
  const r = json.routes?.[0]
  if (json.code !== 'Ok' || !r) throw new Error(`No route (${json.code})`)
  return {
    // GeoJSON is [lon, lat]; Leaflet wants [lat, lon]
    path: r.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
    meters: r.distance,
    seconds: r.duration,
  }
}

export async function fetchWalkingRoute(from: LatLon, to: LatLon, signal?: AbortSignal): Promise<WalkingRoute> {
  const res = await fetch(buildRouteUrl(from, to), {
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(10_000)]) : AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`Routing HTTP ${res.status}`)
  return parseRoute((await res.json()) as OsrmResponse)
}

/** Google Maps walking directions; opens the Google Maps app on phones. */
export function googleMapsUrl(from: LatLon | undefined, to: LatLon): string {
  const params = new URLSearchParams({ api: '1', destination: `${to.lat},${to.lon}`, travelmode: 'walking' })
  if (from) params.set('origin', `${from.lat},${from.lon}`)
  return `https://www.google.com/maps/dir/?${params}`
}
