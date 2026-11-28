import type { SearchState } from '../lib/usePharmacies'

const ERRORS = {
  denied: {
    title: 'Location access is blocked',
    body: 'Allow location for this site in your browser’s address bar or settings, then try again.',
  },
  'no-location': {
    title: 'Location unavailable',
    body: 'Your device couldn’t determine where you are. Check that location services are on, then try again.',
  },
  unsupported: {
    title: 'Location isn’t supported',
    body: 'This browser can’t share your location. Use a current version of Firefox, Chrome or Safari.',
  },
  network: {
    title: 'Pharmacy data unavailable',
    body: 'The OpenStreetMap services didn’t respond. Try again in a minute.',
  },
} as const

export function Intro({ state, onSearch }: { state: SearchState; onSearch: () => void }) {
  const busy = state.phase === 'locating' || state.phase === 'searching'
  const error = state.phase === 'error' ? state : null

  return (
    <section className="intro" aria-labelledby="intro-title" aria-busy={busy}>
      <h1 id="intro-title" className="intro__title">Find the nearest pharmacy</h1>
      <p className="intro__lede">See the pharmacies closest to you and whether they’re open right now.</p>

      {error && (
        <div className="alert" role="alert">
          <p className="alert__title">{ERRORS[error.reason].title}</p>
          <p>{ERRORS[error.reason].body}</p>
          {error.detail && <p className="alert__detail">Details: {error.detail}</p>}
        </div>
      )}

      {state.phase === 'none' && (
        <div className="alert alert--info" role="status">
          <p className="alert__title">No pharmacies found within 30 km</p>
          <p>OpenStreetMap has no pharmacies listed near you.</p>
        </div>
      )}

      <button type="button" className="button button--primary" onClick={onSearch} disabled={busy}>
        {busy && <span className="spinner" aria-hidden="true" />}
        {state.phase === 'locating'
          ? 'Getting your location…'
          : state.phase === 'searching'
            ? 'Searching nearby…'
            : error || state.phase === 'none'
              ? 'Try again'
              : 'Use my location'}
      </button>
      <p className="intro__note" role="status">
        Your location is only used for this search and isn’t saved.
      </p>
    </section>
  )
}
