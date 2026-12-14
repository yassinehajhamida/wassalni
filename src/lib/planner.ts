/**
 * Wassalni trip planner.
 *
 * Given where the passenger is and where they want to go, it proposes bus lines,
 * the station to walk to, and — using each bus's live GPS position — when that bus
 * will reach the station and when the passenger will arrive.
 */
import type { BusLeg, Direction, LatLng, Line, Report, TripOption, Vehicle, WalkLeg } from '../types';
import { distance, project, walkMinutes, WALK_FACTOR } from './geo';
import { lineById, lines, pathOf, stationById, stations, stopsOf } from '../data/network';

const MIN = 60_000;
/** Average bus speed in central Tunis traffic when the bus's own speed is unknown or it is stopped. */
export const DEFAULT_SPEED_KMH = 16;
/** Time a bus spends at each intermediate stop. */
export const DWELL_MS = 25_000;
/** A position older than this is considered lost (driver lost signal / ended service). */
export const STALE_MS = 3 * MIN;
const MAX_WALK_M = 1100; // ≈ 15–18 min on foot
const CANDIDATES = 5;
const TRANSFER_PENALTY_MS = 3 * MIN;

function speedMs(v?: Vehicle): number {
  const reported = v?.speedKmh && v.speedKmh > 6 ? v.speedKmh : DEFAULT_SPEED_KMH;
  // Blend live speed with the city average so one fast stretch doesn't produce optimistic ETAs.
  const kmh = v ? (reported + DEFAULT_SPEED_KMH) / 2 : DEFAULT_SPEED_KMH;
  return (kmh * 1000) / 3600;
}

/** Vehicles that passengers can actually catch (excludes broken-down and stale buses). */
export function usableVehicles(vehicles: Vehicle[], reports: Report[], now: number): Vehicle[] {
  const broken = new Set(
    reports
      .filter((r) => r.status === 'active' && r.type === 'breakdown' && r.vehicleId && (r.byDriver || r.confirmations >= 2))
      .map((r) => r.vehicleId as string),
  );
  return vehicles.filter((v) => v.status === 'in_service' && !broken.has(v.id) && now - v.updatedAt < STALE_MS);
}

export type Arrival = {
  lineId: string;
  direction: Direction;
  stationId: string;
  at: number;
  vehicleId?: string;
  busCode?: string;
  live: boolean;
};

/**
 * When will the next bus of `lineId`/`dir` reach stop #`stopIndex`, no earlier than `notBefore`?
 * Uses live GPS positions first; falls back to the line's headway when no tracked bus can make it.
 */
export function nextArrival(
  lineId: string,
  dir: Direction,
  stopIndex: number,
  vehicles: Vehicle[],
  now: number,
  notBefore = now,
): Arrival {
  const line = lineById[lineId];
  const path = pathOf(lineId, dir);
  const stationId = stopsOf(line, dir)[stopIndex];
  const stopAlong = path.cum[stopIndex];
  let best: Arrival | null = null;

  for (const v of vehicles) {
    if (v.lineId !== lineId || v.direction !== dir) continue;
    const pr = project(path, v);
    if (pr.offset > 400) continue; // bus is off its route (detour / wrong line selected)
    const remaining = stopAlong - pr.along;
    if (remaining < -40) continue; // already passed this stop
    const stopsBetween = path.cum.filter((c) => c > pr.along + 20 && c < stopAlong - 20).length;
    const age = now - v.updatedAt; // bus kept moving since its last fix
    const at = now + (Math.max(0, remaining) / speedMs(v)) * 1000 + stopsBetween * DWELL_MS - Math.min(age, 30_000);
    if (at < notBefore - 20_000) continue; // it will be gone before the passenger gets there
    if (!best || at < best.at) best = { lineId, direction: dir, stationId, at: Math.max(at, now), vehicleId: v.id, busCode: v.busCode, live: true };
  }
  if (best) return best;
  // No tracked bus can make it: estimate from the timetable headway (average wait = half a headway).
  return { lineId, direction: dir, stationId, at: notBefore + (line.headwayMin * MIN) / 2, live: false };
}

