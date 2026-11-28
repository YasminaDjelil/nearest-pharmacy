import { useEffect, useState } from 'react'
import { Details } from './components/Details'
import { Intro } from './components/Intro'
import { PharmacyList } from './components/PharmacyList'
import { PharmacyMap } from './components/PharmacyMap'
import { usePharmacies } from './lib/usePharmacies'
import { useRoute } from './lib/useRoute'

const MAX_LISTED = 15

export default function App() {
  const { state, search } = usePharmacies()
  const [selectedId, setSelectedId] = useState<string>()

  const found = state.phase === 'found' ? state : null
  const featured = found?.ranking.featured

  // A fresh search always starts on the recommended pharmacy.
  useEffect(() => setSelectedId(featured?.id), [featured?.id])

  const items = found?.ranking.all.slice(0, MAX_LISTED) ?? []
  const selected = items.find((p) => p.id === selectedId) ?? featured
  const here = state.phase === 'found' || state.phase === 'searching' || state.phase === 'none' ? state.here : undefined
  const isFeatured = selected?.id === featured?.id
  const route = useRoute(found?.here, selected)
  const role = !isFeatured ? 'selected' : featured?.status.kind === 'open' ? 'nearest-open' : 'nearest'

  return (
    <div className="app">
      <header className="bar">
        <span className="brand">
          <svg className="brand__mark" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M7.5 2h5v5.5H18v5h-5.5V18h-5v-5.5H2v-5h5.5z" />
          </svg>
          Nearest pharmacy
        </span>
        {found && (
          <button type="button" className="button button--ghost" onClick={search}>
            Search again
          </button>
        )}
      </header>

      <div className="layout">
        <main className="panel">
          {found && selected ? (
            <>
              <Details
                key={selected.id}
                pharmacy={selected}
                role={role}
                here={found.here}
                route={route}
                closerButClosed={isFeatured ? found.ranking.closerButClosed : undefined}
                onSelect={setSelectedId}
              />
              <PharmacyList items={items} selectedId={selected.id} onSelect={setSelectedId} />
            </>
          ) : (
            <Intro state={state} onSearch={search} />
          )}
          <footer className="foot">
            Data from OpenStreetMap contributors. Opening hours may be out of date; holidays aren’t taken into
            account.
          </footer>
        </main>

        <div className="mapcol">
          <PharmacyMap
            here={here}
            items={items}
            selected={selected}
            route={route.status === 'ready' ? route.route : undefined}
            onSelect={setSelectedId}
          />
        </div>
      </div>
    </div>
  )
}
