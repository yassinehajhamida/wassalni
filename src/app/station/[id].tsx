import React, { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, X } from '../../components/icons';
import { useApp } from '../../state/AppContext';
import { ArrivalRow } from '../../components/ArrivalRow';
import { AvatarStack, Button, Card, Divider, IconButton, IllustrationTile, LinePill, ReportTile, T, Tag } from '../../components/ui';
import { BusSide, StationShelter } from '../../components/illustrations';
import { colors } from '../../theme';
import { lineById, linesAtStation, stationById } from '../../data/network';
import { arrivalsAt } from '../../lib/planner';
import { distance, fmtMeters } from '../../lib/geo';
import { timeAgo, type StringKey } from '../../i18n';

export default function StationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, vehicles, reports, activeReports, now, origin, setDestination } = useApp();
  const insets = useSafeAreaInsets();
  const s = stationById[id ?? ''];
  const arrivals = useMemo(() => (s ? arrivalsAt(s.id, vehicles, reports, now) : []), [s, vehicles, reports, now]);
  if (!s) return null;
  const lines = linesAtStation(s.id);
  const local = activeReports.filter((r) => r.stationId === s.id || (r.lineId && lines.some((l) => l.id === r.lineId)));
  const live = arrivals.filter((a) => a.live).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 110 }}>
        <IllustrationTile tone="brand" style={{ height: 250, borderRadius: 32 }}>
          <View style={{ position: 'absolute', right: 6, bottom: 8 }}>
            <StationShelter width={230} codes={lines.map((l) => l.code)} label={s.name.split(' ').slice(-1)[0]} />
          </View>
          <View style={{ position: 'absolute', left: -20, bottom: 12 }}>
            <BusSide width={190} code={lines[0]?.code} />
          </View>
          <Tag label={`${live} ${t('live')}`} tone="live" style={{ position: 'absolute', top: 16, left: 16 }} />
          <IconButton onPress={() => router.back()} style={{ position: 'absolute', top: 10, right: 10 }}>
            <X size={20} color={colors.ink} />
          </IconButton>
        </IllustrationTile>

        <View style={{ marginTop: 16, paddingHorizontal: 4 }}>
          <T v="title">{lang === 'ar' ? s.nameAr : s.name}</T>
          <T v="h3" color={colors.muted} style={{ marginTop: 2 }}>{lang === 'ar' ? s.name : s.nameAr}</T>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
            {lines.map((l) => (
              <LinePill key={l.id} lineId={l.id} />
            ))}
            <View style={{ backgroundColor: colors.field, borderRadius: 999, paddingHorizontal: 12, height: 30, justifyContent: 'center' }}>
              <T v="label">{fmtMeters(distance(origin, s))}</T>
            </View>
          </View>
        </View>

        <Card style={{ marginTop: 16 }}>
          <T v="overline">{t('nextBuses')}</T>
          {arrivals.map((a, i) => (
            <View key={`${a.lineId}${a.direction}`}>
              {i > 0 && <Divider />}
              <ArrivalRow a={a} />
            </View>
          ))}
        </Card>

        {local.length > 0 && (
          <Card style={{ marginTop: 12 }}>
            <T v="overline" style={{ marginBottom: 6 }}>{t('alerts')}</T>
            {local.map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
                <ReportTile report={r} size={40} />
                <View style={{ flex: 1 }}>
                  <T v="h3">{t(`t_${r.type}` as StringKey)}{r.lineId ? ` · ${lineById[r.lineId].code}` : ''}</T>
                  <T v="caption" numberOfLines={1}>{timeAgo(lang, r.createdAt, now)}{r.comment ? ` · ${r.comment}` : ''}</T>
                </View>
                <AvatarStack count={r.confirmations} size={22} />
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 14 }}>
        <Button
          label={t('goHere')}
          icon={<ArrowRight size={18} color={colors.white} />}
          onPress={() => {
            setDestination({ lat: s.lat, lng: s.lng, label: lang === 'ar' ? s.nameAr : s.name, stationId: s.id });
            router.replace('/trip');
          }}
        />
      </View>
    </View>
  );
}
