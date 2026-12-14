import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, Map, Megaphone, User } from '../../components/icons';
import { useApp } from '../../state/AppContext';
import { Glass } from '../../components/ui';
import { colors, fonts, radius, shadows } from '../../theme';

const ICONS = { index: Map, alerts: Bell, profile: User } as const;

/** Floating pill tab bar (active tab = dark capsule) + a separate yellow "Report" button. */
function WassalniTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t, activeReports } = useApp();
  const labels: Record<string, string> = { index: t('map'), alerts: t('alerts'), profile: t('profile') };
  return (
    <View style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 12), flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Glass style={{ flex: 1, height: 64, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', padding: 6 }} intensity={60}>
        {state.routes.map((route, i) => {
          const active = state.index === i;
          const Icon = ICONS[route.name as keyof typeof ICONS] ?? Map;
          return (
            <Pressable
              key={route.key}
              onPress={() => navigateToTab(route.key)}
              style={{ flex: 1, height: 52, borderRadius: radius.pill, backgroundColor: active ? colors.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}
            >
              <View>
                <Icon size={20} color={active ? colors.white : colors.ink2} strokeWidth={active ? 2.4 : 2} />
                {route.name === 'alerts' && activeReports.length > 0 && (
                  <View style={{ position: 'absolute', top: -5, right: -9, backgroundColor: colors.danger, borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: active ? colors.ink : colors.white }}>
                    <Text style={{ color: colors.white, fontFamily: fonts.sansBold, fontSize: 9.5 }}>{activeReports.length}</Text>
                  </View>
                )}
              </View>
              <Text style={{ fontFamily: fonts.sansSemi, fontSize: 11, color: active ? colors.white : colors.ink2, marginTop: 3 }}>{labels[route.name]}</Text>
            </Pressable>
          );
        })}
      </Glass>
      <Pressable onPress={() => router.push('/report')} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.94 : 1 }] }]}>
        <View style={[{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' }, shadows.float]}>
          <Megaphone size={24} color={colors.ink} strokeWidth={2.2} />
        </View>
      </Pressable>
    </View>
  );
}

export default function PassengerTabs() {
  return (
    <Tabs tabBar={(p) => <WassalniTabBar {...p} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="alerts" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
