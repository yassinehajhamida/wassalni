import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThumbsUp, Check } from '../../components/icons';
import { useApp } from '../../state/AppContext';
import { backend } from '../../services';
import { AvatarStack, Button, Card, IllustrationTile, LinePill, ReportTile, Segmented, T, Tag } from '../../components/ui';
import { StationShelter } from '../../components/illustrations';
import { colors } from '../../theme';
import { stationById } from '../../data/network';
import { timeAgo, type StringKey } from '../../i18n';

export default function Alerts() {
  const { t, lang, activeReports, now, user } = useApp();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'all' | 'mine'>('all');
  const followed = user?.followedLines ?? [];
  const list = tab === 'all' ? activeReports : activeReports.filter((r) => r.lineId && followed.includes(r.lineId));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: insets.top + 14, paddingBottom: insets.bottom + 120 }}>
        <T v="title">{t('alerts')}</T>
        <T v="caption" style={{ marginTop: 2 }}>{t('activeNow', { n: activeReports.length })}</T>
        <Segmented
          style={{ marginTop: 14 }}
          value={tab}
          onChange={setTab}
          options={[{ key: 'all', label: t('allTab') }, { key: 'mine', label: t('myLinesTab') }]}
        />
        {list.length === 0 && (
          <Card style={{ alignItems: 'center', gap: 12, marginTop: 16 }}>
            <IllustrationTile style={{ alignSelf: 'stretch', height: 170 }}>
              <StationShelter width={200} />
            </IllustrationTile>
            <T v="body" center>{t('noAlerts')}</T>
          </Card>
        )}
        {list.map((r) => {
          const st = r.stationId ? stationById[r.stationId] : null;
          const urgent = r.type === 'breakdown' || r.type === 'accident';
          const canConfirm = !r.mine && !r.confirmedByMe;
          return (
            <Card key={r.id} style={{ marginTop: 12 }}>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <ReportTile report={r} size={52} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <T v="h2" color={urgent ? colors.danger : colors.ink}>{t(`t_${r.type}` as StringKey)}</T>
                    {r.lineId && <LinePill lineId={r.lineId} size="sm" />}
                  </View>
                  <T v="caption" style={{ marginTop: 2 }}>
                    {[st ? (lang === 'ar' ? st.nameAr : st.name) : null, timeAgo(lang, r.createdAt, now)].filter(Boolean).join(' · ')}
                  </T>
                  {r.byDriver && <Tag label={t('byDriver').toUpperCase()} tone="dark" style={{ marginTop: 6 }} />}
                </View>
              </View>
              {r.comment && <T v="body" style={{ marginTop: 10 }}>{r.comment}</T>}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, backgroundColor: colors.field, borderRadius: 18, padding: 8, paddingLeft: 10 }}>
                <AvatarStack count={r.confirmations} />
                <T v="label" style={{ flex: 1 }}>{t('confirmedBy', { n: r.confirmations })}</T>
                {r.mine ? (
                  <Button small variant="outline" label={t('resolve')} onPress={() => backend.resolveReport(r.id)} />
                ) : (
                  <Button
                    small
                    variant={canConfirm ? 'primary' : 'light'}
                    icon={canConfirm ? <ThumbsUp size={15} color={colors.white} /> : <Check size={15} color={colors.ok} />}
                    label={canConfirm ? t('confirm') : t('confirmed')}
                    disabled={!canConfirm}
                    onPress={() => (user ? backend.confirmReport(r.id) : router.push('/auth/passenger'))}
                  />
                )}
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}
