# Lesvos wildfire / burn-scar mapping — learning project

## What this project is
A personal AI/ML engineering project: map burned areas on Lesvos, Greece (my home
island) from Sentinel-2 satellite imagery, then build towards a whole-island map
(burn history by year, with a year slider) and later a fire-risk layer.

Final vision (build in this order):
1. One fire, done carefully, checked against a reference map.
2. A reusable function: burned area between two dates for a given box.
3. Run it island-wide for every summer from 2017 onward (cloud filtering matters).
4. Merge into yearly layers on one web map with a year slider.
5. Fire-risk layer using terrain, vegetation and weather; later ML.

## How I want you to work with me (IMPORTANT)
This is a learning project. I want to understand every step, so:
- **Guide, don't solve.** Do not write finished solutions unless I explicitly ask
  ("write it for me" / "show me the code").
- Give hints, the name of the right function or library, and a small pattern
  (2-5 lines) rather than a whole script.
- When I paste an error, explain what it means and point to the cause before
  giving a fix.
- Before each new step, say in one or two sentences what it is for and what I
  should expect to see.
- After I write code, review it: what works, what is risky, what I could simplify.
  Be honest about mistakes.
- Use plain language. Explain remote-sensing terms the first time they appear
  (band, reflectance, NBR, dNBR, tile, cloud mask, CRS, resampling).
- Keep steps small; each should produce something I can look at (a number, a plot).
- If a concept is not landing, use an analogy or a tiny by-hand example
  (e.g. a 3x3 grid of pixel values) before more code.

## My background
Final-year student with ML/AI engineering experience (Python, RAG, LLM apps).
New to remote sensing and GIS, so explain those from scratch.

## Environment
- Editor: VS Code with Jupyter notebooks and the Claude Code extension.
- OS: Windows (sometimes Mac). Python virtual environment in `.venv`:
  - create: `python -m venv .venv`
  - activate (Windows): `.venv\Scripts\activate`
  - activate (Mac/Linux): `source .venv/bin/activate`
  - If PowerShell blocks activation: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`
- Packages: jupyter, rasterio, numpy, matplotlib. Later: pystac-client (searching
  Sentinel-2 in Python), geopandas, scikit-learn.
- Do not modify original files in `data/`; work on copies.

## Case study: July 2022 Vatera / Vrisa fire (southwest Lesvos)
- Fire started 23 July 2022. It burned pine forest, shrubland and cultivated fields.
- Reference ("answer key"): Copernicus Emergency Management Service activation
  EMSR607 (emergency.copernicus.eu/mapping/list-of-components/EMSR607).
- Reported burned area differs by source: ESA's Sentinel-2 image showed a burn scar
  of about 1,700 ha, while some Greek press reports gave far larger early figures.
  Use the Copernicus EMS map as the reference, not the press numbers.
  (ESA's ~1,700 ha turned out to be too low; see results below.)

### Results so far (Vatera 2022)
- Image pair: before 21 Jul 2022, after 29 Jul 2022 (Sentinel-2 L2A, B08 + B12,
  10 m, UTM 35N / EPSG:32635, 734 x 725 px). No SCL; scenes checked by eye.
  Files in `data/sentinel2/2022-07-21/` and `data/sentinel2/2022-07-29/`.
- Pixels are ~10.08 x 10.18 m (browser export), not exactly 10 m: always take the
  pixel size from `src.res`. Zeros are no-data (edge frame, dark sea) -> NaN.
- Reference: EMS EMSR607 delineation `r1_v1`, layer `observedEventA`, in
  `data/reference/`. Total 2,148 ha. Drawn from a SPOT 6/7 image of
  26 Jul 2022 08:31, so it misses a northwest lobe that burned later
  (confirmed visually in the browser). The true total is likely above 2,148 ha.
- Thresholds: dNBR > 0.1 -> 2,336 ha; dNBR > 0.27 -> 1,660 ha. **0.1 is best**
  for this fire.
- Pixel check at 0.1 vs EMS: agree ~2,000 ha (93% of EMS area found),
  extra ~340 ha (mostly the northwest lobe, plus edges and some sea/shoreline),
  missed ~150 ha (mostly small unburned spots inside the EMS outline, edges,
  possibly ground fires under green canopy).
- Sun glint on 29 Jul changes the sea's NBR: a water mask is needed.
- Imagery needed: Sentinel-2 L2A, low cloud (< ~10%), one date shortly BEFORE
  23 July 2022 and one shortly AFTER the fire was out.
- Sentinel-2 comes in ~100 x 100 km tiles; crop to a box around the fire.
  Full tile downloads are ~1 GB, so prefer the Copernicus Browser's area download
  or reading only a window via STAC later.

## STAC notes (step 8, `lesvos_scale_up.ipynb`)
- Catalogue: Earth Search, `https://earth-search.aws.element84.com/v1`, collection
  `sentinel-2-l2a`. Assets: `nir` = B08 (10 m), `swir22` = B12 (20 m), `scl` = SCL (20 m).
