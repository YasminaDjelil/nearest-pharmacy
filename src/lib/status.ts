/** Presentation of opening status. Kept separate from the (large) parser so the UI can load without it. */
export type OpenStatus =
  | { kind: 'open'; closesAt?: Date }
  | { kind: 'closed'; opensAt?: Date }
  | { kind: 'unknown' }

function clock(d: Date, now: Date): string {
  const midnight = d.getHours() === 0 && d.getMinutes() === 0
  const dayBefore = new Date(d.getTime() - 60_000)
  if (midnight && dayBefore.toDateString() === now.toDateString()) return 'midnight'
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) return time
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  if (d.toDateString() === tomorrow.toDateString()) return `tomorrow ${time}`
  return `${d.toLocaleDateString([], { weekday: 'long' })} ${time}`
}

export function describeStatus(s: OpenStatus, now: Date = new Date()): string {
  switch (s.kind) {
    case 'open':
      return s.closesAt ? `Open until ${clock(s.closesAt, now)}` : 'Open now'
    case 'closed':
      return s.opensAt ? `Closed, opens ${clock(s.opensAt, now)}` : 'Closed'
    default:
      return 'Opening hours not listed'
  }
}

/** True when an open pharmacy closes within the given window. */
export function closingSoon(s: OpenStatus, now: Date = new Date(), withinMin = 30): boolean {
  return s.kind === 'open' && !!s.closesAt && s.closesAt.getTime() - now.getTime() <= withinMin * 60_000
}
