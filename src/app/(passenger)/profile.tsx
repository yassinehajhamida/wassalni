import React from 'react';
import { ScrollView, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../state/AppContext';
import { backend } from '../../services';
import { Avatar, Button, Card, Divider, IllustrationTile, LinePill, LogoMark, Segmented, T } from '../../components/ui';
import { BusFront } from '../../components/illustrations';
import { colors } from '../../theme';
import { lines } from '../../data/network';
import type { Lang } from '../../i18n';

export default function Profile() {
  const { t, lang, setLang, user, setUser, signOut } = useApp();
  const insets = useSafeAreaInsets();
  const followed = user?.followedLines ?? [];
  const toggle = async (id: string) => {
    if (!user) return router.push('/auth/passenger');
    const next = followed.includes(id) ? followed.filter((x) => x !== id) : [...followed, id];
    setUser({ ...user, followedLines: next });
    await backend.updateFollowedLines(next);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: insets.top + 14, paddingBottom: insets.bottom + 120, gap: 14 }}>
        <IllustrationTile tone="brand" style={{ height: 170, borderRadius: 32, alignItems: 'flex-start', justifyContent: 'flex-end', padding: 18 }}>
          <View style={{ position: 'absolute', right: 14, bottom: 10 }}>
            <BusFront width={100} code="216" />
          </View>
          {user ? <Avatar name={user.name} size={56} /> : <LogoMark size={56} />}
          <T v="h1" style={{ marginTop: 8 }}>{user?.name ?? t('guest')}</T>
          {user?.email && <T v="caption" color={colors.ink2}>{user.email}</T>}
        </IllustrationTile>

        <Card>
          <T v="overline" style={{ marginBottom: 10 }}>{t('language')}</T>
          <Segmented<Lang> value={lang} onChange={setLang} options={[{ key: 'ar', label: 'عربي' }, { key: 'fr', label: 'Français' }, { key: 'en', label: 'English' }]} />
        </Card>

        <Card>
          <T v="overline" style={{ marginBottom: 4 }}>{t('followedLines')}</T>
          {lines.map((l, i) => (
            <View key={l.id}>
              {i > 0 && <Divider />}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
                <LinePill lineId={l.id} />
                <T v="bodyMed" style={{ flex: 1 }} numberOfLines={1}>{lang === 'ar' && l.nameAr ? l.nameAr : l.name}</T>
                <Switch value={followed.includes(l.id)} onValueChange={() => toggle(l.id)} trackColor={{ true: colors.ink, false: colors.line }} thumbColor={followed.includes(l.id) ? colors.yellow : colors.white} />
              </View>
            </View>
          ))}
        </Card>

        {backend.mode === 'demo' && (
          <Card style={{ backgroundColor: colors.yellowTint }}>
            <T v="body" color={colors.ink2}>{t('demoMode')}</T>
          </Card>
        )}

        {user ? (
          <Button label={t('signOut')} variant="outline" onPress={async () => { await signOut(); router.replace('/welcome'); }} />
        ) : (
          <Button label={t('signIn')} onPress={() => router.push('/auth/passenger')} />
        )}
      </ScrollView>
    </View>
  );
}
