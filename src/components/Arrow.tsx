/** Small direction arrow. North is up, matching the map. */
export function Arrow({ bearing }: { bearing: number }) {
  return (
    <svg className="arrow" viewBox="0 0 24 24" aria-hidden="true" style={{ transform: `rotate(${bearing}deg)` }}>
      <path d="M12 3 L19 13 H14.5 V21 H9.5 V13 H5 Z" />
    </svg>
  )
}
