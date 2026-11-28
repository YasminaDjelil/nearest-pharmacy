import { useEffect, useState } from 'react'
import { CircleMarker, MapContainer, Polyline, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import type { LatLon } from '../lib/geo'
import { displayName } from '../lib/overpass'
import { VectorBasemap } from './VectorBasemap'
import type { RankedPharmacy } from '../lib/rank'
import type { WalkingRoute } from '../lib/route'

interface Props {
  here?: LatLon
  items: RankedPharmacy[]
  selected?: RankedPharmacy
  route?: WalkingRoute
  onSelect: (id: string) => void
}

const FINLAND: [number, number] = [64.9, 26.0]

/** Keeps you, the selected pharmacy and the route between you in view. */
function Frame({ here, selected, route }: { here?: LatLon; selected?: LatLon; route?: WalkingRoute }) {
  const map = useMap()
  useEffect(() => {
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (route && route.path.length > 1) {
      map.flyToBounds(route.path, { padding: [56, 56], maxZoom: 17, animate, duration: 0.7 })
    } else if (here && selected) {
      map.flyToBounds(
        [
          [here.lat, here.lon],
          [selected.lat, selected.lon],
        ],
        { padding: [56, 56], maxZoom: 16, animate, duration: 0.7 },
      )
    } else if (here) {
      map.flyTo([here.lat, here.lon], 14, { animate, duration: 0.7 })
    }
  }, [map, here?.lat, here?.lon, selected?.lat, selected?.lon, here, selected, route])
  return null
}

/** Leaflet draws with SVG attributes, so read the theme colours from CSS. */
function palette() {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  return { brand: v('--brand'), closed: v('--muted'), paper: v('--paper'), ink: v('--ink') }
}

function usePrefersDark() {
  const query = '(prefers-color-scheme: dark)'
  const [dark, setDark] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setDark(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return dark
}

export function PharmacyMap({ here, items, selected, route, onSelect }: Props) {
  const dark = usePrefersDark()
  // re-read colours when the theme flips
  void dark // the theme hook re-renders this component so colours are re-read
  const c = palette()
  return (
    <MapContainer className="map" center={FINLAND} zoom={5} scrollWheelZoom aria-label="Map of nearby pharmacies">
      <VectorBasemap dark={dark} />
      {route && (
        <>
          <Polyline positions={route.path} pathOptions={{ color: c.paper, weight: 8, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }} />
          <Polyline
            positions={route.path}
            pathOptions={{ className: 'route', color: c.brand, weight: 4.5, opacity: 1, lineCap: 'round', lineJoin: 'round' }}
          />
        </>
      )}
      {items.map((p) => {
        const isSel = p.id === selected?.id
        // keyed on selection so the marker is recreated and its pop animation replays
        return (
          <CircleMarker
            key={`${p.id}-${isSel}`}
            center={[p.lat, p.lon]}
            radius={isSel ? 10 : 6}
            pathOptions={{
              className: isSel ? 'pin pin--selected' : 'pin',
              color: c.paper,
              weight: isSel ? 3 : 2,
              fillColor: p.status.kind === 'closed' ? c.closed : c.brand,
              fillOpacity: 1,
            }}
            eventHandlers={{ click: () => onSelect(p.id) }}
          >
            <Tooltip direction="top" offset={[0, -8]}>{displayName(p)}</Tooltip>
          </CircleMarker>
        )
      })}
      {here && (
        <CircleMarker center={[here.lat, here.lon]} radius={7} pathOptions={{ className: 'pin pin--you', color: c.paper, weight: 3, fillColor: c.ink, fillOpacity: 1 }}>
          <Tooltip direction="top" offset={[0, -8]}>Your location</Tooltip>
        </CircleMarker>
      )}
      <Frame here={here} selected={selected} route={route} />
    </MapContainer>
  )
}
