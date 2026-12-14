import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ShieldCheck } from '../../components/icons';
import { useApp } from '../../state/AppContext';
import { backend } from '../../services';
import { Button, Card, Field, IconButton, IllustrationTile, T, Tag } from '../../components/ui';
import { BusFront } from '../../components/illustrations';
import { colors } from '../../theme';
import type { StringKey } from '../../i18n';

/** Driver login — a different account type from passengers (operator-issued ID, no self sign-up). */
export default function DriverAuth() {
  const { t, setUser } = useApp();
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      const u = await backend.signInDriver(code, password);
      setUser(u);
      router.replace('/driver');
    } catch (e) {
      const m = (e as Error).message;
      setErr(m === 'wrongRoleDriver' ? t(m as StringKey) : m);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.night }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 30, paddingHorizontal: 18 }} keyboardShouldPersistTaps="handled">
          <IconButton dark onPress={() => router.back()}>
            <ChevronLeft size={22} color={colors.white} />
          </IconButton>
          <IllustrationTile tone="brand" style={{ height: 210, marginTop: 16, borderRadius: 28 }}>
            <BusFront width={140} code="20" />
            <Tag label={t('driverCardTag')} tone="dark" style={{ position: 'absolute', top: 14, left: 14 }} />
          </IllustrationTile>
          <T v="title" color={colors.white} style={{ marginTop: 22 }}>{t('driverTitle')}</T>
          <T v="body" color={colors.nightText} style={{ marginTop: 6, marginBottom: 18 }}>{t('driverSub')}</T>
          <Card dark>
            <Field dark label={t('driverCode')} value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="D-1024" />
            <Field dark label={t('password')} value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••" />
            {err && <T v="label" color="#FF8A8A" style={{ marginBottom: 10 }}>{err}</T>}
            <Button label={t('signIn')} variant="accent" onPress={submit} loading={busy} />
          </Card>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginTop: 18, paddingHorizontal: 4 }}>
            <ShieldCheck size={18} color={colors.nightText} />
            <T v="caption" color={colors.nightText} style={{ flex: 1 }}>{t('driverNote')}</T>
          </View>
          {backend.mode === 'demo' && <T v="label" color={colors.yellow} center style={{ marginTop: 16 }}>{t('demoDriverHint')}</T>}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
