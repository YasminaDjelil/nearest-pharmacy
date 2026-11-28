import type { LatLon } from './geo'

export interface Pharmacy extends LatLon {
  id: string
  name?: string
  street?: string
  phone?: string
  openingHours?: string
  website?: string
}

/**
 * Community-run Overpass servers. The main overpass-api.de instance has been rejecting
 * and rate-limiting a lot of traffic, so it goes last.
 */
export const OVERPASS_SERVERS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
]

export interface OverpassElement {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

/** A box around a point, roughly radiusM in every direction. */
export function boundingBox(at: LatLon, radiusM: number) {
  const dLat = radiusM / 111_320
  const dLon = radiusM / (111_320 * Math.max(0.01, Math.cos((at.lat * Math.PI) / 180)))
  return { south: at.lat - dLat, west: at.lon - dLon, north: at.lat + dLat, east: at.lon + dLon }
}

/**
 * A bounding-box query: Overpass answers it straight from its spatial index, which is far faster
 * than an `around` (radius) query. Exact distances are worked out in the browser afterwards.
 */
export function buildQuery(at: LatLon, radiusM: number): string {
  const b = boundingBox(at, radiusM)
  const bbox = [b.south, b.west, b.north, b.east].map((n) => n.toFixed(5)).join(',')
  return `[out:json][timeout:15][bbox:${bbox}];nwr["amenity"="pharmacy"];out center tags qt;`
}

export function parseElements(elements: OverpassElement[]): Pharmacy[] {
  const out: Pharmacy[] = []
  for (const el of elements) {
    const lat = el.lat ?? el.center?.lat
    const lon = el.lon ?? el.center?.lon
    if (lat == null || lon == null) continue
    const t = el.tags ?? {}
    const street = [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' ')
    out.push({
      id: `${el.type}/${el.id}`,
      lat,
      lon,
      name: t.name || t.brand || undefined,
      street: street || undefined,
      phone: t.phone || t['contact:phone'] || undefined,
      openingHours: t.opening_hours || undefined,
      website: t.website || t['contact:website'] || undefined,
    })
  }
  return out
}

export async function fetchOverpass(url: string, at: LatLon, radiusM: number, signal: AbortSignal): Promise<Pharmacy[]> {
  const body = new URLSearchParams({ data: buildQuery(at, radiusM) })
  const res = await fetch(url, { method: 'POST', body, signal })
  if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`)
  const json = (await res.json()) as { elements: OverpassElement[] }
  return parseElements(json.elements)
}

export function displayName(p: Pharmacy): string {
  return p.name ?? 'Unnamed pharmacy'
}
