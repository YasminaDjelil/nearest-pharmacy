import type { LatLon } from './geo'
import { boundingBox, type Pharmacy } from './overpass'

const ENDPOINT = 'https://nominatim.openstreetmap.org/search'

export interface NominatimPlace {
  osm_type: 'node' | 'way' | 'relation'
  osm_id: number
  lat: string
  lon: string
  name?: string
  address?: Record<string, string>
  extratags?: Record<string, string> | null
}

/**
 * Nominatim (OpenStreetMap's own search) with an amenity-only query, `[pharmacy]`,
 * limited to a box around the person. It returns at most 40 places, so callers start
 * with a small box and widen it.
 */
export function buildNominatimUrl(at: LatLon, radiusM: number): string {
  const b = boundingBox(at, radiusM)
  const params = new URLSearchParams({
    q: '[pharmacy]',
    format: 'jsonv2',
    viewbox: [b.west, b.north, b.east, b.south].map((n) => n.toFixed(5)).join(','),
    bounded: '1',
    limit: '40',
    extratags: '1',
    addressdetails: '1',
  })
  return `${ENDPOINT}?${params}`
}

export function parseNominatim(places: NominatimPlace[]): Pharmacy[] {
  return places.map((p) => {
    const t = p.extratags ?? {}
    const a = p.address ?? {}
    const street = [a.road ?? a.pedestrian, a.house_number].filter(Boolean).join(' ')
    return {
      id: `${p.osm_type}/${p.osm_id}`,
      lat: Number(p.lat),
      lon: Number(p.lon),
      name: p.name || t.brand || undefined,
      street: street || undefined,
      phone: t.phone || t['contact:phone'] || undefined,
      openingHours: t.opening_hours || undefined,
      website: t.website || t['contact:website'] || undefined,
    }
  })
}

export async function fetchNominatim(at: LatLon, radiusM: number, signal: AbortSignal): Promise<Pharmacy[]> {
  const res = await fetch(buildNominatimUrl(at, radiusM), { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}`)
  return parseNominatim((await res.json()) as NominatimPlace[])
}
