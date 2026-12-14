import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LocateFixed, MapPin, Search, ChevronRight } from '../../components/icons';
import LiveMap from '../../components/map/LiveMap';
import { useApp } from '../../state/AppContext';
import { AlertBanner } from '../../components/AlertBanner';
import { ArrivalRow } from '../../components/ArrivalRow';
import { Avatar, AvatarStack, Chip, Glass, IconButton, IllustrationTile, LinePill, LogoMark, Sheet, T, Tag } from '../../components/ui';
import { BusSide, StationShelter } from '../../components/illustrations';
import { colors, radius } from '../../theme';
import { lines, linesAtStation, stationById, stations } from '../../data/network';
import { arrivalsAt } from '../../lib/planner';
import { distance, fmtMeters, walkMinutes } from '../../lib/geo';

export default function PassengerMap() {
  const { t, lang, user, vehicles, reports, activeReports, now, origin, setDestination } = useApp();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<string | null>(null);
  const [lineFilter, setLineFilter] = useState<string | null>(null);

  const nearest = useMemo(() => stations.map((s) => ({ s, d: distance(origin, s) })).sort((a, b) => a.d - b.d)[0], [origin]);
  const station = selected ? stationById[selected] : nearest.s;
  const arrivals = useMemo(() => arrivalsAt(station.id, vehicles, reports, now).slice(0, 2), [station.id, vehicles, reports, now]);
  const servedLines = linesAtStation(station.id);
  const soon = arrivals.filter((a) => a.at - now < 10 * 60000).length;
  const nearbyReports = activeReports.filter((r) => r.lineId && servedLines.some((l) => l.id === r.lineId));
  const shown = lineFilter ? vehicles.filter((v) => v.lineId === lineFilter) : vehicles;
  const shownStations = lineFilter ? stations.filter((s) => lines.find((l) => l.id === lineFilter)?.stops.includes(s.id)) : stations;
  const name = lang === 'ar' ? station.nameAr : station.name;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LiveMap
        vehicles={shown}
        stations={shownStations}
        origin={origin}
        selectedStationId={station.id}
        onStationPress={setSelected}
        onLongPress={(p) => {
          setDestination({ ...p, label: lang === 'fr' ? 'Point choisi' : lang === 'ar' ? 'البلاصة المختارة' : 'Dropped pin' });
          router.push('/trip');
        }}
        topInset={insets.top + 150}
        bottomInset={380}
      />

      {/* Top controls */}
      <View style={{ position: 'absolute', top: insets.top + 6, left: 16, right: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={() => router.push('/(passenger)/profile')}>{user ? <Avatar name={user.name} size={44} /> : <LogoMark size={44} />}</Pressable>
          <Glass style={{ height: 40, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <MapPin size={15} color={colors.ink} />
            <T v="label" numberOfLines={1}>{origin.simulated ? 'Av. Habib Bourguiba' : t('myLocation')}</T>
          </Glass>
          <IconButton onPress={() => setSelected(null)}>
            <LocateFixed size={20} color={colors.ink} />
          </IconButton>
        </View>

        <Pressable onPress={() => router.push('/search')} style={{ marginTop: 12 }}>
          <Glass style={{ height: 56, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 18, gap: 10 }} intensity={60}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' }}>
              <Search size={19} color={colors.ink} strokeWidth={2.4} />
            </View>
            <T v="h3" style={{ flex: 1 }} color={colors.ink2}>{t('whereTo')}</T>
            {lang !== 'ar' && <T v="label" color={colors.muted}>{t('whereToAr')}</T>}
          </Glass>
        </Pressable>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
          <Chip label={t('allLines')} tone={lineFilter ? 'dark' : 'accent'} onPress={() => setLineFilter(null)} />
          {lines.map((l) => (
            <Chip
              key={l.id}
              tone={lineFilter === l.id ? 'accent' : 'dark'}
              onPress={() => setLineFilter(lineFilter === l.id ? null : l.id)}
              icon={<View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: l.color === '#111111' ? '#9A9AA2' : l.color }} />}
              label={l.code}
            />
          ))}
        </ScrollView>
        <AlertBanner />
      </View>

      {/* Station sheet — "event card" layout: poster, title, meta chips, list, social proof */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <Sheet style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 12) + 86 }}>
          <Pressable onPress={() => router.push({ pathname: '/station/[id]', params: { id: station.id } })}>
            <IllustrationTile style={{ height: 112 }}>
              <View style={{ position: 'absolute', right: 10, bottom: 2 }}>
                <StationShelter width={140} codes={servedLines.map((l) => l.code)} />
              </View>
              <View style={{ position: 'absolute', left: -14, bottom: 6 }}>
                <BusSide width={170} code={servedLines[0]?.code} />
              </View>
              <View style={{ position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 6 }}>
                <Tag label={t('arrivingSoon', { n: soon }).toUpperCase()} tone="live" />
                <Tag label={selected ? t('stations') : t('nearestStation')} tone="dark" />
              </View>
            </IllustrationTile>
          </Pressable>

          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 12 }}>
            <View style={{ flex: 1 }}>
              <T v="h1" numberOfLines={1}>{name}</T>
              <T v="caption" style={{ marginTop: 2 }}>
                {fmtMeters(distance(origin, station))} · {Math.max(1, Math.round(walkMinutes(origin, station)))} {t('min')} {t('walk').toLowerCase()}
              </T>
            </View>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {servedLines.slice(0, 3).map((l) => (
                <LinePill key={l.id} lineId={l.id} size="sm" />
              ))}
            </View>
          </View>

          <View style={{ marginTop: 4 }}>
            {arrivals.map((a) => (
              <ArrivalRow key={`${a.lineId}${a.direction}`} a={a} />
            ))}
          </View>

          <Pressable
            onPress={() => router.push({ pathname: '/station/[id]', params: { id: station.id } })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.field, borderRadius: radius.md, padding: 10, marginTop: 4 }}
          >
            <AvatarStack count={Math.max(1, nearbyReports.reduce((s, r) => s + r.confirmations, 0))} />
            <View style={{ flex: 1 }}>
              <T v="label" numberOfLines={1}>
                {nearbyReports.length ? `${t('alerts')} (${nearbyReports.length}) · ${t('lines')} ${servedLines.map((l) => l.code).join(', ')}` : t('noAlerts')}
              </T>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>
        </Sheet>
      </View>
    </View>
  );
}
