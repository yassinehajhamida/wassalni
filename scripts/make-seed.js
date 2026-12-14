// Generates supabase/seed.sql from src/data/network.json — run: npm run seed:sql
const fs = require('fs');
const path = require('path');
const net = require('../src/data/network.json');

const q = (s) => (s == null ? 'null' : `'${String(s).replace(/'/g, "''")}'`);
let sql = '-- Generated from src/data/network.json. Re-run `npm run seed:sql` after editing the network.\n';
sql += 'insert into public.stations (id, name, name_ar, lat, lng, hub) values\n';
sql += net.stations.map((s) => `  (${q(s.id)}, ${q(s.name)}, ${q(s.nameAr)}, ${s.lat}, ${s.lng}, ${!!s.hub})`).join(',\n');
sql += '\non conflict (id) do update set name = excluded.name, name_ar = excluded.name_ar, lat = excluded.lat, lng = excluded.lng, hub = excluded.hub;\n\n';
sql += 'insert into public.lines (id, code, name, color, headway_min) values\n';
sql += net.lines.map((l) => `  (${q(l.id)}, ${q(l.code)}, ${q(l.name)}, ${q(l.color)}, ${l.headwayMin})`).join(',\n');
sql += '\non conflict (id) do update set code = excluded.code, name = excluded.name, color = excluded.color, headway_min = excluded.headway_min;\n\n';
sql += 'delete from public.line_stops;\ninsert into public.line_stops (line_id, seq, station_id) values\n';
sql += net.lines.flatMap((l) => l.stops.map((s, i) => `  (${q(l.id)}, ${i}, ${q(s)})`)).join(',\n') + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'supabase', 'seed.sql'), sql);
console.log('supabase/seed.sql written');
