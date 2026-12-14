/**
 * Live backend on Supabase (Postgres + Auth + Realtime).
 * Schema, security rules and RPCs: supabase/migrations/0001_wassalni.sql
 */
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Backend, NewReport, PositionInput, Shift, ShiftInput } from './backend';
import type { Direction, Report, UserProfile, Vehicle } from '../types';

const DRIVER_EMAIL_DOMAIN = 'drivers.wassalni.tn';
const SHIFT_KEY = 'wassalni.shift';

type VehicleRow = {
  vehicle_id: string; bus_code: string; line_id: string; direction: number; lat: number; lng: number;
  heading: number | null; speed_kmh: number | null; status: Vehicle['status']; updated_at: string;
};
type ReportRow = {
  id: string; type: Report['type']; line_id: string | null; vehicle_id: string | null; station_id: string | null;
  lat: number | null; lng: number | null; comment: string | null; created_at: string; by_driver: boolean;
  confirmations: number; status: Report['status']; author_id: string | null;
};
type ProfileRow = { id: string; role: 'passenger' | 'driver' | 'admin'; full_name: string | null; driver_code: string | null; followed_lines: string[] | null };

const toVehicle = (r: VehicleRow): Vehicle => ({
  id: r.vehicle_id, busCode: r.bus_code, lineId: r.line_id, direction: (r.direction ? 1 : 0) as Direction,
  lat: r.lat, lng: r.lng, heading: r.heading ?? undefined, speedKmh: r.speed_kmh ?? undefined,
  status: r.status, updatedAt: Date.parse(r.updated_at),
});

