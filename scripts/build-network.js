// Builds src/data/network.json from the official TRANSTU timetable — run: npm run network:build
//
// Inputs (scripts/transtu/):
//   timetable-winter-2026-27.txt  lines, first/last departures and peak headway, transcribed from transtu.tn
//   stations.json                 station coordinates (OpenStreetMap), what each printed destination maps to,
//                                 and full stop lists where OpenStreetMap has them (metro, TGM, bus 11 and 12)
//   places.json                   landmarks offered in destination search
//
// A TRANSTU sheet gives each bus line's two ends, not its intermediate stops. Bus lines are therefore
// built as hub → (via) → destination; metro, TGM and the bus lines mapped in OpenStreetMap get every stop.
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'transtu');
const SOURCE = 'https://www.transtu.tn/fr/0143-marche-horaire-hiver-2026-2027.html';
const st = JSON.parse(fs.readFileSync(path.join(dir, 'stations.json'), 'utf8'));
const places = JSON.parse(fs.readFileSync(path.join(dir, 'places.json'), 'utf8'));
const stationById = Object.fromEntries(st.stations.map((s) => [s.id, s]));

// Same palette as lineColors in src/theme.ts (bus livery colours).
const PALETTE = ['#2F6FD8', '#2DB34A', '#E5383B', '#8E44AD', '#111111', '#FF7A00', '#0FA3B1'];
const MODE_COLOR = { metro: '#2DB34A', tgm: '#2F6FD8' };

// Arabic suffix letters of TRANSTU line codes → ASCII, for ids only (the code shown stays as printed).
const LETTERS = { 'أ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh', 'ط': 'tt', 'ق': 'q', 'ص': 's', '/': 'x', '+': 'p', ' ': '' };
const lineId = (code) => {
  if (code === 'المطار') return 'lairport';
  if (code === 'TGM') return 'tgm';
  if (/^M\d$/.test(code)) return code.toLowerCase();
  return 'l' + [...code].map((c) => (LETTERS[c] ?? (/[0-9]/.test(c) ? c : ''))).join('');
};
const time = (v) => (v === '-' || v === '' ? null : v);

// ---- Parse the timetable --------------------------------------------------------
const rows = [];
let hub = null;
for (const raw of fs.readFileSync(path.join(dir, 'timetable-winter-2026-27.txt'), 'utf8').split(/\r?\n/)) {
  const line = raw.startsWith('#') ? '' : raw.split('#')[0].trim();
  if (!line) continue;
  if (line.startsWith('@hub')) { hub = line.split(/\s+/)[1]; continue; }
  const [code, dest, firstOut, firstIn, lastOut, lastIn, headway] = line.split('|').map((x) => x.trim());
  rows.push({ hub, code, dest, firstOut: time(firstOut), firstIn: time(firstIn), lastOut: time(lastOut), lastIn: time(lastIn), headway: headway === '-' ? null : Number(headway) });
}

// ---- Turn rows into lines ---------------------------------------------------------
const lines = [];
const skipped = { noTimes: [], noOrigin: [], unresolved: [] };
for (const r of rows) {
  if (![r.firstOut, r.firstIn, r.lastOut, r.lastIn].some(Boolean)) { skipped.noTimes.push(`${r.code} → ${r.dest}`); continue; }
  if (r.hub === 'none') { skipped.noOrigin.push(`${r.code} → ${r.dest}`); continue; }

  let stops;
  let mode = 'bus';
  if (r.hub === 'metro') {
    stops = st.routes[r.code];
    mode = r.code === 'TGM' ? 'tgm' : 'metro';
  } else if (st.routes[r.code] && st.routes[r.code][0] === r.hub) {
    stops = st.routes[r.code]; // full stop list from OpenStreetMap
  } else {
    const key = `${r.hub}|${r.dest}`;
    const target = key in st.perLine ? st.perLine[key] : st.destinations[r.dest];
    if (!target) {
      if (!(r.dest in st.unresolved) && !(key in st.perLine)) throw new Error(`Destination not curated: "${r.dest}" (line ${r.code}) — add it to stations.json`);
      skipped.unresolved.push(`${r.code} → ${r.dest}`);
      continue;
    }
    stops = [r.hub, ...target];
  }
  for (const s of stops) if (!stationById[s]) throw new Error(`Unknown station ${s} on line ${r.code}`);
  if (new Set(stops).size < 2) throw new Error(`Line ${r.code} needs two different stops`);

  const id = lineId(r.code);
  if (lines.some((l) => l.id === id)) throw new Error(`Duplicate line id ${id} (${r.code})`);
  const a = stationById[stops[0]];
  const b = stationById[stops[stops.length - 1]];
  lines.push({
    id,
    code: r.code === 'المطار' ? 'Aéroport' : r.code,
    name: `${a.name} ⇄ ${b.name}`,
    nameAr: `${a.nameAr} ⇄ ${b.nameAr}`,
    mode,
    color: MODE_COLOR[mode] ?? PALETTE[lines.length % PALETTE.length],
    headwayMin: r.headway ?? 60,
    headwayKnown: r.headway != null,
    // Departures from each end. dir 0 = first stop → last stop ("اتجاه الضواحي"), dir 1 = back ("اتجاه المحطة").
    service: { first: [r.firstOut, r.firstIn], last: [r.lastOut, r.lastIn] },
    stops,
  });
}

// ---- Keep only stations that a line serves ---------------------------------------
const used = new Set(lines.flatMap((l) => l.stops));
const stations = st.stations
  .filter((s) => used.has(s.id))
  .map(({ src, approx, ...s }) => (approx ? { ...s, approx: true } : s));

const out = {
  _note: `TRANSTU network, winter 2026-2027 timetable (${SOURCE}). Generated by scripts/build-network.js — do not edit by hand. Station positions: OpenStreetMap contributors (ODbL). Bus lines list their two ends (plus a via stop when the sheet names one); metro, TGM and bus lines 11 and 12 list every stop.`,
  stations,
  lines,
  places,
};
fs.writeFileSync(path.join(__dirname, '..', 'src', 'data', 'network.json'), JSON.stringify(out, null, 1) + '\n');

console.log(`network.json: ${stations.length} stations, ${lines.length} lines (${lines.filter((l) => l.mode === 'bus').length} bus, ${lines.filter((l) => l.mode === 'metro').length} metro, ${lines.filter((l) => l.mode === 'tgm').length} TGM)`);
console.log(`left out — no times on the sheet (${skipped.noTimes.length}): ${skipped.noTimes.join(', ')}`);
console.log(`left out — origin not printed, sheet "بقية الخطوط" (${skipped.noOrigin.length}): ${skipped.noOrigin.join(', ')}`);
console.log(`left out — destination not found on the map (${skipped.unresolved.length}): ${skipped.unresolved.join(', ')}`);
