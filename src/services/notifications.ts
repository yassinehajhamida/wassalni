import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { colors } from '../theme';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/** Asks permission, creates the Android channel and returns an Expo push token (null if unavailable). */
export async function setupNotifications(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('alerts', {
        name: 'Alertes bus',
        // eslint-disable-next-line import/namespace -- re-exported via `export *`, verified by tsc
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: colors.orange,
        vibrationPattern: [0, 250, 150, 250],
      });
    }
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted' || !Device.isDevice) return null;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return null; // run `eas init` to enable remote push
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    return null; // e.g. remote push not available in Expo Go
  }
}

/** Immediate local notification (bus approaching, new report nearby). */
export async function notifyLocal(title: string, body: string) {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default' },
      trigger: Platform.OS === 'android' ? { channelId: 'alerts' } : null,
    });
  } catch {
    // ignore
  }
}
