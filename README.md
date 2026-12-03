# Lesvos burn scars

Mapping burned areas on Lesvos, Greece, from Sentinel-2 satellite imagery using the
dNBR (differenced Normalized Burn Ratio) index.

First case study: the July 2022 Vatera / Vrisa fire, checked against the Copernicus
Emergency Management Service map EMSR607.

## Setup

```
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
```

## Data (not in the repo)

- Sentinel-2 L2A bands B08 and B12, exported from the Copernicus Browser as 32-bit
  float TIFF at 10 m in UTM 35N (EPSG:32635), into `data/sentinel2/<YYYY-MM-DD>/`.
  Vatera pair: 2022-07-21 (before) and 2022-07-29 (after).
- Copernicus EMS EMSR607 delineation vector package, unzipped into `data/reference/`.

## Status

Single-fire pipeline works (`vatera_2022.ipynb`). Next: fetch imagery with STAC and
scale up to the whole island and several years.

This is a learning project, not an emergency or warning system.
