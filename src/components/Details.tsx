import { compassDirection, formatDistance, walkingMinutes, type LatLon } from '../lib/geo'
import { googleMapsUrl } from '../lib/route'
import type { RouteState } from '../lib/useRoute'
import { displayName } from '../lib/overpass'
import type { RankedPharmacy } from '../lib/rank'
import { Arrow } from './Arrow'
import { StatusBadge } from './StatusBadge'

interface Props {
  pharmacy: RankedPharmacy
  role: 'nearest-open' | 'nearest' | 'selected'
  closerButClosed?: RankedPharmacy
  here: LatLon
  route: RouteState
  onSelect: (id: string) => void
}

const ROLE_LABEL = {
  'nearest-open': 'Nearest open pharmacy',
  nearest: 'Nearest pharmacy',
  selected: 'Selected pharmacy',
}

function Walking({ route, straight }: { route: RouteState; straight: number }) {
  if (route.status === 'ready') {
    return (
      <dd className="fact__big">
        {Math.max(1, Math.round(route.route.seconds / 60))} min
        <span className="fact__sub">{formatDistance(route.route.meters)} by foot</span>
      </dd>
    )
  }
  return (
    <dd className="fact__big">
      {walkingMinutes(straight)} min
      <span className="fact__sub">{route.status === 'loading' ? 'finding route…' : 'estimated'}</span>
    </dd>
  )
}

export function Details({ pharmacy: p, role, closerButClosed, here, route, onSelect }: Props) {
  return (
    <section className="details" aria-labelledby="details-title">
      <p className="details__role">{ROLE_LABEL[role]}</p>
      <h1 id="details-title" className="details__name">{displayName(p)}</h1>
      <StatusBadge status={p.status} />

      <dl className="facts">
        <div className="fact">
          <dt>Distance</dt>
          <dd className="fact__big">
            <Arrow bearing={p.bearing} />
            {formatDistance(p.distance)}
            <span className="fact__sub">{compassDirection(p.bearing)}</span>
          </dd>
        </div>
        <div className="fact">
          <dt>Walking</dt>
          <Walking route={route} straight={p.distance} />
        </div>
        {p.street && (
          <div className="fact fact--wide">
            <dt>Address</dt>
            <dd>{p.street}</dd>
          </div>
        )}
        {p.openingHours && (
          <div className="fact fact--wide">
            <dt>Listed hours</dt>
            <dd className="fact__mono">{p.openingHours}</dd>
          </div>
        )}
      </dl>

      <div className="actions">
        <a className="button button--primary" href={googleMapsUrl(here, p)} target="_blank" rel="noopener">
          Directions in Google Maps
          <svg className="button__icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M6 3h7v7M13 3 4 12" />
          </svg>
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
        {p.phone && (
          <a className="button button--secondary" href={`tel:${p.phone.replace(/\s/g, '')}`}>
            Call {p.phone}
          </a>
        )}
      </div>

      {route.status === 'ready' && <p className="hint">The walking route is shown on the map.</p>}
      {route.status === 'failed' && (
        <p className="hint">Couldn’t draw a walking route here. Google Maps can still guide you.</p>
      )}

      {p.status.kind === 'unknown' && (
        <p className="hint">Opening hours aren’t listed. {p.phone ? 'Call to check before you go.' : 'Check before you go.'}</p>
      )}

      {closerButClosed && (
        <p className="hint">
          <button type="button" className="textlink" onClick={() => onSelect(closerButClosed.id)}>
            {displayName(closerButClosed)}
          </button>{' '}
          is closer ({formatDistance(closerButClosed.distance)}) but closed now.
        </p>
      )}
    </section>
  )
}
