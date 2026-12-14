import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { X } from './icons';
import { useApp } from '../state/AppContext';
import { Glass, LinePill, ReportTile, T } from './ui';
import { colors } from '../theme';
import { stationById } from '../data/network';
import type { StringKey } from '../i18n';

/** In-app banner when another passenger (or a driver) reports a problem. */
export function AlertBanner() {
  const { incoming, dismissIncoming, t, lang } = useApp();
  useEffect(() => {
    if (!incoming) return;
    const id = setTimeout(dismissIncoming, 12000);
    return () => clearTimeout(id);
  }, [incoming, dismissIncoming]);
  if (!incoming) return null;
  const st = incoming.stationId ? stationById[incoming.stationId] : null;
  return (
    <Pressable
      onPress={() => {
        dismissIncoming();
        router.push('/(passenger)/alerts');
      }}
      style={{ marginTop: 10 }}
    >
      <Glass dark style={{ borderRadius: 22, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <ReportTile report={incoming} size={42} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <T v="h3" color={colors.white}>{t(`t_${incoming.type}` as StringKey)}</T>
            {incoming.lineId && <LinePill lineId={incoming.lineId} size="sm" selected />}
          </View>
          <T v="caption" numberOfLines={2} color="#CFC9BF">
            {[st ? (lang === 'ar' ? st.nameAr : st.name) : null, incoming.comment].filter(Boolean).join(' — ')}
          </T>
        </View>
        <Pressable onPress={dismissIncoming} hitSlop={10} style={{ padding: 4 }}>
          <X size={18} color="#9C968C" />
        </Pressable>
      </Glass>
    </Pressable>
  );
}
