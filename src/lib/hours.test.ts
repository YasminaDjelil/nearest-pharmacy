import { describe, expect, it } from 'vitest'
import { openStatus } from './hours'
import { closingSoon, describeStatus } from './status'

// Wednesday 3 June 2026, local time
const at = (h: number, m = 0) => new Date(2026, 5, 3, h, m)

describe('openStatus', () => {
  const weekdays = 'Mo-Fr 08:00-20:00; Sa 10:00-16:00'

  it('is open during listed hours', () => {
    const s = openStatus(weekdays, at(12))
    expect(s.kind).toBe('open')
    expect(s.kind === 'open' && s.closesAt?.getHours()).toBe(20)
  })

  it('is closed outside listed hours and knows when it reopens', () => {
    const s = openStatus(weekdays, at(21))
    expect(s.kind).toBe('closed')
    expect(s.kind === 'closed' && s.opensAt?.getDate()).toBe(4)
    expect(s.kind === 'closed' && s.opensAt?.getHours()).toBe(8)
  })

  it('handles 24/7', () => {
    expect(openStatus('24/7', at(3)).kind).toBe('open')
  })

  it('treats missing or malformed hours as unknown instead of guessing', () => {
    expect(openStatus(undefined, at(12)).kind).toBe('unknown')
    expect(openStatus('ask the pharmacist', at(12)).kind).toBe('unknown')
  })
})

describe('describeStatus', () => {
  it('says closing time today', () => {
    expect(describeStatus(openStatus('Mo-Su 08:00-20:00', at(12)), at(12))).toMatch(/^Open until 20[.:]00$/)
  })

  it('says when a closed pharmacy reopens tomorrow', () => {
    expect(describeStatus(openStatus('Mo-Su 08:00-20:00', at(22)), at(22))).toMatch(/^Closed, opens tomorrow 08[.:]00$/)
  })

  it('is honest about unknown hours', () => {
    expect(describeStatus({ kind: 'unknown' })).toBe('Opening hours not listed')
  })
})

describe('closingSoon', () => {
  it('flags the last 30 minutes', () => {
    expect(closingSoon(openStatus('Mo-Su 08:00-20:00', at(19, 40)), at(19, 40))).toBe(true)
    expect(closingSoon(openStatus('Mo-Su 08:00-20:00', at(18)), at(18))).toBe(false)
  })
})

describe('midnight', () => {
  it('says "midnight" rather than "tomorrow 00:00"', () => {
    expect(describeStatus(openStatus('Mo-Su 07:00-24:00', at(22)), at(22))).toBe('Open until midnight')
  })
})
