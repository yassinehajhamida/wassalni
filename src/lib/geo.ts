import type { LatLng } from '../types';

const R = 6371000;
const toRad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in metres. */
export function distance(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function bearing(a: LatLng, b: LatLng): number {
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function lerp(a: LatLng, b: LatLng, t: number): LatLng {
  return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
}

/** Streets are not straight lines: stop-to-stop distance × this factor ≈ road distance. */
export const ROAD_FACTOR = 1.25;
/** Average walking speed (m/s) and street detour factor for walking. */
export const WALK_SPEED = 1.25;
export const WALK_FACTOR = 1.3;

export function walkMinutes(a: LatLng, b: LatLng): number {
  return (distance(a, b) * WALK_FACTOR) / WALK_SPEED / 60;
}

export type Path = { points: LatLng[]; cum: number[]; length: number };

export function makePath(points: LatLng[]): Path {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + distance(points[i - 1], points[i]) * ROAD_FACTOR);
  return { points, cum, length: cum[cum.length - 1] };
}

/** Position along a path (in road metres) of the closest point to `p`, plus how far `p` is from the path. */
export function project(path: Path, p: LatLng): { along: number; offset: number; segment: number } {
  let best = { along: 0, offset: Infinity, segment: 0 };
  const kx = Math.cos(toRad(p.lat));
  for (let i = 1; i < path.points.length; i++) {
    const a = path.points[i - 1];
    const b = path.points[i];
    const ax = a.lng * kx, ay = a.lat, bx = b.lng * kx, by = b.lat, px = p.lng * kx, py = p.lat;
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy || 1e-12;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    const q = lerp(a, b, t);
    const off = distance(q, p);
    if (off < best.offset) best = { along: path.cum[i - 1] + (path.cum[i] - path.cum[i - 1]) * t, offset: off, segment: i - 1 };
  }
  return best;
}

/** Point at a given road distance along the path. */
export function pointAt(path: Path, along: number): { point: LatLng; heading: number } {
  const d = Math.max(0, Math.min(path.length, along));
  let i = 1;
  while (i < path.cum.length - 1 && path.cum[i] < d) i++;
  const a = path.points[i - 1];
  const b = path.points[i];
  const seg = path.cum[i] - path.cum[i - 1] || 1;
  return { point: lerp(a, b, (d - path.cum[i - 1]) / seg), heading: bearing(a, b) };
}

export function fmtTime(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function fmtMeters(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}
