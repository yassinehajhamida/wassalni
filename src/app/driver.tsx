/**
 * Driver space. The driver's phone is the bus GPS: once the service starts, its position is
 * pushed every few seconds and passengers see the bus move live. Drivers can declare a breakdown,
 * which instantly removes the bus from trip suggestions and alerts passengers.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useApp } from '../state/AppContext';
import { backend } from '../services';
import { onDriverFix, startBroadcast, stopBroadcast } from '../services/driverTracking';
import LiveMap from '../components/map/LiveMap';
import { Avatar, Button, Card, Glass, IllustrationTile, LinePill, ReportTile, Segmented, Sheet, T, Tag, noOutline } from '../components/ui';
import { BusFront, ReportIcon } from '../components/illustrations';
import { Gauge, LogOut, MapPin, Play, Radio, Square, Timer } from '../components/icons';
import { colors, fonts, radius, shadows } from '../theme';
import { lineById, lines, pathOf, stationById, stopsOf, terminusOf } from '../data/network';
import { project } from '../lib/geo';
import { timeAgo, type StringKey } from '../i18n';
import type { Direction, Station } from '../types';

type Fix = { lat: number; lng: number; speedKmh: number | null; at: number; error?: string };

export default function DriverHome() {
  const { t, lang, user, signOut, vehicles, activeReports, now } = useApp();
  const insets = useSafeAreaInsets();
  const [busCode, setBusCode] = useState('C2384');
  const [lineId, setLineId] = useState(lines[0].id);
  const [direction, setDirection] = useState<Direction>(0);
  const [onDuty, setOnDuty] = useState(false);
  const [mode, setMode] = useState<'background' | 'foreground' | null>(null);
  const [fix, setFix] = useState<Fix | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const off = onDriverFix(setFix);
    return () => {
      off();
    };
  }, []);

  const line = lineById[lineId];
  const myVehicle = vehicles.find((v) => v.mine);
  const broken = myVehicle?.status === 'breakdown';
  const nextStop: Station | null = useMemo(() => {
    if (!fix) return null;
    const path = pathOf(lineId, direction);
    const pr = project(path, fix);
    const idx = path.cum.findIndex((c) => c > pr.along + 25);
    return idx >= 0 ? stationById[stopsOf(line, direction)[idx]] : null;
  }, [fix, lineId, direction, line]);
  const myReports = activeReports.filter((r) => (myVehicle && r.vehicleId === myVehicle.id) || (onDuty && r.lineId === lineId));

  const start = async () => {
    setBusy(true);
    setErr(null);
    try {
      await backend.startShift({ busCode: busCode.trim().toUpperCase(), lineId, direction });
      const m = await startBroadcast();
      setMode(m);
      setOnDuty(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      const m = (e as Error).message;
      setErr(m === 'locationDenied' ? t('locationDenied') : m);
      await backend.endShift().catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    await stopBroadcast();
    await backend.endShift();
    setOnDuty(false);
    setFix(null);
  };

  const declare = async (type: 'breakdown' | 'crowded' | 'delay') => {
    const go = async () => {
      await backend.createReport({ type, lineId, vehicleId: myVehicle?.id ?? null, lat: fix?.lat, lng: fix?.lng, stationId: nextStop?.id ?? null });
      if (type === 'breakdown') await backend.setVehicleStatus('breakdown');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    };
    if (type === 'breakdown' && Platform.OS !== 'web') {
      Alert.alert(t('declareBreakdown'), lineById[lineId].name, [
        { text: '✕', style: 'cancel' },
        { text: t('declareBreakdown'), style: 'destructive', onPress: go },
      ]);
    } else await go();
  };

  const resume = async () => {
    await backend.setVehicleStatus('in_service');
    for (const r of myReports.filter((x) => x.type === 'breakdown' && x.byDriver)) await backend.resolveReport(r.id);
  };

  // ------------------------------------------------------------------ off duty
  if (!onDuty) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.night }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 110 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={user?.name} size={46} />
            <View style={{ flex: 1 }}>
              <T v="caption" color={colors.nightText}>{t('hello')} · {user?.driverCode}</T>
              <T v="h2" color={colors.white}>{user?.name}</T>
            </View>
            <Pressable onPress={async () => { await signOut(); router.replace('/welcome'); }} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.night3, alignItems: 'center', justifyContent: 'center' }}>
              <LogOut size={18} color={colors.white} />
            </Pressable>
          </View>

          <T v="title" color={colors.white} style={{ marginTop: 22 }}>{t('readyShift')}</T>
          <Tag label={t('offDuty').toUpperCase()} tone="est" style={{ marginTop: 8 }} />

          <IllustrationTile tone="brand" style={{ height: 220, marginTop: 16, borderRadius: 32 }}>
            <BusFront width={150} code={line.code} fleet={busCode} />
            <View style={{ position: 'absolute', top: 14, left: 14 }}>
              <LinePill lineId={lineId} size="md" />
            </View>
          </IllustrationTile>

          <Card dark style={{ marginTop: 14 }}>
            <T v="overline" color={colors.nightText}>{t('busNumber')}</T>
            <TextInput
              value={busCode}
              onChangeText={setBusCode}
              autoCapitalize="characters"
              style={{ marginTop: 8, height: 56, borderRadius: radius.md, backgroundColor: colors.night3, paddingHorizontal: 16, fontFamily: fonts.sansHeavy, fontSize: 22, letterSpacing: 2, color: colors.white, ...noOutline }}
            />
            <T v="overline" color={colors.nightText} style={{ marginTop: 18 }}>{t('chooseLine')}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {lines.map((l) => (
                <Pressable key={l.id} onPress={() => setLineId(l.id)}>
                  <LinePill lineId={l.id} size="lg" selected={lineId === l.id} />
                </Pressable>
              ))}
            </View>
            <T v="caption" color={colors.nightText} style={{ marginTop: 8 }}>{lang === 'ar' && line.nameAr ? line.nameAr : line.name}</T>
            <T v="overline" color={colors.nightText} style={{ marginTop: 18, marginBottom: 10 }}>{t('chooseDirection')}</T>
            <Segmented
              dark
              value={String(direction) as '0' | '1'}
              onChange={(k) => setDirection(Number(k) as Direction)}
              options={([0, 1] as Direction[]).map((d) => {
                const term = terminusOf(line, d);
                return { key: String(d) as '0' | '1', label: `→ ${lang === 'ar' ? term.nameAr : term.name}` };
              })}
            />
          </Card>
          {err && <T v="label" color="#FF8A8A" style={{ marginTop: 12 }}>{err}</T>}
        </ScrollView>
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 14 }}>
          <Button label={t('startService')} variant="accent" icon={<Play size={18} color={colors.ink} fill={colors.ink} />} onPress={start} loading={busy} />
        </View>
      </View>
    );
  }

  // ------------------------------------------------------------------ on duty
  const secAgo = fix ? Math.max(0, Math.round((now - fix.at) / 1000)) : null;
  const term = terminusOf(line, direction);
  const stats = [
    { icon: <MapPin size={15} color={colors.yellow} />, k: t('nextStop'), v: nextStop ? (lang === 'ar' ? nextStop.nameAr : nextStop.name) : '—' },
    { icon: <Gauge size={15} color={colors.yellow} />, k: t('speed'), v: fix?.speedKmh != null ? `${Math.round(fix.speedKmh)} km/h` : '—' },
    { icon: <Timer size={15} color={colors.yellow} />, k: t('lastSent'), v: secAgo != null ? `${secAgo}s` : '…' },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: colors.night }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '46%', overflow: 'hidden' }}>
        <LiveMap
          dark
          vehicles={vehicles.filter((v) => v.lineId === lineId)}
          stations={stopsOf(line, direction).map((id) => stationById[id])}
          routes={[{ coords: pathOf(lineId, direction).points, color: colors.yellow, width: 7 }]}
          highlightVehicleId={myVehicle?.id ?? null}
          selectedStationId={nextStop?.id ?? null}
          focus={fix ? [fix, ...(nextStop ? [nextStop] : [])] : pathOf(lineId, direction).points}
          topInset={insets.top + 60}
          bottomInset={50}
        />
      </View>
      <View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', alignItems: 'center' }}>
        <Glass dark style={{ height: 40, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: broken ? colors.danger : colors.ok }} />
          <T v="label" color={colors.white}>{broken ? t('t_breakdown') : t('onDuty')}</T>
        </Glass>
        <View style={{ flex: 1 }} />
        <LinePill lineId={lineId} size="lg" selected />
      </View>

      <Sheet dark style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: '40%' }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 100 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <IllustrationTile tone="brand" style={{ width: 84, height: 84, borderRadius: 24 }}>
              <BusFront width={62} code={line.code} fleet={busCode} broken={broken} />
            </IllustrationTile>
            <View style={{ flex: 1 }}>
              <T v="h1" color={colors.white}>{busCode.toUpperCase()}</T>
              <T v="bodyMed" color={colors.white}>{t('towards')} {lang === 'ar' ? term.nameAr : term.name}</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <Radio size={13} color={colors.ok} />
                <T v="caption" color={colors.nightText}>{t('gpsSharing')} · {mode === 'background' ? 'background' : 'foreground'}</T>
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            {stats.map((s) => (
              <View key={s.k} style={{ flex: 1, backgroundColor: colors.night2, borderRadius: 20, padding: 12, gap: 6 }}>
                {s.icon}
                <T v="caption" color={colors.nightText}>{s.k}</T>
                <T v="h3" numberOfLines={1} color={colors.white}>{s.v}</T>
              </View>
            ))}
          </View>
          {fix?.error && <T v="caption" color="#FF8A8A" style={{ marginTop: 8 }}>{fix.error}</T>}

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            {broken ? (
              <Button label={t('resumeService')} variant="ok" onPress={resume} style={{ flex: 1 }} />
            ) : (
              <>
                <Pressable onPress={() => declare('breakdown')} style={({ pressed }) => [{ flex: 1.25, backgroundColor: colors.danger, borderRadius: 24, padding: 14, gap: 10, transform: [{ scale: pressed ? 0.98 : 1 }] }, shadows.float]}>
                  <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
                    <ReportIcon type="breakdown" size={32} />
                  </View>
                  <T v="h3" color={colors.white}>{t('declareBreakdown')}</T>
                </Pressable>
                <View style={{ flex: 1, gap: 10 }}>
                  {(['crowded', 'delay'] as const).map((k) => (
                    <Pressable key={k} onPress={() => declare(k)} style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.night2, borderRadius: 20, paddingHorizontal: 12, opacity: pressed ? 0.8 : 1 }]}>
                      <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: colors.yellowTint, alignItems: 'center', justifyContent: 'center' }}>
                        <ReportIcon type={k} size={22} />
                      </View>
                      <T v="label" color={colors.white} style={{ flex: 1 }}>{k === 'crowded' ? t('declareFull') : t('declareDelay')}</T>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
          </View>

          <T v="overline" color={colors.nightText} style={{ marginTop: 22, marginBottom: 8 }}>{t('reportsOnMyBus')}</T>
          {myReports.length === 0 && <T v="caption" color={colors.nightText}>—</T>}
          {myReports.map((r) => (
            <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.night2, borderRadius: 20, padding: 10, marginBottom: 8 }}>
              <ReportTile report={r} size={40} />
              <View style={{ flex: 1 }}>
                <T v="h3" color={colors.white}>{t(`t_${r.type}` as StringKey)}{r.byDriver ? ` · ${t('byDriver')}` : ''}</T>
                <T v="caption" color={colors.nightText} numberOfLines={1}>
                  {timeAgo(lang, r.createdAt, now)} · {r.confirmations} {t('confirmations')}{r.comment ? ` · ${r.comment}` : ''}
                </T>
              </View>
              <Button small variant="ghostDark" label={t('resolve')} onPress={() => backend.resolveReport(r.id)} />
            </View>
          ))}
        </ScrollView>
      </Sheet>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 14 }}>
        <Button label={t('endService')} variant="light" icon={<Square size={14} color={colors.ink} fill={colors.ink} />} onPress={stop} />
      </View>
    </View>
  );
}
