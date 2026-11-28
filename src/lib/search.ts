import type { LatLon } from './geo'
import { fetchNominatim } from './nominatim'
import { fetchOverpass, OVERPASS_SERVERS, type Pharmacy } from './overpass'

export type Source = (at: LatLon, radiusM: number, signal: AbortSignal) => Promise<Pharmacy[]>

/** Nominatim first (it's the most reliable), then the Overpass servers. */
export const SOURCES: Source[] = [
  fetchNominatim,
  ...OVERPASS_SERVERS.map((url): Source => (at, r, signal) => fetchOverpass(url, at, r, signal)),
]

const PER_SOURCE_TIMEOUT_MS = 10_000
/** If a source hasn't answered by then, ask the next one too and take whichever answers first. */
const HEDGE_AFTER_MS = 3_000

/**
 * Tries the sources in order. A source that fails hands over immediately; one that is slow
 * gets company after 3 s. The first good answer wins and everything else is cancelled,
 * so a struggling free service costs seconds instead of a long hang.
 */
export async function findPharmacies(
  at: LatLon,
  radiusM: number,
  signal?: AbortSignal,
  sources: Source[] = SOURCES,
): Promise<Pharmacy[]> {
  const done = new AbortController()
  const stop = () => done.abort()
  signal?.addEventListener('abort', stop, { once: true })
  let hedgeTimer: ReturnType<typeof setTimeout> | undefined

  try {
    return await new Promise<Pharmacy[]>((resolve, reject) => {
      let started = 0
      let failed = 0
      let lastError: unknown

      const startNext = () => {
        clearTimeout(hedgeTimer)
        if (started >= sources.length) return
        const source = sources[started++]
        source(at, radiusM, AbortSignal.any([done.signal, AbortSignal.timeout(PER_SOURCE_TIMEOUT_MS)])).then(
          resolve,
          (err) => {
            failed += 1
            lastError = err
            if (failed === sources.length) {
              reject(lastError instanceof Error ? lastError : new Error('Map data unavailable'))
            } else if (failed === started) {
              startNext() // nothing else in flight, so don't wait
            }
          },
        )
        hedgeTimer = setTimeout(startNext, HEDGE_AFTER_MS)
      }

      startNext()
    })
  } finally {
    clearTimeout(hedgeTimer)
    stop() // cancel whatever is still running
    signal?.removeEventListener('abort', stop)
  }
}
