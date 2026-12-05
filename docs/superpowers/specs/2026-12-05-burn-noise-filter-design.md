# Island-wide burn maps: separating fires from summer drying

## Why
The island-wide summer burn maps (clearest image 1-20 Jun vs 20 Sep-10 Oct, dNBR > 0.1)
mark 5,000-26,000 ha a year as burned, while EFFIS reports 0-113 ha of summer fires in
most years. The extra area is seasonal drying (grass browning, harvested fields).

The maps have two users:
- people browsing the web map with a year slider (step 9);
- the later fire-risk model.

## Decided
- **Model labels come from EFFIS**, not from our maps (user's choice). Our maps are the
  visual layer at 10 m and the learning exercise; they must show big summer fires
  correctly, not catch every fire.
- Summer window only (decided earlier, see CLAUDE.md).

## Approaches
- **A. Core + edges (chosen, my call; the user handed over the method).** Keep a blob
  of dNBR > 0.1 only if it contains a strong core (dNBR > 0.27) of at least 30 ha.
  Tuned on 2022/2023: 2022 = 2,173 ha (2,062 inside EFFIS's 2,605, 111 outside);
  2023 = 311 ha (EFFIS: 3 ha).
- B. Higher threshold + bigger blobs (0.2, 10 ha): loses a third of Vatera
  (1,666 ha) and leaves 1,706 ha of noise in 2023. Rejected.
- C. Keep our pixels only inside EFFIS outlines: almost no noise, but it can never show
  what EFFIS missed, and it stops being our own detector. Rejected.

## Fair test (pass mark set before looking)
Run A on the untouched years 2018, 2019, 2020, 2021 and 2024 and compare with EFFIS summer
fires (Jun-Sep):
1. Less than 500 ha outside EFFIS fires in each year.
2. The Petra fire (17 Aug 2020, EFFIS 70 ha) is detected.
If it fails, report where, adjust, and say what changed.

## Non-goals
- Small fires (strong core < 30 ha) and light burns (never above 0.27): left to EFFIS.
- Autumn pasture burns: out of scope (see CLAUDE.md).

## Left to the builder
- Code lives inside `burned_area_stac` in `lesvos_scale_up.ipynb`; the thresholds
  (0.1, 0.27, 30 ha) become function parameters.
- The comparison rasterizes EFFIS polygons onto the island grid (UTM 35N, 10 m).
