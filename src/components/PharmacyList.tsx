import type React from 'react'
import { formatDistance } from '../lib/geo'
import { displayName } from '../lib/overpass'
import type { RankedPharmacy } from '../lib/rank'
import { StatusBadge } from './StatusBadge'

interface Props {
  items: RankedPharmacy[]
  selectedId?: string
  onSelect: (id: string) => void
}

export function PharmacyList({ items, selectedId, onSelect }: Props) {
  return (
    <section className="list" aria-labelledby="list-title">
      <h2 id="list-title" className="list__title">
        Nearby <span className="list__count">{items.length}</span>
      </h2>
      <ul>
        {items.map((p, i) => (
          <li key={p.id} style={{ '--i': Math.min(i, 8) } as React.CSSProperties}>
            <button
              type="button"
              className="row"
              aria-current={p.id === selectedId ? 'true' : undefined}
              onClick={() => onSelect(p.id)}
            >
              <span className="row__main">
                <span className="row__name">{displayName(p)}</span>
                {p.street && <span className="row__street">{p.street}</span>}
                <StatusBadge status={p.status} size="sm" />
              </span>
              <span className="row__dist">{formatDistance(p.distance)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
