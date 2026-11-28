import { describe, expect, it } from 'vitest'
import { bearingDegrees, compassDirection, distanceMeters, formatDistance, walkingMinutes } from './geo'

const helsinkiCathedral = { lat: 60.170_33, lon: 24.952_17 }
const kamppi = { lat: 60.168_93, lon: 24.932_13 }

describe('distanceMeters', () => {
  it('is zero for the same point', () => {
    expect(distanceMeters(kamppi, kamppi)).toBe(0)
  })

  it('matches a known Helsinki distance (~1.1 km)', () => {
    expect(distanceMeters(helsinkiCathedral, kamppi)).toBeGreaterThan(1050)
    expect(distanceMeters(helsinkiCathedral, kamppi)).toBeLessThan(1200)
  })

  it('is symmetric', () => {
    expect(distanceMeters(kamppi, helsinkiCathedral)).toBeCloseTo(distanceMeters(helsinkiCathedral, kamppi), 6)
  })
})

describe('bearingDegrees', () => {
  it('points north, east, south and west', () => {
    const o = { lat: 60, lon: 25 }
    expect(bearingDegrees(o, { lat: 60.01, lon: 25 })).toBeCloseTo(0, 0)
    expect(bearingDegrees(o, { lat: 60, lon: 25.01 })).toBeCloseTo(90, 0)
    expect(bearingDegrees(o, { lat: 59.99, lon: 25 })).toBeCloseTo(180, 0)
    expect(bearingDegrees(o, { lat: 60, lon: 24.99 })).toBeCloseTo(270, 0)
  })

  it('says Kamppi is west of the cathedral', () => {
    expect(compassDirection(bearingDegrees(helsinkiCathedral, kamppi))).toBe('west')
  })
})

describe('compassDirection', () => {
  it.each([
    [0, 'north'], [44, 'northeast'], [90, 'east'], [200, 'south'],
    [359, 'north'], [-45, 'northwest'], [720, 'north'],
  ])('%d° is %s', (deg, dir) => {
    expect(compassDirection(deg)).toBe(dir)
  })
})

describe('formatting', () => {
  it('rounds short distances to 10 m and never shows 0 m', () => {
    expect(formatDistance(3)).toBe('10 m')
    expect(formatDistance(447)).toBe('450 m')
  })

  it('uses km with one decimal under 10 km', () => {
    expect(formatDistance(1234)).toBe('1.2 km')
    expect(formatDistance(15_600)).toBe('16 km')
  })

  it('estimates walking time and never says 0 minutes', () => {
    expect(walkingMinutes(10)).toBe(1)
    expect(walkingMinutes(800)).toBe(13)
  })
})