/** All upcoming arrivals at a station (both directions of every line serving it). */
export function arrivalsAt(stationId: string, vehicles: Vehicle[], reports: Report[], now: number): Arrival[] {
  const usable = usableVehicles(vehicles, reports, now);
  const out: Arrival[] = [];
  for (const line of lines) {
    for (const dir of [0, 1] as Direction[]) {
      const idx = stopsOf(line, dir).indexOf(stationId);
      if (idx < 0 || idx === line.stops.length - 1) continue; // terminus of this direction: nobody boards
      out.push(nextArrival(line.id, dir, idx, usable, now));
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

function rideMs(lineId: string, dir: Direction, fromIdx: number, toIdx: number, v?: Vehicle): number {
  const path = pathOf(lineId, dir);
  return ((path.cum[toIdx] - path.cum[fromIdx]) / speedMs(v)) * 1000 + Math.max(0, toIdx - fromIdx - 1) * DWELL_MS;
}

function nearestStations(p: LatLng) {
  return stations
    .map((s) => ({ s, d: distance(p, s) }))
    .filter((x) => x.d <= MAX_WALK_M)
    .sort((a, b) => a.d - b.d)
    .slice(0, CANDIDATES);
}

function walkLeg(from: LatLng, to: LatLng, toLabel: string): WalkLeg {
  const meters = distance(from, to) * WALK_FACTOR;
  return { kind: 'walk', from, to, toLabel, meters, minutes: walkMinutes(from, to) };
}

function lineWarnings(lineIds: string[], vehicleIds: (string | undefined)[], reports: Report[]): Report[] {
  return reports.filter(
    (r) =>
      r.status === 'active' &&
      ((r.lineId && lineIds.includes(r.lineId)) || (r.vehicleId && vehicleIds.includes(r.vehicleId))),
  );
}

function delayPenalty(warnings: Report[]): number {
  // Accidents / reported delays on the line make the estimate less optimistic.
  return warnings.some((w) => w.type === 'accident' || w.type === 'delay') ? 4 * MIN : 0;
}

export function planTrips(
  origin: LatLng,
  dest: LatLng & { label: string },
  vehicles: Vehicle[],
  reports: Report[],
  now: number = Date.now(),
): TripOption[] {
  const usable = usableVehicles(vehicles, reports, now);
  const vById = Object.fromEntries(usable.map((v) => [v.id, v]));
  const boards = nearestStations(origin);
  const alights = nearestStations(dest);
  const options: TripOption[] = [];

  const busLeg = (line: Line, dir: Direction, bi: number, ai: number, readyAt: number): BusLeg => {
    const arr = nextArrival(line.id, dir, bi, usable, now, readyAt);
    const stops = stopsOf(line, dir);
    const v = arr.vehicleId ? vById[arr.vehicleId] : undefined;
    return {
      kind: 'bus',
      lineId: line.id,
      direction: dir,
      fromStationId: stops[bi],
      toStationId: stops[ai],
      stopIds: stops.slice(bi, ai + 1),
      boardAt: arr.at,
      alightAt: arr.at + rideMs(line.id, dir, bi, ai, v),
      vehicleId: arr.vehicleId,
      busCode: arr.busCode,
      live: arr.live,
    };
  };

  const finish = (legs: (WalkLeg | BusLeg)[]): TripOption => {
    const bus = legs.filter((l): l is BusLeg => l.kind === 'bus');
    const walk = legs.filter((l): l is WalkLeg => l.kind === 'walk');
    const warnings = lineWarnings(bus.map((b) => b.lineId), bus.map((b) => b.vehicleId), reports);
    const lastWalk = legs[legs.length - 1].kind === 'walk' ? (legs[legs.length - 1] as WalkLeg).minutes : 0;
    const firstWalk = legs[0].kind === 'walk' ? (legs[0] as WalkLeg).minutes : 0;
    const arriveAt = bus[bus.length - 1].alightAt + lastWalk * MIN + delayPenalty(warnings);
    // Leave just in time to reach the stop one minute before the bus.
    const leaveAt = Math.max(now, bus[0].boardAt - firstWalk * MIN - MIN);
    const waitMin = Math.max(0, (bus[0].boardAt - now) / MIN - firstWalk);
    return {
      id: legs.map((l) => (l.kind === 'bus' ? `${l.lineId}-${l.fromStationId}-${l.toStationId}` : 'w')).join('_'),
      legs,
      leaveAt,
      arriveAt,
      totalMin: (arriveAt - now) / MIN,
      walkMin: walk.reduce((s, w) => s + w.minutes, 0),
      waitMin,
      transfers: bus.length - 1,
      live: bus[0].live,
      warnings,
    };
  };

  // ---- Direct trips -------------------------------------------------------
  for (const line of lines) {
    for (const dir of [0, 1] as Direction[]) {
      const stops = stopsOf(line, dir);
      for (const b of boards) {
        const bi = stops.indexOf(b.s.id);
        if (bi < 0) continue;
        for (const a of alights) {
          const ai = stops.indexOf(a.s.id);
          if (ai <= bi) continue;
          const w1 = walkLeg(origin, b.s, b.s.name);
          const leg = busLeg(line, dir, bi, ai, now + w1.minutes * MIN);
          options.push(finish([w1, leg, walkLeg(a.s, dest, dest.label)]));
        }
      }
    }
  }

  // ---- One transfer (only computed when it can beat direct options) --------
  for (const la of lines) {
    for (const da of [0, 1] as Direction[]) {
      const sa = stopsOf(la, da);
      for (const b of boards) {
        const bi = sa.indexOf(b.s.id);
        if (bi < 0) continue;
        for (let ti = bi + 1; ti < sa.length; ti++) {
          const transfer = sa[ti];
          for (const lb of lines) {
            if (lb.id === la.id) continue;
            for (const db of [0, 1] as Direction[]) {
              const sb = stopsOf(lb, db);
              const tj = sb.indexOf(transfer);
              if (tj < 0) continue;
              for (const a of alights) {
                const aj = sb.indexOf(a.s.id);
                if (aj <= tj) continue;
                const w1 = walkLeg(origin, b.s, b.s.name);
                const first = busLeg(la, da, bi, ti, now + w1.minutes * MIN);
                const second = busLeg(lb, db, tj, aj, first.alightAt + MIN);
                const opt = finish([w1, first, second, walkLeg(a.s, dest, dest.label)]);
                opt.arriveAt += TRANSFER_PENALTY_MS;
                opt.totalMin += TRANSFER_PENALTY_MS / MIN;
                options.push(opt);
              }
            }
          }
        }
      }
    }
  }

  // Keep the best option per first line, then best overall.
  const bestByKey = new Map<string, TripOption>();
  for (const o of options) {
    const firstBus = o.legs.find((l): l is BusLeg => l.kind === 'bus')!;
    const key = o.legs.filter((l) => l.kind === 'bus').map((l) => (l as BusLeg).lineId).join('>') + firstBus.direction;
    const cur = bestByKey.get(key);
    if (!cur || o.arriveAt < cur.arriveAt) bestByKey.set(key, o);
  }
  const sorted = [...bestByKey.values()].sort((a, b) => a.arriveAt - b.arriveAt);
  const bestDirect = sorted.find((o) => o.transfers === 0);
  const fastest = sorted[0]?.arriveAt ?? 0;
  return sorted
    .filter((o) => o.transfers === 0 || !bestDirect || o.arriveAt < bestDirect.arriveAt - 4 * MIN)
    .filter((o) => o.arriveAt <= fastest + 15 * MIN) // drop options that are clearly worse
    .slice(0, 5);
}

/** Simple "walk instead" suggestion when the destination is close. */
export function walkOnlyMinutes(origin: LatLng, dest: LatLng): number | null {
  const m = walkMinutes(origin, dest);
  return m <= 18 ? m : null;
}

export function stationName(id: string, lang: 'en' | 'fr' | 'ar'): string {
  const s = stationById[id];
  return lang === 'ar' ? s.nameAr : s.name;
}
