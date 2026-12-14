/**
 * Trip planner: which bus to take, which station to walk to,
 * when the bus reaches it (from its live GPS position) and when you arrive.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Footprints, X } from '../components/icons';
import LiveMap from '../components/map/LiveMap';
import type { MapRoute } from '../components/map/markers';
import { useApp } from '../state/AppContext';
import { Button, Glass, IconButton, LinePill, ReportTile, Segmented, Sheet, T, Tag } from '../components/ui';
import { BusFront, StationShelter } from '../components/illustrations';
import { minutesUntil } from '../components/ArrivalRow';
import { colors, radius } from '../theme';
import { lineById, pathOf, stationById, stations, stopsOf, terminusOf } from '../data/network';
import { planTrips, walkOnlyMinutes } from '../lib/planner';
import { fmtMeters, fmtTime } from '../lib/geo';
import { notifyLocal } from '../services/notifications';
import type { BusLeg, LatLng, TripOption, WalkLeg } from '../types';
import type { StringKey } from '../i18n';

type SortKey = 'fast' | 'walk' | 'changes';

function busPathCoords(leg: BusLeg): LatLng[] {
  const stops = stopsOf(lineById[leg.lineId], leg.direction);
  return pathOf(leg.lineId, leg.direction).points.slice(stops.indexOf(leg.fromStationId), stops.indexOf(leg.toStationId) + 1);
}

function routesFor(o: TripOption): MapRoute[] {
  return o.legs.map((l) =>
    l.kind === 'walk'
      ? { coords: [l.from, l.to], color: colors.ink, dashed: true, width: 4 }
      : { coords: busPathCoords(l), color: lineById[l.lineId].color, width: 7 },
  );
}

function LegStrip({ o }: { o: TripOption }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
      {o.legs.map((l, i) => {
        if (l.kind === 'walk' && l.meters < 30) return null;
        return (
          <React.Fragment key={i}>
            {i > 0 && <View style={{ width: 10, height: 2, borderRadius: 1, backgroundColor: colors.line }} />}
            {l.kind === 'walk' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.field, borderRadius: radius.pill, height: 24, paddingHorizontal: 8 }}>
                <Footprints size={13} color={colors.ink2} />
                <T v="label" style={{ fontSize: 12 }}>{String(Math.max(1, Math.round(l.minutes)))}</T>
              </View>
            ) : (
              <LinePill lineId={l.lineId} size="sm" />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

function OptionCard({ o, best, selected, onPress }: { o: TripOption; best: boolean; selected: boolean; onPress: () => void }) {
  const { t, now } = useApp();
  const firstBus = o.legs.find((l): l is BusLeg => l.kind === 'bus')!;
  const busMin = minutesUntil(firstBus.boardAt, now);
  const leaveMin = minutesUntil(o.leaveAt, now);
  return (
    <Pressable onPress={onPress}>
      <View style={{ backgroundColor: selected ? colors.white : colors.bg, borderRadius: radius.lg, padding: 14, borderWidth: 1.5, borderColor: selected ? colors.ink : 'transparent', marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 9 }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {best && <Tag label={t('best').toUpperCase()} tone="accent" />}
              {o.live ? <Tag label={t('live')} tone="live" /> : <Tag label={t('scheduled')} tone="est" />}
              {o.transfers > 0 && <Tag label={`${o.transfers} ${t('transfer')}`} tone="est" />}
            </View>
            <LegStrip o={o} />
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
              <T v="number" style={{ fontSize: 34, lineHeight: 36 }}>{String(Math.round(o.totalMin))}</T>
              <T v="caption">{t('min')}</T>
            </View>
            <T v="caption">{t('arriveAt')} {fmtTime(o.arriveAt)}</T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line }}>
          <T v="label" color={busMin <= 3 ? colors.danger : colors.ink}>{t('busIn')} {busMin} {t('min')}</T>
          <T v="caption" numberOfLines={1} style={{ flex: 1 }}> · {stationById[firstBus.fromStationId].name}</T>
          <T v="label" color={leaveMin === 0 ? colors.danger : colors.ok}>{leaveMin === 0 ? t('leaveNow') : `${t('leaveAt')} ${fmtTime(o.leaveAt)}`}</T>
        </View>
        {o.warnings.map((w) => (
          <View key={w.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <ReportTile report={w} size={26} />
            <T v="caption" numberOfLines={1} color={colors.danger} style={{ flex: 1 }}>
              {t(`t_${w.type}` as StringKey)}{w.lineId ? ` · ${lineById[w.lineId].code}` : ''}{w.comment ? ` — ${w.comment}` : ''}
            </T>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

function Steps({ o }: { o: TripOption }) {
  const { t, lang, now } = useApp();
  const name = (id: string) => (lang === 'ar' ? stationById[id].nameAr : stationById[id].name);
  return (
    <View style={{ backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, marginTop: -4, marginBottom: 12, borderWidth: 1.5, borderColor: colors.line }}>
      {o.legs.map((l, i) => {
        if (l.kind === 'walk') {
          const w = l as WalkLeg;
          if (w.meters < 30) return null;
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 8, alignItems: 'center' }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center' }}>
                <Footprints size={20} color={colors.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="h3">{t('walkTo')} {w.toLabel}</T>
                <T v="caption">{Math.max(1, Math.round(w.minutes))} {t('min')} · {fmtMeters(w.meters)}</T>
              </View>
            </View>
          );
        }
        const b = l as BusLeg;
        const line = lineById[b.lineId];
        const term = terminusOf(line, b.direction);
        return (
          <View key={i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 8 }}>
            <View style={{ width: 44, alignItems: 'center' }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.yellowTint, alignItems: 'center', justifyContent: 'center' }}>
                <BusFront width={30} code={line.code} />
              </View>
              <View style={{ flex: 1, width: 4, backgroundColor: line.color, borderRadius: 2, marginTop: 6, minHeight: 40 }} />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <View>
                <T v="h3">{name(b.fromStationId)}</T>
                <T v="caption">{t('takeBus')} {line.code} {t('towards')} {lang === 'ar' ? term.nameAr : term.name}</T>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {b.live ? <Tag label={t('live')} tone="live" /> : <Tag label={t('scheduled')} tone="est" />}
                <T v="label">{fmtTime(b.boardAt)} · {minutesUntil(b.boardAt, now)} {t('min')}{b.busCode ? ` · ${b.busCode}` : ''}</T>
              </View>
              <T v="caption">{b.stopIds.length - 1} {t('stops')} · {b.stopIds.slice(1, -1).map(name).join(' · ') || '—'}</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <StationShelter width={48} codes={[line.code]} />
                <T v="h3">{t('getOff')} {name(b.toStationId)} · {fmtTime(b.alightAt)}</T>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default function Trip() {
  const { t, destination, origin, vehicles, reports, now, activeTrip, setActiveTrip } = useApp();
  const insets = useSafeAreaInsets();
  const [selId, setSelId] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>('fast');
  const warned = useRef<string | null>(null);

  const planned = useMemo(() => (destination ? planTrips(origin, destination, vehicles, reports, now) : []), [destination, origin, vehicles, reports, now]);
  const options = useMemo(() => {
    const o = [...planned];
    if (sort === 'walk') o.sort((a, b) => a.walkMin - b.walkMin || a.arriveAt - b.arriveAt);
    if (sort === 'changes') o.sort((a, b) => a.transfers - b.transfers || a.arriveAt - b.arriveAt);
    return o;
  }, [planned, sort]);
  const fastestId = planned[0]?.id;
  const selected = options.find((o) => o.id === (selId ?? activeTrip?.id)) ?? options[0];
  const tracking = !!activeTrip && selected?.id === activeTrip.id;
  const walkOnly = destination ? walkOnlyMinutes(origin, destination) : null;
  const firstBus = selected?.legs.find((l): l is BusLeg => l.kind === 'bus');
  const liveCount = vehicles.filter((v) => v.status === 'in_service').length;

  useEffect(() => {
    if (!tracking || !selected || !firstBus) return;
    setActiveTrip(selected);
    const m = minutesUntil(firstBus.boardAt, now);
    const key = `${selected.id}:${firstBus.vehicleId}`;
    if (m <= 2 && warned.current !== key) {
      warned.current = key;
      notifyLocal(t('busApproaching'), t('busApproachingBody', { line: lineById[firstBus.lineId].code, station: stationById[firstBus.fromStationId].name, min: Math.max(1, m) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, tracking]);

  if (!destination) return <Redirect href="/(passenger)" />;

  const focus: LatLng[] = selected ? [origin, destination, ...selected.legs.flatMap((l) => (l.kind === 'bus' ? busPathCoords(l) : []))] : [origin, destination];
  const shownVehicles = selected ? vehicles.filter((v) => selected.legs.some((l) => l.kind === 'bus' && l.lineId === v.lineId && l.direction === v.direction)) : vehicles;
  const usedStations = selected ? stations.filter((s) => selected.legs.some((l) => l.kind === 'bus' && l.stopIds.includes(s.id))) : stations;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '52%', overflow: 'hidden' }}>
        <LiveMap
          vehicles={shownVehicles}
          stations={usedStations}
          routes={selected ? routesFor(selected) : []}
          origin={origin}
          destination={destination}
          highlightVehicleId={firstBus?.vehicleId ?? null}
          selectedStationId={firstBus?.fromStationId ?? null}
          focus={focus}
          topInset={insets.top + 70}
          bottomInset={40}
        />
      </View>
      <View style={{ position: 'absolute', top: insets.top + 6, left: 16, right: 16, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <IconButton onPress={() => router.back()}>
          <ChevronLeft size={22} color={colors.ink} />
        </IconButton>
        <Glass style={{ flex: 1, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.busBlue }} />
            <T v="caption" numberOfLines={1}>{origin.simulated ? 'Av. Habib Bourguiba' : t('myLocation')}</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
            <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: colors.orange }} />
            <T v="h3" numberOfLines={1}>{destination.label}</T>
          </View>
        </Glass>
      </View>

      <Sheet style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: '46%' }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 100 }}>
          <T v="title" center>{t('waysToGo')}</T>
          <T v="caption" center style={{ marginTop: 2 }}>
            {t('liveFrom', { n: liveCount })}
            {walkOnly != null ? ` · ${t('walkInstead', { min: Math.round(walkOnly) })}` : ''}
          </T>
          <Segmented
            style={{ marginTop: 14, marginBottom: 14 }}
            value={sort}
            onChange={setSort}
            options={[{ key: 'fast', label: t('sortFastest') }, { key: 'walk', label: t('sortLessWalk') }, { key: 'changes', label: t('sortFewer') }]}
          />
          {options.length === 0 && (
            <View style={{ alignItems: 'center', gap: 12, paddingVertical: 20 }}>
              <StationShelter width={170} codes={['?']} />
              <T v="body" center>{t('noRoutes')}</T>
            </View>
          )}
          {options.map((o) => (
            <View key={o.id}>
              <OptionCard o={o} best={o.id === fastestId} selected={o.id === selected?.id} onPress={() => setSelId(o.id)} />
              {o.id === selected?.id && <Steps o={o} />}
            </View>
          ))}
        </ScrollView>
      </Sheet>

      {selected && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 14 }}>
          {tracking ? (
            <Glass dark style={{ borderRadius: 28, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' }}>
                <BusFront width={34} code={firstBus ? lineById[firstBus.lineId].code : ''} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="h3" color={colors.yellow}>{t('following')}</T>
                <T v="caption" color="#CFC9BF">{firstBus && `${t('busIn')} ${minutesUntil(firstBus.boardAt, now)} ${t('min')} · ${t('arriveAt')} ${fmtTime(selected.arriveAt)}`}</T>
              </View>
              <Pressable onPress={() => setActiveTrip(null)} hitSlop={10} style={{ padding: 8 }}>
                <X size={18} color="#9C968C" />
              </Pressable>
            </Glass>
          ) : (
            <Button label={t('startTripArrive', { time: fmtTime(selected.arriveAt) })} onPress={() => setActiveTrip(selected)} />
          )}
        </View>
      )}
    </View>
  );
}
