# Nearest pharmacy

Finds the closest pharmacy, tells you if it's open, and shows the walking route.

Live: https://yasminadjelil.github.io/nearest-pharmacy/

## Features

- Nearest open pharmacy first, with a note if a closer one is closed
- Today's hours, plus a warning when it's about to close
- Walking route on the map, or open the directions in Google Maps
- Light and dark mode

## Stack

React, TypeScript, Vite, Leaflet, MapLibre. Tests with Vitest. Deployed to GitHub Pages with GitHub Actions.

Everything is open data with no API keys: pharmacies from OpenStreetMap (Nominatim, with Overpass as a fallback), map tiles from OpenFreeMap, walking routes from the FOSSGIS OSRM server.

## Run locally

Needs Node 20.19 or newer.

```bash
npm install
npm run dev
npm test
```

## Limitations

- Opening hours come from OpenStreetMap and can be missing or out of date. Public holidays aren't handled.
- If the routing server doesn't answer, walking time falls back to an estimate.
