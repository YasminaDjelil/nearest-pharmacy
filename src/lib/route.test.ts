import { describe, expect, it } from 'vitest'
import { buildRouteUrl, googleMapsUrl, parseRoute } from './route'

const from = { lat: 60.1699, lon: 24.9384 }
const to = { lat: 60.1712, lon: 24.9402 }

describe('walking route', () => {
  it('asks the foot profile, with lon,lat order and full geometry', () => {
    const url = buildRouteUrl(from, to)
    expect(url).toContain('/routed-foot/')
    expect(url).toContain('24.938400,60.169900;24.940200,60.171200')
    expect(url).toContain('geometries=geojson')
    expect(url).toContain('overview=full')
  })

  it('flips GeoJSON [lon, lat] into Leaflet [lat, lon]', () => {
    const r = parseRoute({
      code: 'Ok',
      routes: [{ distance: 230.4, duration: 166, geometry: { coordinates: [[24.9384, 60.1699], [24.9402, 60.1712]] } }],
    })
    expect(r.path).toEqual([[60.1699, 24.9384], [60.1712, 24.9402]])
    expect(r.meters).toBeCloseTo(230.4)
    expect(r.seconds).toBe(166)
  })

  it('fails clearly when there is no route', () => {
    expect(() => parseRoute({ code: 'NoRoute', routes: [] })).toThrow('No route (NoRoute)')
  })
})

describe('googleMapsUrl', () => {
  it('opens walking directions to the pharmacy, from you when known', () => {
    const url = new URL(googleMapsUrl(from, to))
    expect(url.hostname).toBe('www.google.com')
    expect(url.searchParams.get('destination')).toBe('60.1712,24.9402')
    expect(url.searchParams.get('origin')).toBe('60.1699,24.9384')
    expect(url.searchParams.get('travelmode')).toBe('walking')
  })

  it('lets Google use the current location when the start is unknown', () => {
    expect(new URL(googleMapsUrl(undefined, to)).searchParams.has('origin')).toBe(false)
  })
})
