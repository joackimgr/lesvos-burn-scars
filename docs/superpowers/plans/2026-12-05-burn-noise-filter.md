# Burn noise filter (core + edges) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **In this project the user writes the cells themselves, one small cell at a time, with
> Claude guiding and reviewing (CLAUDE.md: "guide, don't solve").**

**Goal:** Stop seasonal drying from showing up as fire in the island-wide summer burn maps,
and prove it on years not used for tuning.

**Architecture:** `burned_area_stac` keeps a dNBR > 0.1 blob only if it contains a
dNBR > 0.27 core of at least 30 ha. EFFIS summer polygons are rasterized onto the same
island grid and used as the answer key.

**Tech Stack:** numpy, scipy.ndimage, rasterio (rasterize), geopandas, Jupyter.

**Spec:** `docs/superpowers/specs/2026-12-05-burn-noise-filter-design.md`

## Global Constraints

- Work in `lesvos_scale_up.ipynb`; no new notebook. Do not modify files in `data/`.
- Island box (UTM 35N, EPSG:32635): `(399960, 4311286, 469864, 4361819)`, 10 m pixels,
  tile 35SMD only.
- Summer pair: clearest image 1-20 Jun vs 20 Sep-10 Oct (with the no-data < 5% filter).
- Values: weak threshold 0.1, core threshold 0.27, minimum core 30 ha (3,000 pixels).
- Pass mark (fixed before testing): < 500 ha outside EFFIS in each of 2018, 2019, 2020,
  2021, 2024, and the Petra fire (17 Aug 2020, EFFIS 70 ha) detected.
- Conventional commit messages.

## Review Focus

- A year with no strong core at all: the function must return 0 ha and an all-False mask,
  not crash. Covered by the Task 3 loop (most quiet years).
- NaN dNBR (0/0 on no-data pixels): must count as not burned. `NaN > x` is False; no extra code.
- EFFIS polygons that fall in Turkey or the sea: filtered by `COUNTRY == "EL"` already.
- Tuning leak: 2022 and 2023 must not be counted in the pass mark (they were used to pick
  the values).

---

### Task 1: Core + edges rule in `burned_area_stac`

**Files:** Modify `lesvos_scale_up.ipynb`, the `burned_area_stac` cell.

**Interfaces:**
- Produces: `burned_area_stac(before, after, bounds, threshold=0.1, core_threshold=0.27,
  min_core_ha=30) -> (hectares: float, burned: bool ndarray)`

- [ ] **Step 1:** Replace the old 1 ha blob filter with the two-part rule: label strong
  pixels, keep cores >= `min_core_ha * 100` pixels; label weak pixels, keep the blob
  numbers found under core pixels (`np.unique(blobs[core])`).
- [ ] **Step 2 (check):** Run the island 2022 summer pair.
  Expected: about 2,173 ha. Then 2023: about 311 ha.
- [ ] **Step 3:** Commit: `feat: keep only burn blobs with a strong core`

### Task 2: EFFIS answer key on the island grid

**Interfaces:**
- Consumes: `effis` GeoDataFrame (Greece only, `AREA_HA` as float) from the EFFIS cell.
- Produces: `effis_mask(year) -> bool ndarray`, same shape as the island `burned` maps,
  True inside EFFIS summer (Jun-Sep) fires of that year.

- [ ] **Step 1:** Reproject with `effis.to_crs(32635)`, filter year and months 6-9,
  `rasterize(..., out_shape=maps[2022].shape, transform=from_origin(399960, 4361820, 10, 10))`.
- [ ] **Step 2 (check):** `effis_mask(2022).sum() / 100` gives about 2,605 ha;
  `effis_mask(2018).sum()` gives 0.
- [ ] **Step 3:** Commit: `feat: rasterize EFFIS summer fires onto the island grid`

### Task 3: Fair test on untouched years

**Interfaces:** Consumes Task 1 and Task 2.

- [ ] **Step 1:** Loop over 2018, 2019, 2020, 2021, 2024. Per year print: ours (ha),
  EFFIS (ha), inside EFFIS (ha), outside EFFIS (ha). Keep maps in `maps[year]`.
- [ ] **Step 2:** Petra check: overlap of `maps[2020]` with the Petra polygon alone
  (`FIREDATE` 2020-08-17) is > 0 pixels.
- [ ] **Step 3 (verdict):** Pass if every year's "outside" < 500 ha and Petra overlap > 0.
  If not, report which year and where (plot), and decide the change with the user.
- [ ] **Step 4:** Record the verdict and per-year numbers in CLAUDE.md; commit:
  `docs: record core+edges validation against EFFIS`
