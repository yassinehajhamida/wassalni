/** Passenger report: tells every other user following the line that something is wrong. */
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Check, X } from '../components/icons';
import { useApp } from '../state/AppContext';
import { backend } from '../services';
import { BrandGradient, Button, IconButton, IllustrationTile, LinePill, T, noOutline } from '../components/ui';
import { BusFront, BusGlyph, ReportIcon, StationShelter } from '../components/illustrations';
import { colors, fonts, radius, shadows } from '../theme';
import { lineById, lines, stations } from '../data/network';
import { distance } from '../lib/geo';
import type { ReportType } from '../types';
import type { StringKey } from '../i18n';

const TYPES: ReportType[] = ['breakdown', 'accident', 'crowded', 'delay', 'comfort', 'other'];

export default function ReportScreen() {
  const { t, user, origin, vehicles } = useApp();
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<ReportType | null>(null);
  const [lineId, setLineId] = useState<string | null>(null);
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const sortedLines = useMemo(() => {
    const near = (id: string) => Math.min(...vehicles.filter((v) => v.lineId === id).map((v) => distance(origin, v)), 1e9);
    return [...lines].sort((a, b) => near(a.id) - near(b.id));
  }, [vehicles, origin]);
  const nearBuses = useMemo(
    () => (lineId ? vehicles.filter((v) => v.lineId === lineId).sort((a, b) => distance(origin, a) - distance(origin, b)).slice(0, 3) : []),
    [lineId, vehicles, origin],
  );
  const nearestStation = useMemo(() => stations.map((s) => ({ s, d: distance(origin, s) })).sort((a, b) => a.d - b.d)[0], [origin]);

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: 20, paddingTop: insets.top + 12 }}>
        <IconButton onPress={() => router.back()}>
          <X size={20} color={colors.ink} />
        </IconButton>
        <IllustrationTile style={{ height: 220, marginTop: 18, borderRadius: 32 }}>
          <BusFront width={130} code="?" />
        </IllustrationTile>
        <T v="title" style={{ marginTop: 20 }}>{t('reportTitle')}</T>
        <T v="body" style={{ marginTop: 8 }}>{t('reportNeedsAccount')}</T>
        <Button label={t('signUp')} onPress={() => router.replace('/auth/passenger')} style={{ marginTop: 22 }} />
      </View>
    );
  }

  const send = async () => {
    if (!type) return;
    setBusy(true);
    setErr(null);
    try {
      await backend.createReport({
        type, lineId, vehicleId, comment: comment.trim() || null,
        stationId: nearestStation.d < 500 ? nearestStation.s.id : null,
        lat: origin.lat, lng: origin.lng,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setDone(true);
      setTimeout(() => router.back(), 1600);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <BrandGradient style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 18 }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Check size={30} color={colors.yellow} strokeWidth={3} />
        </View>
        <StationShelter width={220} codes={lineId ? [lineById[lineId].code] : ['!']} />
        <T v="title" center>{t('reportThanks')}</T>
      </BrandGradient>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 110 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          <IconButton onPress={() => router.back()}>
            <X size={20} color={colors.ink} />
          </IconButton>
        </View>
        <T v="title">{t('reportTitle')}</T>
        <T v="body" style={{ marginTop: 6 }}>{t('reportSub')}</T>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
          {TYPES.map((k) => {
            const on = type === k;
            return (
              <Pressable
                key={k}
                onPress={() => setType(k)}
                style={[
                  { width: '31%', flexGrow: 1, aspectRatio: 1, borderRadius: radius.lg, backgroundColor: on ? colors.yellow : colors.white, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 6 },
                  on ? shadows.float : shadows.card,
                ]}
              >
                <View style={{ width: 54, height: 54, borderRadius: 18, backgroundColor: on ? 'rgba(255,255,255,0.7)' : colors.yellowTint, alignItems: 'center', justifyContent: 'center' }}>
                  <ReportIcon type={k} size={34} />
                </View>
                <T v="label" center>{t(`t_${k}` as StringKey)}</T>
              </Pressable>
            );
          })}
        </View>

        <T v="overline" style={{ marginTop: 24, marginBottom: 10 }}>{t('reportLine')}</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
          {sortedLines.map((l) => (
            <Pressable
              key={l.id}
              onPress={() => {
                setLineId(l.id === lineId ? null : l.id);
                setVehicleId(null);
              }}
            >
              <LinePill lineId={l.id} size="lg" selected={lineId === l.id} />
            </Pressable>
          ))}
        </ScrollView>

        {lineId && (
          <>
            <T v="overline" style={{ marginTop: 22, marginBottom: 10 }}>{t('reportBus')}</T>
            <View style={{ backgroundColor: colors.white, borderRadius: radius.lg, paddingHorizontal: 14, ...shadows.card }}>
              {[...nearBuses, null].map((v, i) => {
                const on = v ? vehicleId === v.id : vehicleId === null;
                return (
                  <Pressable key={v?.id ?? 'none'} onPress={() => setVehicleId(v?.id ?? null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
                    <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: colors.yellowTint, alignItems: 'center', justifyContent: 'center' }}>
                      {v ? <BusGlyph size={26} broken={v.status !== 'in_service'} /> : <T v="h3">?</T>}
                    </View>
                    <T v="h3" style={{ flex: 1 }}>{v ? v.busCode : t('anyBus')}</T>
                    {v && <T v="caption">{Math.round(distance(origin, v))} m</T>}
                    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 7 : 2, borderColor: on ? colors.ink : colors.line }} />
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <View style={{ marginTop: 16, backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, ...shadows.card }}>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder={t('reportComment')}
            placeholderTextColor={colors.faint}
            multiline
            maxLength={280}
            style={[{ minHeight: 70, fontFamily: fonts.sans, fontSize: 15, color: colors.ink, textAlignVertical: 'top' }, noOutline]}
          />
        </View>
        {err && <T v="label" color={colors.danger} style={{ marginTop: 10 }}>{err}</T>}
      </ScrollView>
      <View style={{ position: 'absolute', left: 18, right: 18, bottom: insets.bottom + 14 }}>
        <Button label={t('reportSend')} onPress={send} loading={busy} disabled={!type} />
      </View>
    </View>
  );
}
