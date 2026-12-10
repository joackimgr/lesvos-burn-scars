// Lesvos burn history: year slider over our Sentinel-2 burn layers + live EFFIS fires.

const EFFIS_URL =
  "https://maps.effis.emergency.copernicus.eu/effis?service=WFS&version=1.1.0" +
  "&request=GetFeature&typename=ms:modis.ba.poly" +
  "&bbox=38.95,25.83,39.40,26.65,EPSG:4326&outputformat=geojson&srsName=EPSG:4326";

const map = L.map("map", { zoomControl: false });
            L.control.zoom({ position: "topright" }).addTo(map);
            L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
              maxZoom: 18,
              className: "basemap",
              attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            }).addTo(map);
            map.attributionControl.addAttribution(
              "Copernicus Sentinel-2 (modified), EFFIS / JRC");

const yearsEl = document.getElementById("years");
const summaryEl = document.getElementById("year-summary");
const statusEl = document.getElementById("effis-status");
const toggleDetected = document.getElementById("toggle-detected");
const toggleEffis = document.getElementById("toggle-effis");
const toggleRisk = document.getElementById("toggle-risk");

let years = [];
let detectedHa = {};
let effisFires = null;          // array of GeoJSON features, or null until loaded
let currentYear = null;
let burnOverlay = null;
let riskOverlay = null;         // one picture for all years, off until switched on

const effisLayer = L.geoJSON(null, {
  style: {
    color: "#e07a00",
    weight: 2,
    fillColor: "#e07a00",
    fillOpacity: 0.18,
  },
  onEachFeature: (feature, layer) => layer.bindPopup(() => firePopup(feature.properties)),
});

const fmt = (n) => Math.round(n).toLocaleString("en-GB");
const fireYear = (props) => Number(String(props.FIREDATE).slice(0, 4));

// Built with DOM nodes, not HTML strings: the text comes from an outside service.
function firePopup(props) {
  const box = document.createElement("div");
  const date = document.createElement("div");
  date.className = "fire-date";
  date.textContent = String(props.FIREDATE).slice(0, 10);
  const meta = document.createElement("div");
  meta.className = "fire-meta";
  meta.textContent = `${fmt(Number(props.AREA_HA))} ha burned`;
  const place = document.createElement("div");
  place.className = "fire-meta";
  place.textContent = props.COMMUNE && props.COMMUNE !== "N.A." ? props.COMMUNE : "";
  box.append(date, meta, place);
  return box;
}

function effisForYear(year) {
  return (effisFires || []).filter((f) => fireYear(f.properties) === year);
}

function effisHectares(year) {
  return effisForYear(year).reduce((sum, f) => sum + Number(f.properties.AREA_HA || 0), 0);
}

// ---------- timeline ----------
function buildTimeline() {
  yearsEl.replaceChildren();
  for (const year of years) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "year";
    btn.setAttribute("role", "radio");
    btn.dataset.year = year;
    btn.innerHTML =
      '<span class="bars"><span class="bar bar-detected"></span>' +
      '<span class="bar bar-effis"></span></span>' +
      `<span class="year-label">${year}</span>`;
    btn.addEventListener("click", () => setYear(year));
    yearsEl.append(btn);
  }
  updateBars();
}

function updateBars() {
  const values = years.flatMap((y) => [detectedHa[y] || 0, effisFires ? effisHectares(y) : 0]);
  const max = Math.max(1, ...values);
  for (const btn of yearsEl.children) {
    const y = Number(btn.dataset.year);
    const d = detectedHa[y] || 0;
    const e = effisFires ? effisHectares(y) : 0;
    btn.querySelector(".bar-detected").style.height = `${(d / max) * 100}%`;
    const effisBar = btn.querySelector(".bar-effis");
    effisBar.style.height = `${(e / max) * 100}%`;
    effisBar.style.visibility = effisFires ? "visible" : "hidden";
    btn.setAttribute("aria-label", effisFires
      ? `${y}: ${fmt(d)} hectares detected, ${fmt(e)} hectares mapped by EFFIS`
      : `${y}: ${fmt(d)} hectares detected`);
  }
}

