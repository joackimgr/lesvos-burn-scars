# Lesvos burn scars

Mapping burned areas on Lesvos, Greece, from Sentinel-2 satellite imagery.

**Live map:** https://joackimgr.github.io/lesvos-burn-scars/ — move through the years
2018-2026 and compare our detected burned areas with the fires mapped by EFFIS.

This is a learning project, not an emergency or warning system.

## What the map shows

- **Red: burned areas we detected.** For each summer, the clearest Sentinel-2 image of
  1-20 June is compared with the clearest of 20 September-10 October using the dNBR
  index (change in Normalized Burn Ratio). An area counts as burned only if it contains a
  strongly burned core of at least 30 ha that had vegetation in June. This shows big
  summer fires at 10 m detail and misses small fires, light grass fires and autumn burns.
- **Orange: fires mapped by EFFIS** (European Forest Fire Information System), loaded
  live from EFFIS for the selected year, including small and autumn fires.

## How it was built

- `vatera_2022.ipynb`: the July 2022 Vatera fire, checked against the Copernicus EMS map
  EMSR607.
- `lesvos_scale_up.ipynb`: Sentinel-2 via STAC (Earth Search), the whole island for every
  summer, the noise filter, a test against EFFIS on unseen years, and the export of the
  web map layers.
- `site/`: the web map (Leaflet), published with GitHub Pages.
- `docs/superpowers/`: design notes and plans.

## Setup

```
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
```

The notebooks read Sentinel-2 directly from Earth Search. The Vatera notebook also needs
a Copernicus Browser export and the EMSR607 vector package in `data/` (not in the repo).

## Data credits

Contains modified Copernicus Sentinel-2 data. Fire perimeters: EFFIS, European Commission
Joint Research Centre. Vatera reference: Copernicus Emergency Management Service, EMSR607.
Base map: OpenStreetMap contributors.
