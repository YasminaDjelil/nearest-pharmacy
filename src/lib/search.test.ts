import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildNominatimUrl, parseNominatim } from './nominatim'
import type { Pharmacy } from './overpass'
import { findPharmacies, type Source } from './search'

const at = { lat: 60, lon: 25 }
const found = (name: string): Pharmacy[] => [{ id: 'node/1', lat: 60, lon: 25, name }]
const answers = (name: string): Source => async () => found(name)
const fails = (status: number): Source => async () => { throw new Error(`HTTP ${status}`) }
const hangs: Source = (_a, _r, signal) =>
  new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))))

afterEach(() => vi.useRealTimers())

describe('findPharmacies', () => {
  it('uses the first source when it answers', async () => {
    const second = vi.fn(answers('second'))
    expect((await findPharmacies(at, 1000, undefined, [answers('first'), second]))[0].name).toBe('first')
    expect(second).not.toHaveBeenCalled()
  })

  it('moves on straight away when a source fails', async () => {
    expect((await findPharmacies(at, 1000, undefined, [fails(406), answers('backup')]))[0].name).toBe('backup')
  })

  it('asks the next source too when one is slow, and cancels the slow one', async () => {
    vi.useFakeTimers()
    let slowSignal: AbortSignal | undefined
    const slow: Source = (a, r, s) => { slowSignal = s; return hangs(a, r, s) }
    const pending = findPharmacies(at, 1000, undefined, [slow, answers('backup')])
    await vi.advanceTimersByTimeAsync(3100)
    expect((await pending)[0].name).toBe('backup')
    expect(slowSignal?.aborted).toBe(true)
  })

  it('reports the last error when every source fails', async () => {
    await expect(findPharmacies(at, 1000, undefined, [fails(406), fails(503)])).rejects.toThrow('HTTP 503')
  })
})

describe('nominatim', () => {
  it('asks for pharmacies only, inside a box around the person', () => {
    const url = new URL(buildNominatimUrl({ lat: 60.17, lon: 24.94 }, 1000))
    expect(url.searchParams.get('q')).toBe('[pharmacy]')
    expect(url.searchParams.get('bounded')).toBe('1')
    expect(url.searchParams.get('extratags')).toBe('1')
    const [west, north, east, south] = url.searchParams.get('viewbox')!.split(',').map(Number)
    expect(west).toBeLessThan(24.94)
    expect(east).toBeGreaterThan(24.94)
    expect(south).toBeLessThan(60.17)
    expect(north).toBeGreaterThan(60.17)
  })

  it('reads name, address, phone and hours', () => {
    const [p] = parseNominatim([
      {
        osm_type: 'node', osm_id: 42, lat: '60.1712', lon: '24.9402', name: 'Yliopiston Apteekki',
        address: { road: 'Mannerheimintie', house_number: '5' },
        extratags: { opening_hours: 'Mo-Su 07:00-24:00', 'contact:phone': '+358 300 20200' },
      },
    ])
    expect(p).toMatchObject({
      id: 'node/42', lat: 60.1712, lon: 24.9402, name: 'Yliopiston Apteekki',
      street: 'Mannerheimintie 5', phone: '+358 300 20200', openingHours: 'Mo-Su 07:00-24:00',
    })
  })

  it('copes with missing extras', () => {
    const [p] = parseNominatim([{ osm_type: 'way', osm_id: 7, lat: '60', lon: '25', extratags: null }])
    expect(p).toMatchObject({ id: 'way/7', name: undefined, openingHours: undefined })
  })
})
