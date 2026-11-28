import { describe, expect, it } from 'vitest'
import { buildQuery, parseElements, type Pharmacy } from './overpass'
import { rank } from './rank'

const me = { lat: 60.17, lon: 24.94 }
const noon = new Date(2026, 5, 3, 12)
const night = new Date(2026, 5, 3, 23)

const p = (id: string, dLat: number, hours?: string): Pharmacy => ({
  id, name: id, lat: me.lat + dLat, lon: me.lon, openingHours: hours,
})

describe('rank', () => {
  it('returns null when there is nothing nearby', () => {
    expect(rank(me, [], noon)).toBeNull()
  })

  it('sorts nearest first and features the nearest when it is open', () => {
    const r = rank(me, [p('far', 0.02, '24/7'), p('near', 0.002, 'Mo-Su 08:00-20:00')], noon)!
    expect(r.all.map((x) => x.id)).toEqual(['near', 'far'])
    expect(r.featured.id).toBe('near')
    expect(r.closerButClosed).toBeUndefined()
  })

  it('sends you to an open pharmacy when the nearest is closed, and says so', () => {
    const r = rank(me, [p('far', 0.02, '24/7'), p('near', 0.002, 'Mo-Su 08:00-20:00')], night)!
    expect(r.featured.id).toBe('far')
    expect(r.closerButClosed?.id).toBe('near')
  })

  it('does not detour more than 5 km for an open one', () => {
    const r = rank(me, [p('very-far', 0.1, '24/7'), p('near', 0.002, 'Mo-Su 08:00-20:00')], night)!
    expect(r.featured.id).toBe('near')
  })

  it('keeps the nearest when its hours are unknown', () => {
    const r = rank(me, [p('far', 0.02, '24/7'), p('near', 0.002)], night)!
    expect(r.featured.id).toBe('near')
  })
})

describe('overpass parsing', () => {
  it('reads nodes and building centres, and skips elements without coordinates', () => {
    const list = parseElements([
      { type: 'node', id: 1, lat: 60, lon: 25, tags: { name: 'A', 'addr:street': 'Mannerheimintie', 'addr:housenumber': '5' } },
      { type: 'way', id: 2, center: { lat: 61, lon: 26 }, tags: { brand: 'Brand B', 'contact:phone': '+358 9 123' } },
      { type: 'relation', id: 3, tags: { name: 'No coords' } },
    ])
    expect(list).toHaveLength(2)
    expect(list[0]).toMatchObject({ id: 'node/1', name: 'A', street: 'Mannerheimintie 5' })
    expect(list[1]).toMatchObject({ id: 'way/2', name: 'Brand B', phone: '+358 9 123', lat: 61 })
  })

  it('builds a bounding-box query around the person', () => {
    const q = buildQuery(me, 1000)
    expect(q).toContain('nwr["amenity"="pharmacy"]')
    const [s, w, n, e] = q.match(/bbox:([^\]]+)/)![1].split(',').map(Number)
    expect(s).toBeLessThan(me.lat)
    expect(n).toBeGreaterThan(me.lat)
    expect(w).toBeLessThan(me.lon)
    expect(e).toBeGreaterThan(me.lon)
    // ~1 km north-south, and wider east-west at 60°N because longitude lines converge
    expect((n - me.lat) * 111_320).toBeCloseTo(1000, -1)
    expect(e - me.lon).toBeGreaterThan(n - me.lat)
  })
})