// Arrow keys and dragging move along the years, like a slider.
yearsEl.addEventListener("keydown", (ev) => {
  const i = years.indexOf(currentYear);
  const next = { ArrowLeft: i - 1, ArrowDown: i - 1, ArrowRight: i + 1, ArrowUp: i + 1,
                 Home: 0, End: years.length - 1 }[ev.key];
  if (next === undefined) return;
  ev.preventDefault();
  setYear(years[Math.max(0, Math.min(years.length - 1, next))], true);
});

let dragging = false;
yearsEl.addEventListener("pointerdown", () => { dragging = true; });
window.addEventListener("pointerup", () => { dragging = false; });
yearsEl.addEventListener("pointermove", (ev) => {
  if (!dragging) return;
  const btn = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".year");
  if (btn) setYear(Number(btn.dataset.year));
});

// ---------- year ----------
function setYear(year, focus = false) {
  if (year === currentYear) return;
  currentYear = year;

  for (const btn of yearsEl.children) {
    const on = Number(btn.dataset.year) === year;
    btn.setAttribute("aria-checked", on);
    btn.tabIndex = on ? 0 : -1;
    if (on && focus) btn.focus();
  }

  burnOverlay.setUrl(`layers/burned_${year}.png`);
  history.replaceState(null, "", `#${year}`);   // shareable link to this year

  effisLayer.clearLayers();
  if (effisFires) effisLayer.addData(effisForYear(year));

  updateSummary();
}

function updateSummary() {
  const d = detectedHa[currentYear] || 0;
  let text = `<strong>${currentYear}</strong>: ${d ? `${fmt(d)} ha detected` : "no burned area detected"}`;
  if (effisFires) {
    const fires = effisForYear(currentYear);
    text += fires.length
      ? `; EFFIS mapped ${fires.length} fire${fires.length === 1 ? "" : "s"}, ${fmt(effisHectares(currentYear))} ha in total.`
      : "; EFFIS mapped no fires.";
  } else {
    text += ".";
  }
  summaryEl.innerHTML = text;   // only our own numbers here, no outside text
}

// ---------- layer toggles ----------
toggleDetected.addEventListener("change", () => {
  if (toggleDetected.checked) burnOverlay.addTo(map); else burnOverlay.remove();
});
toggleEffis.addEventListener("change", () => {
  if (toggleEffis.checked) effisLayer.addTo(map); else effisLayer.remove();
});
toggleRisk.addEventListener("change", () => {
  // bringToBack: keep the fire layers drawn on top of the risk colours
  if (toggleRisk.checked) riskOverlay.addTo(map).bringToBack(); else riskOverlay.remove();
});

// ---------- start ----------
async function loadEffis() {
  statusEl.textContent = "Loading EFFIS fires…";
  try {
    const res = await fetch(EFFIS_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    effisFires = data.features.filter((f) => f.properties.COUNTRY === "EL");
    statusEl.textContent = "";
    effisLayer.clearLayers();
    effisLayer.addData(effisForYear(currentYear));
    updateBars();
    updateSummary();
  } catch (err) {
    statusEl.textContent =
      "EFFIS fires couldn't be loaded, so only our detected areas are shown. Reload the page to try again.";
    statusEl.classList.add("error");
  }
}

async function start() {
  const res = await fetch("layers/layers.json");
  const layers = await res.json();
  years = layers.years;
  detectedHa = layers.hectares || {};
  const bounds = L.latLngBounds(layers.bounds);

  map.fitBounds(bounds, { paddingTopLeft: [window.innerWidth > 640 ? 380 : 0, 0],
                          paddingBottomRight: [0, 120] });
  map.setMaxBounds(bounds.pad(0.6));

  const latest = years[years.length - 1];
  const fromLink = Number(location.hash.slice(1));
  const startYear = years.includes(fromLink) ? fromLink : latest;
  burnOverlay = L.imageOverlay(`layers/burned_${latest}.png`, bounds, { interactive: false });
  burnOverlay.addTo(map);
  effisLayer.addTo(map);

  if (layers.risk_bounds) {
    riskOverlay = L.imageOverlay("layers/risk.png", layers.risk_bounds, { interactive: false });
    document.getElementById("risk-layer").hidden = false;
  }

  // Warm the browser cache so moving the slider feels instant.
  for (const y of years) new Image().src = `layers/burned_${y}.png`;

  buildTimeline();
  setYear(startYear);
  loadEffis();
}

start().catch(() => {
  summaryEl.textContent = "The map layers couldn't be loaded. Reload the page to try again.";
});
