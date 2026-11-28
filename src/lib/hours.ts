import opening_hours from 'opening_hours'
import type { OpenStatus } from './status'

export type { OpenStatus } from './status'

/**
 * Reads an OpenStreetMap `opening_hours` value (e.g. "Mo-Fr 08:00-20:00; Sa 10:00-16:00").
 * Anything missing or unparseable is reported as unknown rather than guessed.
 */
export function openStatus(raw: string | undefined, now: Date = new Date()): OpenStatus {
  if (!raw) return { kind: 'unknown' }
  try {
    const oh = new opening_hours(raw, null, 0)
    if (oh.getUnknown(now)) return { kind: 'unknown' }
    const next = oh.getNextChange(now) ?? undefined
    return oh.getState(now) ? { kind: 'open', closesAt: next } : { kind: 'closed', opensAt: next }
  } catch {
    return { kind: 'unknown' }
  }
}

