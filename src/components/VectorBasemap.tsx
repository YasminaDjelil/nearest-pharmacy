import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import type * as L from 'leaflet'
import 'maplibre-gl/dist/maplibre-gl.css'

/**
 * OpenFreeMap: open-source (MIT) vector tiles from OpenStreetMap data.
 * No API key, no registration, no cookies. Drawn by MapLibre GL inside the Leaflet map.
 */
const STYLES = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  // Fiord: a slate blue-grey dark style, softer than the near-black 'dark' style
  dark: 'https://tiles.openfreemap.org/styles/fiord',
}

const ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> ' +
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'

export function VectorBasemap({ dark }: { dark: boolean }) {
  const map = useMap()
  const layer = useRef<L.MaplibreGL | null>(null)
  const styleUrl = dark ? STYLES.dark : STYLES.light

  // Create the layer once. MapLibre is large, so it loads in its own chunk after the page.
  useEffect(() => {
    let cancelled = false
    Promise.all([
      import('maplibre-gl'),
      import('@maplibre/maplibre-gl-leaflet'),
      // MapLibre parses tiles in a web worker; with Vite its URL must be registered explicitly,
      // otherwise the map stays blank.
      import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
    ]).then(([maplibre, bridge, worker]) => {
      if (cancelled) return
      maplibre.setWorkerUrl(worker.default)
      const created = bridge.maplibreGL({ style: styleUrl, attribution: ATTRIBUTION } as L.LeafletMaplibreGLOptions)
      created.addTo(map)
      map.attributionControl?.addAttribution(ATTRIBUTION) // required credit for the map data
      layer.current = created
    })
    return () => {
      cancelled = true
      map.attributionControl?.removeAttribution(ATTRIBUTION)
      layer.current?.remove()
      layer.current = null
    }
    // styleUrl changes are handled below without recreating the layer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map])

  // Switch style when the system theme changes.
  useEffect(() => {
    layer.current?.getMaplibreMap().setStyle(styleUrl)
  }, [styleUrl])

  return null
}
