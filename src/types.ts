export type LatLng = { lat: number; lng: number };

/** `approx`: placed at a district centre or best map match, to be checked on the ground. */
export type Station = LatLng & { id: string; name: string; nameAr: string; hub?: boolean; approx?: boolean };
export type Place = LatLng & { id: string; name: string; nameAr: string };

export type LineMode = 'bus' | 'metro' | 'tgm';

export type Line = {
  id: string;
  /** Line code exactly as TRANSTU prints it, e.g. "23ث" or "M4". */
  code: string;
  name: string;
  nameAr?: string;
  mode?: LineMode;
  color: string;
  /** Peak-hour headway from the TRANSTU sheet; 60 when the sheet gives none (`headwayKnown` false). */
  headwayMin: number;
  headwayKnown?: boolean;
  /** First / last departures "HH:MM" from each end: index 0 = direction 0, index 1 = direction 1. */
  service?: { first: (string | null)[]; last: (string | null)[] };
  /** Ordered station ids for direction 0. Direction 1 is the reverse. */
  stops: string[];
};

export type Direction = 0 | 1;

export type VehicleStatus = 'in_service' | 'breakdown' | 'out_of_service';

export type Vehicle = LatLng & {
  id: string;
  busCode: string;
  lineId: string;
  direction: Direction;
  heading?: number;
  speedKmh?: number;
  updatedAt: number; // epoch ms
  status: VehicleStatus;
  /** true when this is the bus driven from this phone (driver mode). */
  mine?: boolean;
};

export type ReportType = 'breakdown' | 'accident' | 'crowded' | 'delay' | 'comfort' | 'other';

export type Report = {
  id: string;
  type: ReportType;
  lineId?: string | null;
  vehicleId?: string | null;
  stationId?: string | null;
  lat?: number | null;
  lng?: number | null;
  comment?: string | null;
  createdAt: number;
  byDriver: boolean;
  confirmations: number;
  status: 'active' | 'resolved';
  confirmedByMe?: boolean;
  mine?: boolean;
};

export type Role = 'passenger' | 'driver';

export type UserProfile = {
  id: string;
  role: Role;
  name: string;
  email?: string;
  driverCode?: string;
  followedLines?: string[];
};

export type Destination = LatLng & { label: string; labelAr?: string; stationId?: string };

export type WalkLeg = {
  kind: 'walk';
  from: LatLng;
  to: LatLng;
  toLabel: string;
  meters: number;
  minutes: number;
};

export type BusLeg = {
  kind: 'bus';
  lineId: string;
  direction: Direction;
  fromStationId: string;
  toStationId: string;
  stopIds: string[];
  boardAt: number; // epoch ms the bus reaches the boarding station
  alightAt: number;
  vehicleId?: string;
  busCode?: string;
  live: boolean; // true = computed from the bus's real-time GPS position
};

export type Leg = WalkLeg | BusLeg;

export type TripOption = {
  id: string;
  legs: Leg[];
  leaveAt: number; // when the passenger should start walking
  arriveAt: number;
  totalMin: number;
  walkMin: number;
  waitMin: number;
  transfers: number;
  live: boolean;
  warnings: Report[];
};