- Lesvos spans tiles 35SLD (far west only, lon < ~25.96) and 35SMD (rest; Vatera is here).
- Values are uint16. Reflectance = DN x 0.0001 ONLY. Do NOT also add the -0.1 offset
  listed in `raster:bands`: items have `earthsearch:boa_offset_applied: True`, and a
  pixel-by-pixel check against the browser export confirmed DN x 0.0001 matches.
- Native grid is exactly 10 m, so the Vatera box is 738 x 740 px (not 725 x 734).
- Tile 35SMD alone covers the island (west edge x = 399960 m, about 25.84 E); island box
  in UTM = (399960, 4311286, 469864, 4361819), 6990 x 5053 px, ~2-3 min per year.
- About half of 35SMD passes cover only ~46% of the tile: filter
  `s2:nodata_pixel_percentage < 5` before picking the lowest `eo:cloud_cover`.
- L2A for Lesvos starts autumn 2017 in Earth Search: yearly runs start at 2018.
- Yearly pair: clearest image 1-20 Jun vs clearest 20 Sep-10 Oct; blobs < 100 px (1 ha) dropped.
  Vatera box: 2022 = 2,116 ha, other years 3-40 ha (2023: 215, regrowth in the old scar).
- **Summer window only (decided).** Whole-year pairs failed on 2022: chestnut leaf-fall on
  Mt Olympus and winter grass green-up look burned, and autumn pasture burns on dry grass
  (most EFFIS fires on Lesvos, Oct-Nov, in the west) are barely detected. Out of scope for now.
- Island-wide reference: EFFIS burnt areas via WFS
  (`maps.effis.emergency.copernicus.eu/effis`, layer `ms:modis.ba.poly`, bbox lat-first).
  2022: one summer fire, Vatera 2,607 ha. Island 2022 summer run = 5,123 ha, so ~3,000 ha
  is farmland/grassland noise (mostly west and Kalloni plain).
- **Noise filter (in `burned_area_stac`)**: keep a dNBR > 0.1 blob only if it contains a core
  of >= 30 ha with dNBR > 0.27 AND NBR_before > 0.2 (the core had plants in June; salt pans,
  wetlands and bare ground were the main false fires). Tuned on 2020, 2022-2024.
  Island: 2022 = 2,080 ha (EFFIS 2,605), 2023 = 310 ha. Fair test on unseen 2025/2026:
  0 and 229 ha outside EFFIS (pass mark < 500): PASS. Small/light fires (EFFIS 30-70 ha,
  e.g. Petra 2020) are not detected: by design, the risk model will use EFFIS as labels.
  Unexplained: a ~450 ha patch near 39.34 N 26.28 E (north coast) in 2020 and 2024.
- **Yearly layers saved** (`save_burn_map`): `data/outputs/burn_maps/burned_<year>.tif`,
  2018-2026, uint8 0/1, EPSG:32635, 10 m, top-left (399960, 4361820), LZW, ~730 KB each.
  Hectares: 2018 0, 2019 0, 2020 415, 2021 92, 2022 2,080, 2023 310, 2024 515, 2025 0, 2026 229.
- **Web map (step 9)**: `site/` (Leaflet, vanilla JS, no build), published by GitHub Pages
  via `.github/workflows/pages.yml` at https://joackimgr.github.io/lesvos-burn-scars/ .
  Layers: `site/layers/burned_<year>.png` (EPSG:3857, red 220,20,20 alpha 190) and
  `site/layers/layers.json` (years, lat/lon bounds, hectares), made by the
  "Web map layers" cells in `lesvos_scale_up.ipynb`. EFFIS is fetched live in the browser
  (CORS allowed). Yearly update: rerun the yearly loop + layer cells, commit, push.
  Repo is public (MIT). Design: `docs/superpowers/specs/2026-12-06-web-map-design.md`.
- To fix later: the island box includes part of the Turkish coast (e.g. a red patch near
  Ayvalik in 2020) that also counts in the hectares; mask to Lesvos land.
  (`fire_risk.ipynb` already does this: Lesvos = largest connected land piece of DEM > 0.)

## Fire-risk model (step 9b, `fire_risk.ipynb`)
- Grid: 100 m squares, same top-left as the burn maps, `from_origin(399960, 4361820, 100, 100)`,
  shape (506, 700). Lesvos mask = biggest `ndimage.label` piece of elevation > 0: 165,122 squares.
