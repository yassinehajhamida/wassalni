import React from 'react';
import { View } from 'react-native';
import { LinePill, T, Tag } from './ui';
import { colors } from '../theme';
import { lineById, terminusOf } from '../data/network';
import { fmtTime } from '../lib/geo';
import type { Arrival } from '../lib/planner';
import { useApp } from '../state/AppContext';

export function minutesUntil(at: number, now: number) {
  return Math.max(0, Math.round((at - now) / 60000));
}

export function ArrivalRow({ a, dark }: { a: Arrival; dark?: boolean }) {
  const { t, now, lang } = useApp();
  const line = lineById[a.lineId];
  const term = terminusOf(line, a.direction);
  const m = minutesUntil(a.at, now);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 }}>
      <LinePill lineId={a.lineId} />
      <View style={{ flex: 1 }}>
        <T v="h3" numberOfLines={1} color={dark ? colors.white : colors.ink}>
          {lang === 'ar' ? term.nameAr : term.name}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: a.live ? colors.ok : colors.faint }} />
          <T v="caption">
            {a.live ? t('liveBadge') : t('scheduled')}
            {a.busCode ? ` · ${a.busCode}` : ''} · {fmtTime(a.at)}
          </T>
        </View>
      </View>
      {m === 0 ? (
        <Tag label={t('nowLabel')} tone="accent" />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
          <T v="number" style={{ fontSize: 24 }} color={dark ? colors.white : colors.ink}>
            {String(m)}
          </T>
          <T v="caption">{t('min')}</T>
        </View>
      )}
    </View>
  );
}
