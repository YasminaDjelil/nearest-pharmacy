import { bearingDegrees, distanceMeters, type LatLon } from './geo'
import { openStatus } from './hours'
import type { OpenStatus } from './status'
import type { Pharmacy } from './overpass'

export interface RankedPharmacy extends Pharmacy {
  distance: number
  bearing: number
  status: OpenStatus
}

export interface Ranking {
  /** The pharmacy to send the person to: the nearest one that's open, else the nearest one. */
  featured: RankedPharmacy
  /** A pharmacy closer than `featured` that is closed right now, worth mentioning. */
  closerButClosed?: RankedPharmacy
  /** Everyone, nearest first. */
  all: RankedPharmacy[]
}

export function rank(from: LatLon, list: Pharmacy[], now: Date = new Date()): Ranking | null {
  if (list.length === 0) return null
  const all = list
    .map((p) => ({
      ...p,
      distance: distanceMeters(from, p),
      bearing: bearingDegrees(from, p),
      status: openStatus(p.openingHours, now),
    }))
    .sort((a, b) => a.distance - b.distance)

  const nearest = all[0]
  const nearestOpen = all.find((p) => p.status.kind === 'open')
  // Only detour to an open pharmacy if it isn't absurdly further away.
  const featured =
    nearestOpen && nearest.status.kind === 'closed' && nearestOpen.distance <= nearest.distance + 5000
      ? nearestOpen
      : nearest

  return {
    featured,
    closerButClosed: featured !== nearest && nearest.status.kind === 'closed' ? nearest : undefined,
    all,
  }
}
