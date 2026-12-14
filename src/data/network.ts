import raw from './network.json';
import type { Direction, Line, Place, Station } from '../types';
import { makePath, type Path } from '../lib/geo';

// Generated from the TRANSTU timetable by scripts/build-network.js (npm run network:build).
export const stations: Station[] = raw.stations;
export const lines: Line[] = raw.lines as Line[];
export const places: Place[] = raw.places;

export const stationById: Record<string, Station> = Object.fromEntries(stations.map((s) => [s.id, s]));
export const lineById: Record<string, Line> = Object.fromEntries(lines.map((l) => [l.id, l]));

/** Ordered station ids for a line in a given direction. */
export function stopsOf(line: Line, dir: Direction): string[] {
  return dir === 0 ? line.stops : [...line.stops].reverse();
}

const pathCache = new Map<string, Path>();
export function pathOf(lineId: string, dir: Direction): Path {
  const key = `${lineId}:${dir}`;
  let p = pathCache.get(key);
  if (!p) {
    p = makePath(stopsOf(lineById[lineId], dir).map((id) => stationById[id]));
    pathCache.set(key, p);
  }
  return p;
}

export function terminusOf(line: Line, dir: Direction): Station {
  const s = stopsOf(line, dir);
  return stationById[s[s.length - 1]];
}

export function linesAtStation(stationId: string): Line[] {
  return lines.filter((l) => l.stops.includes(stationId));
}

/** Initial map camera: centre of Tunis, framed wide enough to reach Le Bardo, La Marsa and Ben Arous. */
export const TUNIS_CENTER = { lat: 36.82, lng: 10.2 };
