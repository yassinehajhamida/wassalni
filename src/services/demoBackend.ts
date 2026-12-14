/**
 * Demo backend: the whole system simulated on the phone.
 * Buses drive along their lines in real time, a few incidents are pre-loaded, and a new
 * passenger report arrives after ~40 s so you can see other users being notified.
 * Driver mode publishes the phone's real GPS as a bus on the same map.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Backend, NewReport, PositionInput, Shift, ShiftInput } from './backend';
import type { Direction, Report, UserProfile, Vehicle } from '../types';
import { lineById, lines, pathOf, stationById } from '../data/network';
import { pointAt } from '../lib/geo';

const SESSION_KEY = 'wassalni.demo.session';
const USERS_KEY = 'wassalni.demo.users';
const DEMO_DRIVERS: Record<string, { name: string; password: string }> = {
  'D-1024': { name: 'Hichem Ben Salah', password: 'wassalni' },
  'D-2048': { name: 'Sonia Trabelsi', password: 'wassalni' },
};

const T0 = Date.now();
const uid = () => Math.random().toString(36).slice(2, 10);

type SimBus = { id: string; busCode: string; lineId: string; dir: Direction; offset: number; kmh: number; broken?: boolean };

const sim: SimBus[] = [];
let busNo = 2300;
// Simulate the frequent lines only (metro, TGM, buses every ≤ 45 min): ~180 vehicles. The other lines
// still get arrival estimates from their published headway.
for (const line of lines) {
  const rail = line.mode === 'metro' || line.mode === 'tgm';
  if (!rail && !(line.headwayKnown && line.headwayMin <= 45)) continue;
  for (const dir of [0, 1] as Direction[]) {
    const path = pathOf(line.id, dir);
    const n = rail || line.headwayMin <= 15 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const kmh = rail ? 28 : 15 + ((busNo * 7) % 6); // metro ~28 km/h, buses 15–20 km/h
      sim.push({
        id: `sim-${line.id}-${dir}-${i}`,
        busCode: `C${busNo++}`,
        lineId: line.id,
        dir,
        offset: (path.length / n) * i + (dir ? path.length / (2 * n) : 0),
        kmh,
      });
    }
  }
}
// One bus of line 11 (Tunis Marine ⇄ Jebel Lahmar) is broken down just after La Kasbah.
const brokenBus = sim.find((b) => b.lineId === 'l11' && b.dir === 0)!;
brokenBus.broken = true;
const BROKEN_STOP = lineById.l11.stops.indexOf('kasbah');

const LAYOVER_M = 250; // a bit of rest at each terminus

function simPositions(now: number): Vehicle[] {
  const t = (now - T0) / 1000;
  return sim.map((b) => {
    const path = pathOf(b.lineId, b.dir);
    let along: number;
    if (b.broken) along = path.cum[BROKEN_STOP] + 80;
    else {
      const cycle = path.length + LAYOVER_M;
      along = (b.offset + t * ((b.kmh * 1000) / 3600)) % cycle;
      along = Math.min(along, path.length);
    }
    const { point, heading } = pointAt(path, along);
    return {
      id: b.id,
      busCode: b.busCode,
      lineId: b.lineId,
      direction: b.dir,
      lat: point.lat,
      lng: point.lng,
      heading,
      speedKmh: b.broken || along >= path.length ? 0 : b.kmh,
      updatedAt: now,
      status: b.broken ? 'breakdown' : 'in_service',
    };
  });
}

let reports: Report[] = [
  {
    id: 'r-demo-1', type: 'breakdown', lineId: 'l11', vehicleId: brokenBus.id,
    stationId: 'kasbah', lat: stationById.kasbah.lat, lng: stationById.kasbah.lng,
    comment: 'Moteur — bus de remplacement en route', createdAt: T0 - 9 * 60000,
    byDriver: true, confirmations: 4, status: 'active',
  },
  {
    id: 'r-demo-2', type: 'crowded', lineId: 'l20', stationId: 'jardin-thameur',
    lat: stationById['jardin-thameur'].lat, lng: stationById['jardin-thameur'].lng,
    comment: null, createdAt: T0 - 4 * 60000, byDriver: false, confirmations: 2, status: 'active',
  },
];
let scheduledIncident = false;

let myShift: Shift | null = null;
let myVehicle: Vehicle | null = null;
let session: UserProfile | null = null;
const confirmedByMe = new Set<string>();

const vehicleSubs = new Set<(v: Vehicle[]) => void>();
const reportSubs = new Set<(r: Report[]) => void>();

function currentVehicles(): Vehicle[] {
  const v = simPositions(Date.now());
  if (myVehicle) v.push({ ...myVehicle, mine: true });
  return v;
}
function emitVehicles() {
  const v = currentVehicles();
  vehicleSubs.forEach((cb) => cb(v));
}
function emitReports() {
  const r = reports.map((x) => ({ ...x, confirmedByMe: confirmedByMe.has(x.id) }));
  reportSubs.forEach((cb) => cb(r));
}

let ticker: ReturnType<typeof setInterval> | null = null;
function ensureTicker() {
  if (ticker) return;
  ticker = setInterval(() => {
    emitVehicles();
    if (!scheduledIncident && Date.now() - T0 > 40_000) {
      scheduledIncident = true;
      const s = stationById['bab-saadoun'];
      reports = [
        {
          id: 'r-demo-3', type: 'accident', lineId: 'm4', stationId: 'bab-saadoun', lat: s.lat, lng: s.lng,
          comment: 'Accrochage à Bab Saadoun, métro 4 ralenti', createdAt: Date.now(),
          byDriver: false, confirmations: 1, status: 'active',
        },
        ...reports,
      ];
      emitReports();
    }
  }, 2000);
}

async function readUsers(): Promise<Record<string, { name: string; password: string; id: string }>> {
  try {
    return JSON.parse((await AsyncStorage.getItem(USERS_KEY)) ?? '{}');
  } catch {
    return {};
  }
}
async function saveSession(p: UserProfile | null) {
  session = p;
  if (p) await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(p));
  else await AsyncStorage.removeItem(SESSION_KEY);
}

export const demoBackend: Backend = {
  mode: 'demo',

  async getSession() {
    if (session) return session;
    try {
      const s = await AsyncStorage.getItem(SESSION_KEY);
      session = s ? JSON.parse(s) : null;
    } catch {
      session = null;
    }
    return session;
  },

  async signInPassenger(email, password) {
    const key = email.trim().toLowerCase();
    if (DEMO_DRIVERS[key.toUpperCase()]) throw new Error('wrongRolePassenger');
    const users = await readUsers();
    const u = users[key];
    if (!u || u.password !== password) throw new Error('Wrong email or password.');
    const p: UserProfile = { id: u.id, role: 'passenger', name: u.name, email: key, followedLines: [] };
    await saveSession(p);
    return p;
  },

  async signUpPassenger(name, email, password) {
    const key = email.trim().toLowerCase();
    if (!key.includes('@')) throw new Error('Enter a valid email.');
    if (password.length < 6) throw new Error('Password: 6 characters minimum.');
    const users = await readUsers();
    const id = users[key]?.id ?? `u-${uid()}`;
    users[key] = { name: name.trim() || 'Passager', password, id };
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
    const p: UserProfile = { id, role: 'passenger', name: users[key].name, email: key, followedLines: [] };
    await saveSession(p);
    return p;
  },

  async signInDriver(code, password) {
    const c = code.trim().toUpperCase();
    const d = DEMO_DRIVERS[c];
    if (!d) {
      const users = await readUsers();
      if (users[code.trim().toLowerCase()]) throw new Error('wrongRoleDriver');
      throw new Error('Unknown driver ID.');
    }
    if (d.password !== password) throw new Error('Wrong password.');
    const p: UserProfile = { id: `drv-${c}`, role: 'driver', name: d.name, driverCode: c };
    await saveSession(p);
    return p;
  },

  async signOut() {
    if (myShift) await demoBackend.endShift();
    await saveSession(null);
  },

  async updateFollowedLines(lineIds) {
    if (session) await saveSession({ ...session, followedLines: lineIds });
  },

  async savePushToken() {},

  subscribeVehicles(cb) {
    ensureTicker();
    vehicleSubs.add(cb);
    cb(currentVehicles());
    return () => vehicleSubs.delete(cb);
  },

  subscribeReports(cb) {
    ensureTicker();
    reportSubs.add(cb);
    cb(reports.map((x) => ({ ...x, confirmedByMe: confirmedByMe.has(x.id) })));
    return () => reportSubs.delete(cb);
  },

  async createReport(input: NewReport) {
    const r: Report = {
      id: `r-${uid()}`,
      type: input.type,
      lineId: input.lineId ?? null,
      vehicleId: input.vehicleId ?? null,
      stationId: input.stationId ?? null,
      lat: input.lat ?? null,
      lng: input.lng ?? null,
      comment: input.comment ?? null,
      createdAt: Date.now(),
      byDriver: session?.role === 'driver',
      confirmations: 1,
      status: 'active',
      mine: true,
    };
    confirmedByMe.add(r.id);
    reports = [r, ...reports];
    emitReports();
    return r;
  },

  async confirmReport(id) {
    if (confirmedByMe.has(id)) return;
    confirmedByMe.add(id);
    reports = reports.map((r) => (r.id === id ? { ...r, confirmations: r.confirmations + 1 } : r));
    emitReports();
  },

  async resolveReport(id) {
    reports = reports.map((r) => (r.id === id ? { ...r, status: 'resolved' } : r));
    emitReports();
  },

  async startShift(input: ShiftInput) {
    if (session?.role !== 'driver') throw new Error('Driver account required.');
    myShift = { ...input, shiftId: `s-${uid()}`, vehicleId: `bus-${input.busCode}`, startedAt: Date.now() };
    return myShift;
  },

  async pushPosition(p: PositionInput) {
    if (!myShift) return;
    myVehicle = {
      id: myShift.vehicleId,
      busCode: myShift.busCode,
      lineId: myShift.lineId,
      direction: myShift.direction,
      lat: p.lat,
      lng: p.lng,
      heading: p.heading ?? undefined,
      speedKmh: p.speedKmh ?? undefined,
      updatedAt: p.at ?? Date.now(),
      status: myVehicle?.status ?? 'in_service',
    };
    emitVehicles();
  },

  async setVehicleStatus(status) {
    if (myVehicle) myVehicle = { ...myVehicle, status };
    emitVehicles();
  },

  async endShift() {
    myShift = null;
    myVehicle = null;
    emitVehicles();
  },
};
