/**
 * Driver GPS broadcasting: the driver's phone IS the bus GPS module.
 *
 * - In a development/production build it uses a background location task (Android foreground
 *   service with a persistent notification, iOS background location), so the bus keeps
 *   moving on passengers' maps when the screen is off.
 * - In Expo Go (no background support) it falls back to foreground watching.
 */
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { backend } from './index';
import { colors } from '../theme';

export const DRIVER_TASK = 'wassalni-driver-gps';

type Listener = (fix: { lat: number; lng: number; speedKmh: number | null; at: number; error?: string }) => void;
const listeners = new Set<Listener>();
export function onDriverFix(cb: Listener) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

async function publish(loc: Location.LocationObject) {
  const speedKmh = loc.coords.speed != null && loc.coords.speed >= 0 ? loc.coords.speed * 3.6 : null;
  const fix = { lat: loc.coords.latitude, lng: loc.coords.longitude, speedKmh, at: loc.timestamp };
  try {
    await backend.pushPosition({ ...fix, heading: loc.coords.heading ?? null });
    listeners.forEach((l) => l(fix));
  } catch (e) {
    listeners.forEach((l) => l({ ...fix, error: (e as Error).message }));
  }
}

// Must be defined at module top level (imported from the root layout).
if (Platform.OS !== 'web') {
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(DRIVER_TASK, async ({ data, error }) => {
    if (error || !data?.locations?.length) return;
    await publish(data.locations[data.locations.length - 1]);
  });
}

let foregroundSub: Location.LocationSubscription | null = null;

export async function startBroadcast(): Promise<'background' | 'foreground'> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') throw new Error('locationDenied');

  // Send a first fix immediately so the bus appears right away.
  const first = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).catch(() => null);
  if (first) await publish(first);

  if (Platform.OS !== 'web') {
    try {
      const bg = await Location.requestBackgroundPermissionsAsync();
      if (bg.status === 'granted') {
        await Location.startLocationUpdatesAsync(DRIVER_TASK, {
          accuracy: Location.Accuracy.High,
          timeInterval: 4000,
          distanceInterval: 10,
          pausesUpdatesAutomatically: false,
          showsBackgroundLocationIndicator: true,
          activityType: Location.ActivityType.AutomotiveNavigation,
          foregroundService: {
            notificationTitle: 'Wassalni — service en cours',
            notificationBody: 'La position du bus est partagée avec les passagers.',
            notificationColor: colors.orange,
            killServiceOnDestroy: false,
          },
        });
        return 'background';
      }
    } catch {
      // Expo Go or permission refused → foreground fallback below
    }
  }
  foregroundSub = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, timeInterval: 4000, distanceInterval: 10 },
    (loc) => void publish(loc),
  );
  return 'foreground';
}

export async function stopBroadcast() {
  foregroundSub?.remove();
  foregroundSub = null;
  if (Platform.OS === 'web') return;
  try {
    if (await Location.hasStartedLocationUpdatesAsync(DRIVER_TASK)) await Location.stopLocationUpdatesAsync(DRIVER_TASK);
  } catch {
    // task was never registered (Expo Go)
  }
}
