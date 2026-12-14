import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin, Search as SearchIcon, X } from '../components/icons';
import { useApp } from '../state/AppContext';
import { IconButton, LinePill, Segmented, T, noOutline } from '../components/ui';
import { StationGlyph } from '../components/illustrations';
import { colors, fonts, radius, shadows } from '../theme';
import { linesAtStation, places, stations } from '../data/network';
import { distance, fmtMeters } from '../lib/geo';
import type { Destination } from '../types';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export default function Search() {
  const { t, lang, origin, setDestination } = useApp();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'stations' | 'places'>('stations');

  const match = (name: string, nameAr: string) => !q || norm(name).includes(norm(q)) || nameAr.includes(q);
  const st = useMemo(() => stations.filter((s) => match(s.name, s.nameAr)).sort((a, b) => distance(origin, a) - distance(origin, b)), [q, origin]); // eslint-disable-line react-hooks/exhaustive-deps
  const pl = useMemo(() => places.filter((p) => match(p.name, p.nameAr)).sort((a, b) => distance(origin, a) - distance(origin, b)), [q, origin]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (d: Destination) => {
    setDestination(d);
    router.replace('/trip');
  };

  const Row = ({ onPress, icon, title, sub, right, extra }: { onPress: () => void; icon: React.ReactNode; title: string; sub: string; right: string; extra?: React.ReactNode }) => (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, opacity: pressed ? 0.6 : 1 }]}>
      <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: colors.yellowTint, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <T v="h3" numberOfLines={1}>{title}</T>
        <T v="caption" numberOfLines={1}>{sub}</T>
        {extra}
      </View>
      <T v="label" color={colors.muted}>{right}</T>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 8 }}>
      <View style={{ paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T v="title">{t('searchTitle')}</T>
        <IconButton onPress={() => router.back()}>
          <X size={20} color={colors.ink} />
        </IconButton>
      </View>
      <View style={[{ marginHorizontal: 18, marginTop: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.pill, paddingLeft: 8, paddingRight: 16, height: 56 }, shadows.card]}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' }}>
          <SearchIcon size={19} color={colors.ink} strokeWidth={2.4} />
        </View>
        <TextInput
          autoFocus
          value={q}
          onChangeText={setQ}
          placeholder={t('searchPlaceholder')}
          placeholderTextColor={colors.faint}
          style={[{ flex: 1, paddingHorizontal: 12, height: 56, fontFamily: fonts.sansMed, fontSize: 16, color: colors.ink }, noOutline]}
        />
      </View>
      <Segmented
        style={{ marginHorizontal: 18, marginTop: 14 }}
        value={tab}
        onChange={setTab}
        options={[{ key: 'stations', label: `${t('stations')} · ${st.length}` }, { key: 'places', label: `${t('places')} · ${pl.length}` }]}
      />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 8, paddingBottom: insets.bottom + 30 }} keyboardShouldPersistTaps="handled">
        <T v="overline" style={{ marginTop: 10, marginBottom: 2 }}>{t('nearby')}</T>
        {tab === 'stations'
          ? st.map((s) => (
              <Row
                key={s.id}
                onPress={() => choose({ lat: s.lat, lng: s.lng, label: lang === 'ar' ? s.nameAr : s.name, stationId: s.id })}
                icon={<StationGlyph size={30} />}
                title={lang === 'ar' ? s.nameAr : s.name}
                sub={lang === 'ar' ? s.name : s.nameAr}
                right={fmtMeters(distance(origin, s))}
                extra={
                  <View style={{ flexDirection: 'row', gap: 4, marginTop: 6, flexWrap: 'wrap' }}>
                    {linesAtStation(s.id).map((l) => (
                      <LinePill key={l.id} lineId={l.id} size="sm" />
                    ))}
                  </View>
                }
              />
            ))
          : pl.map((p) => (
              <Row
                key={p.id}
                onPress={() => choose({ lat: p.lat, lng: p.lng, label: lang === 'ar' ? p.nameAr : p.name })}
                icon={<MapPin size={22} color={colors.orangeDeep} />}
                title={lang === 'ar' ? p.nameAr : p.name}
                sub={lang === 'ar' ? p.name : p.nameAr}
                right={fmtMeters(distance(origin, p))}
              />
            ))}
        <T v="caption" center style={{ marginTop: 18 }}>{t('pickOnMap')}</T>
      </ScrollView>
    </View>
  );
}