- Labels: EFFIS fires (Greek only) rasterized per period. Fire is rare: 1.9% of squares burned
  2018-21, 3.6% 2022-26 (Vatera is ~2,600 ha of that).
- Clues (11): elevation + slope (Copernicus DEM GLO-30 on AWS, 4 tiles N38/N39 E025/E026),
  NDVI from the clearest June 2018 35SMD image (before the training fires), land-type shares
  from ESA WorldCover 2020 (trees/shrubs/grass/crops/built; olives count as trees), distance to
  roads, tracks and villages (OpenStreetMap via Overpass; the server sometimes answers 502, rerun).
- Model: `RandomForestClassifier(200, min_samples_leaf=50)`. Grade = AUC on unseen fires.
  Learn 2018-21, test 2022-26: fuel clues only 0.65 (= "grass share" alone); + roads/villages
  **0.69**. Fires on Lesvos are FAR from villages and roads (remote pastures, forest).
  Good on the western pasture fires, blind to forest fires (none before Vatera to learn from).
- Tried and rejected: wider region (Chios, Samos, Ikaria, Lemnos). Train elsewhere / test
  Lesvos = 0.54; random 10 km blocks = 0.56 on Lesvos. Each island burns differently, and
  2018-21 had only one fire >= 300 ha in the whole region (Samos 2021).
- Final model: retrained on all fires 2018-26, but predicts with **June 2026 NDVI**; with 2018
  NDVI the Vatera scar came out as the riskiest place on the island.
- Web layer: `site/layers/risk.png`, classes = top 5/10/20% of places NOT burned 2018-26
  (scores are a ranking, not probabilities), purple. Burned squares are hidden: they are
  already on the map, and the fresh Vatera scar looked risky. (Decided after feedback that
  the map should show places that have not burned yet. Effect is modest: the west still
  dominates, now in the gaps between old fires; repeat burns are 7x likelier: 23% vs 3%.)
  `layers.json` gains `risk_bounds` and `risk_image`. Off by
  default on the map, labelled experimental, no weather. Yearly update: change the June
  date in section 5, rerun the notebook, commit, push.
- Ideas not done: weather/season (dryness, wind), per-year features (NDVI each June instead
  of 2018), calibrated probabilities, a PyTorch CNN (only worth it with far more fires).
- Design and plan: `docs/superpowers/specs/2026-12-05-burn-noise-filter-design.md`,
  `docs/superpowers/plans/2026-12-05-burn-noise-filter.md`.

## Remote-sensing notes
- B8 = near-infrared (10 m), B12 = shortwave-infrared (20 m). Resample to a common grid.
- Healthy vegetation reflects NIR strongly; burned land reflects SWIR strongly.
- NBR = (B8 - B12) / (B8 + B12); dNBR = NBR_before - NBR_after. Burned areas have
  high dNBR. Threshold dNBR into burned / unburned, then measure area in hectares.
- Clouds, cloud shadows, smoke and water can fool the index; check the scene
  classification layer (SCL) in L2A.

## Data
- Sentinel-2 scenes in `data/sentinel2/<YYYY-MM-DD>/`.
- Reference burn map from Copernicus EMS in `data/reference/`.
- Work notebook: `vatera_2022.ipynb` (the whole case study).
- Packages in `.venv` now also include geopandas and scikit-learn.

## Roadmap (we are doing these in order; steps 1-9 done, fire-risk layer v1 is live)
Step 7 result: `burned_area(before_b08, before_b12, after_b08, after_b12, threshold=0.1)`
in `vatera_2022.ipynb` returns (hectares, burned mask); water mask = before B08 < 0.05
or NaN. Vatera: 2,307 ha with the water mask (was 2,336 without).
1. Find and view Sentinel-2 images before/after the fire (Copernicus Browser, false colour).
2. Open the bands with rasterio; inspect shape, CRS, value ranges.
3. Resample B12 to match B8; crop both dates to the same box.
4. Compute NBR for each date, then dNBR; plot it.
5. Threshold into a burn mask; compute burned hectares.
6. Compare with the Copernicus EMS map (overlap, over- and under-detection).
7. Add a cloud/shadow mask; wrap everything in a function.
8. Scale up to the whole island and several years; build yearly layers.
9. Web map with a year slider; then the fire-risk layer (done: experimental, AUC 0.69).

## Known caveats
- This is an informational / learning tool, not an emergency or warning system.
- Burn severity thresholds are not universal; validate against the reference map.
- Do not publish risk predictions as reliable until validated against real events.

## Conventions
- Few notebooks, not one per step: a new notebook only for a clearly new phase
  (e.g. the Vatera case study in one notebook, scaling up in another).
- Keep reusable code in small functions; put plots at the end of each section.
- Brief markdown notes only where useful; no detailed write-ups.
