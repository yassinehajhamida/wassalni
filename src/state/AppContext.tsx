import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { backend } from '../services';
import { notifyLocal, setupNotifications } from '../services/notifications';
import { translate, type Lang, type StringKey } from '../i18n';
import type { Destination, LatLng, Report, TripOption, UserProfile, Vehicle } from '../types';
import { lineById, TUNIS_CENTER } from '../data/network';

type Ctx = {
  ready: boolean;
  user: UserProfile | null;
  setUser: (u: UserProfile | null) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: StringKey, vars?: Record<string, string | number>) => string;
  vehicles: Vehicle[];
  reports: Report[];
  activeReports: Report[];
  now: number;
  myLocation: LatLng | null;
  /** Where trips start: real GPS when inside Greater Tunis, otherwise a central default (demo / testing abroad). */
  origin: LatLng & { simulated: boolean };
  destination: Destination | null;
  setDestination: (d: Destination | null) => void;
  activeTrip: TripOption | null;
  setActiveTrip: (t: TripOption | null) => void;
  incoming: Report | null;
  dismissIncoming: () => void;
  signOut: () => Promise<void>;
};

const AppContext = createContext<Ctx | null>(null);
const LANG_KEY = 'wassalni.lang';
// Area served by TRANSTU (Tunis, Ariana, Ben Arous, La Manouba): outside it we place the passenger
// on Avenue Habib Bourguiba so the demo stays meaningful.
const inTunis = (p: LatLng) => p.lat > 36.55 && p.lat < 37.1 && p.lng > 9.65 && p.lng < 10.45;
const DEFAULT_ORIGIN = { lat: 36.79905, lng: 10.18345 }; // Avenue Habib Bourguiba / Cathédrale

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [lang, setLangState] = useState<Lang>('en');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [myLocation, setMyLocation] = useState<LatLng | null>(null);
  const [destination, setDestination] = useState<Destination | null>(null);
  const [activeTrip, setActiveTrip] = useState<TripOption | null>(null);
  const [incoming, setIncoming] = useState<Report | null>(null);
  const seen = useRef<Set<string> | null>(null);
  const userRef = useRef<UserProfile | null>(null);
  const langRef = useRef<Lang>('en');
  useEffect(() => {
    userRef.current = user;
    langRef.current = lang;
  }, [user, lang]);

  useEffect(() => {
    (async () => {
      const [u, l] = await Promise.all([backend.getSession().catch(() => null), AsyncStorage.getItem(LANG_KEY)]);
      setUser(u);
      if (l === 'en' || l === 'fr' || l === 'ar') setLangState(l);
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => backend.subscribeVehicles(setVehicles), []);

  useEffect(
    () =>
      backend.subscribeReports((list) => {
        setReports(list);
        if (!seen.current) {
          seen.current = new Set(list.map((r) => r.id)); // don't alert for what was already there at launch
          return;
        }
        for (const r of list) {
          if (seen.current.has(r.id)) continue;
          seen.current.add(r.id);
          if (r.mine || userRef.current?.role === 'driver') continue;
          setIncoming(r);
          const L = langRef.current;
          const line = r.lineId ? lineById[r.lineId] : null;
          notifyLocal(
            `${translate(L, `t_${r.type}` as StringKey)}${line ? ` · ${line.code}` : ''}`,
            r.comment ?? line?.name ?? 'Wassalni',
          );
        }
      }),
    [],
  );

  // Passenger location (foreground only).
  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
        sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 15 }, (l) =>
          setMyLocation({ lat: l.coords.latitude, lng: l.coords.longitude }),
        );
      } catch {
        // location unavailable (web preview / simulator)
      }
    })();
    return () => sub?.remove();
  }, []);

  // Push registration once signed in.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    setupNotifications().then((token) => {
      if (token) backend.savePushToken(token).catch(() => {});
    });
  }, [userId]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l);
  }, []);

  const value = useMemo<Ctx>(() => {
    const origin =
      myLocation && inTunis(myLocation) ? { ...myLocation, simulated: false } : { ...DEFAULT_ORIGIN, simulated: true };
    return {
      ready,
      user,
      setUser,
      lang,
      setLang,
      t: (k, vars) => translate(lang, k, vars),
      vehicles,
      reports,
      activeReports: reports.filter((r) => r.status === 'active' && now - r.createdAt < 90 * 60000),
      now,
      myLocation,
      origin,
      destination,
      setDestination,
      activeTrip,
      setActiveTrip,
      incoming,
      dismissIncoming: () => setIncoming(null),
      signOut: async () => {
        await backend.signOut();
        setUser(null);
        setActiveTrip(null);
        setDestination(null);
      },
    };
  }, [ready, user, lang, vehicles, reports, now, myLocation, destination, activeTrip, incoming, setLang]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): Ctx {
  const c = useContext(AppContext);
  if (!c) throw new Error('useApp outside AppProvider');
  return c;
}

export { TUNIS_CENTER };
