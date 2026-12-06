# Web map with a year slider

## Why
A public page where anyone can explore Lesvos's fire history year by year, and later
see where fires could happen. The project will be open source.

## Decided (with the user)
- Online for anyone, from a link. The user updates it once a year after summer;
  self-updating is a nice-to-have.
- Shows all fires: our own Sentinel-2 burn maps (big summer fires, 10 m) AND EFFIS
  outlines (all mapped fires, incl. autumn burns), each switchable on/off.
- A future "possible fires" risk layer, added later without rebuilding the page,
  marked experimental until validated (CLAUDE.md caveat).
- The repo goes public; the site lives in the same repo.

## Approaches
- **A. Static Leaflet page on GitHub Pages (chosen).** Year slider over one transparent
  PNG per year; EFFIS fetched live in the browser (EFFIS WFS sends
  `Access-Control-Allow-Origin: *`, checked 2026-12-06), so that layer updates itself.
  Risk model runs offline in Python and publishes a picture, like the burn maps.
- B. Streamlit app: free servers sleep (slow to open), heavy for a slider over 9
  pictures, auto-update no easier. Rejected.
- C. Folium: no proper image time slider, so the slider would be hand-written anyway.
  Rejected.

## Design
- `docs/` stays for design notes; the site goes in `site/`: `index.html`, a small JS
  file, and `site/layers/burned_<year>.png` + `site/layers/bounds.json`.
- A notebook cell exports each `data/outputs/burn_maps/burned_<year>.tif` to a PNG
  reprojected to EPSG:4326 (red where burned, transparent elsewhere) plus its
  lon/lat bounds, so Leaflet can place it with `L.imageOverlay`.
- Page: OpenStreetMap base map centred on Lesvos; slider 2018-2026; checkboxes for
  "Detected burned areas (Sentinel-2)" and "EFFIS fires"; EFFIS polygons filtered to
  the slider's year, popup with date and hectares; a legend.
- Colours (user agreed): our detection = red fill; EFFIS = orange outline with a light
  see-through orange fill. EFFIS is the main "all fires" layer; ours is the detailed
  detection layer (user chose to keep both over EFFIS-only); a visible note that this is a
  learning project, not an emergency or warning system, and what each layer misses
  (ours: small/light/autumn fires).
- Hosting: GitHub Pages from the `main` branch via a Pages workflow or the `site/`
  folder (builder's choice).

## Non-goals (for now)
- The risk layer itself (step 10), and automatic yearly updates (GitHub Action) — the
  page must make both easy to add later, nothing more.
- Running any model in the browser.

## Before going public
- Check the repo for anything not meant to be public (none expected: data/ is
  ignored; EMS/EFFIS/Sentinel-2 are open Copernicus data). Add a licence and credit
  Copernicus/EFFIS/ESA on the page.
