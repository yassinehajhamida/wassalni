import type { Direction, Report, ReportType, UserProfile, Vehicle } from '../types';

export type NewReport = {
  type: ReportType;
  lineId?: string | null;
  vehicleId?: string | null;
  stationId?: string | null;
  lat?: number | null;
  lng?: number | null;
  comment?: string | null;
};

export type ShiftInput = { busCode: string; lineId: string; direction: Direction };
export type Shift = ShiftInput & { shiftId: string; vehicleId: string; startedAt: number };
export type PositionInput = { lat: number; lng: number; heading?: number | null; speedKmh?: number | null; at?: number };

/**
 * Everything the app needs from a server. Two implementations:
 *  - demoBackend: runs fully on the phone with simulated buses (works in Expo Go, no setup)
 *  - supabaseBackend: real accounts, real-time bus positions and reports, push notifications
 */
export interface Backend {
  mode: 'demo' | 'live';
  getSession(): Promise<UserProfile | null>;
  signInPassenger(email: string, password: string): Promise<UserProfile>;
  signUpPassenger(name: string, email: string, password: string): Promise<UserProfile>;
  signInDriver(driverCode: string, password: string): Promise<UserProfile>;
  signOut(): Promise<void>;
  updateFollowedLines(lineIds: string[]): Promise<void>;
  savePushToken(token: string): Promise<void>;

  subscribeVehicles(cb: (vehicles: Vehicle[]) => void): () => void;
  subscribeReports(cb: (reports: Report[]) => void): () => void;
  createReport(input: NewReport): Promise<Report>;
  confirmReport(reportId: string): Promise<void>;
  resolveReport(reportId: string): Promise<void>;

  // Driver only (rejected server-side for passenger accounts)
  startShift(input: ShiftInput): Promise<Shift>;
  pushPosition(p: PositionInput): Promise<void>;
  setVehicleStatus(status: Vehicle['status']): Promise<void>;
  endShift(): Promise<void>;
}