export function createSupabaseBackend(url: string, anonKey: string): Backend {
  const sb: SupabaseClient = createClient(url, anonKey, {
    auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  let me: UserProfile | null = null;
  let shift: Shift | null = null;
  const myConfirmations = new Set<string>();

  async function loadProfile(): Promise<UserProfile | null> {
    const { data: u } = await sb.auth.getUser();
    if (!u.user) return null;
    const { data, error } = await sb.from('profiles').select('*').eq('id', u.user.id).single<ProfileRow>();
    if (error || !data) return null;
    me = {
      id: data.id,
      role: data.role === 'driver' ? 'driver' : 'passenger',
      name: data.full_name ?? u.user.email ?? '',
      email: u.user.email ?? undefined,
      driverCode: data.driver_code ?? undefined,
      followedLines: data.followed_lines ?? [],
    };
    return me;
  }

  async function loadShift(): Promise<Shift | null> {
    if (shift) return shift;
    const s = await AsyncStorage.getItem(SHIFT_KEY);
    shift = s ? JSON.parse(s) : null;
    return shift;
  }

  const backend: Backend = {
    mode: 'live',

    async getSession() {
      const { data } = await sb.auth.getSession();
      if (!data.session) return null;
      return me ?? loadProfile();
    },

    async signInPassenger(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw new Error(error.message);
      const p = await loadProfile();
      if (!p) throw new Error('Profile not found.');
      if (p.role !== 'passenger') {
        await sb.auth.signOut();
        throw new Error('wrongRolePassenger');
      }
      return p;
    },

    async signUpPassenger(name, email, password) {
      const { error } = await sb.auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() } } });
      if (error) throw new Error(error.message);
      const p = await loadProfile();
      if (!p) throw new Error('Check your inbox to confirm your email, then sign in.');
      return p;
    },

    async signInDriver(code, password) {
      const email = `${code.trim().toLowerCase()}@${DRIVER_EMAIL_DOMAIN}`;
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      const p = await loadProfile();
      if (!p || p.role !== 'driver') {
        await sb.auth.signOut();
        throw new Error('wrongRoleDriver');
      }
      return p;
    },

    async signOut() {
      if (shift) await backend.endShift().catch(() => {});
      await sb.auth.signOut();
      me = null;
    },

    async updateFollowedLines(lineIds) {
      if (!me) return;
      await sb.from('profiles').update({ followed_lines: lineIds }).eq('id', me.id);
      me = { ...me, followedLines: lineIds };
    },

    async savePushToken(token) {
      if (!me) return;
      await sb.from('profiles').update({ push_token: token }).eq('id', me.id);
    },

    subscribeVehicles(cb) {
      const map = new Map<string, Vehicle>();
      const emit = () => cb([...map.values()].map((v) => (shift && v.id === shift.vehicleId ? { ...v, mine: true } : v)));
      const refresh = async () => {
        const { data } = await sb.from('live_vehicles').select('*').neq('status', 'out_of_service');
        map.clear();
        (data as VehicleRow[] | null)?.forEach((r) => map.set(r.vehicle_id, toVehicle(r)));
        emit();
      };
      refresh();
      const ch = sb
        .channel('live_vehicles')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'live_vehicles' }, (payload) => {
          if (payload.eventType === 'DELETE') map.delete((payload.old as VehicleRow).vehicle_id);
          else {
            const r = payload.new as VehicleRow;
            if (r.status === 'out_of_service') map.delete(r.vehicle_id);
            else map.set(r.vehicle_id, toVehicle(r));
          }
          emit();
        })
        .subscribe();
      const timer = setInterval(refresh, 30_000); // safety net if a realtime message is lost
      return () => {
        clearInterval(timer);
        sb.removeChannel(ch);
      };
    },

    subscribeReports(cb) {
      const map = new Map<string, Report>();
      const toReport = (r: ReportRow): Report => ({
        id: r.id, type: r.type, lineId: r.line_id, vehicleId: r.vehicle_id, stationId: r.station_id,
        lat: r.lat, lng: r.lng, comment: r.comment, createdAt: Date.parse(r.created_at), byDriver: r.by_driver,
        confirmations: r.confirmations, status: r.status, mine: !!me && r.author_id === me.id,
        confirmedByMe: myConfirmations.has(r.id),
      });
      const emit = () => cb([...map.values()].sort((a, b) => b.createdAt - a.createdAt));
      const refresh = async () => {
        const since = new Date(Date.now() - 2 * 3600_000).toISOString();
        const { data } = await sb.from('reports').select('*').gte('created_at', since).eq('status', 'active');
        if (me) {
          const { data: c } = await sb.from('report_confirmations').select('report_id').eq('user_id', me.id);
          c?.forEach((x: { report_id: string }) => myConfirmations.add(x.report_id));
        }
        map.clear();
        (data as ReportRow[] | null)?.forEach((r) => map.set(r.id, toReport(r)));
        emit();
      };
      refresh();
      const ch = sb
        .channel('reports')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, (payload) => {
          if (payload.eventType === 'DELETE') map.delete((payload.old as ReportRow).id);
          else map.set((payload.new as ReportRow).id, toReport(payload.new as ReportRow));
          emit();
        })
        .subscribe();
      const timer = setInterval(refresh, 60_000);
      return () => {
        clearInterval(timer);
        sb.removeChannel(ch);
      };
    },

    async createReport(input: NewReport) {
      const { data, error } = await sb.rpc('create_report', {
        p_type: input.type, p_line_id: input.lineId ?? null, p_vehicle_id: input.vehicleId ?? null,
        p_station_id: input.stationId ?? null, p_lat: input.lat ?? null, p_lng: input.lng ?? null,
        p_comment: input.comment ?? null,
      });
      if (error) throw new Error(error.message);
      const r = data as ReportRow;
      myConfirmations.add(r.id);
      return {
        id: r.id, type: r.type, lineId: r.line_id, vehicleId: r.vehicle_id, stationId: r.station_id, lat: r.lat,
        lng: r.lng, comment: r.comment, createdAt: Date.parse(r.created_at), byDriver: r.by_driver,
        confirmations: r.confirmations, status: r.status, mine: true, confirmedByMe: true,
      };
    },

    async confirmReport(id) {
      const { error } = await sb.rpc('confirm_report', { p_report_id: id });
      if (error) throw new Error(error.message);
      myConfirmations.add(id);
    },

    async resolveReport(id) {
      const { error } = await sb.rpc('resolve_report', { p_report_id: id });
      if (error) throw new Error(error.message);
    },

    async startShift(input: ShiftInput) {
      const { data, error } = await sb.rpc('driver_start_shift', {
        p_bus_code: input.busCode, p_line_id: input.lineId, p_direction: input.direction,
      });
      if (error) throw new Error(error.message);
      shift = { ...input, shiftId: data as string, vehicleId: input.busCode, startedAt: Date.now() };
      await AsyncStorage.setItem(SHIFT_KEY, JSON.stringify(shift));
      return shift;
    },

    async pushPosition(p: PositionInput) {
      if (!(await loadShift())) return;
      const { error } = await sb.rpc('driver_push_position', {
        p_lat: p.lat, p_lng: p.lng, p_heading: p.heading ?? null, p_speed_kmh: p.speedKmh ?? null,
      });
      if (error) throw new Error(error.message);
    },

    async setVehicleStatus(status) {
      const { error } = await sb.rpc('driver_set_status', { p_status: status });
      if (error) throw new Error(error.message);
    },

    async endShift() {
      await sb.rpc('driver_end_shift');
      shift = null;
      await AsyncStorage.removeItem(SHIFT_KEY);
    },
  };
  return backend;
}
