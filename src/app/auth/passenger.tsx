import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from '../../components/icons';
import { useApp } from '../../state/AppContext';
import { backend } from '../../services';
import { Button, Card, Field, IconButton, IllustrationTile, LogoMark, Segmented, T } from '../../components/ui';
import { BusSide, StationShelter } from '../../components/illustrations';
import { colors } from '../../theme';
import type { StringKey } from '../../i18n';

export default function PassengerAuth() {
  const { t, setUser } = useApp();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<'up' | 'in'>(params.mode === 'in' ? 'in' : 'up');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      const u = mode === 'up' ? await backend.signUpPassenger(name, email, password) : await backend.signInPassenger(email, password);
      setUser(u);
      router.replace('/(passenger)');
    } catch (e) {
      const m = (e as Error).message;
      setErr(m === 'wrongRolePassenger' ? t(m as StringKey) : m);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 30, paddingHorizontal: 18 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <IconButton onPress={() => router.back()}>
              <ChevronLeft size={22} color={colors.ink} />
            </IconButton>
            <LogoMark size={40} />
          </View>

          <IllustrationTile style={{ height: 150, marginTop: 16, borderRadius: 28 }}>
            <View style={{ position: 'absolute', right: 8, bottom: 6 }}>
              <StationShelter width={150} codes={['3', '5', '1C']} />
            </View>
            <View style={{ position: 'absolute', left: -10, bottom: 8 }}>
              <BusSide width={180} code="3" />
            </View>
          </IllustrationTile>

          <T v="title" style={{ marginTop: 20 }}>{mode === 'up' ? t('createTitle') : t('welcomeBack')}</T>
          <T v="body" style={{ marginTop: 6, marginBottom: 16 }}>{t('authSub')}</T>

          <Segmented
            value={mode}
            onChange={setMode}
            options={[{ key: 'up', label: t('signUp') }, { key: 'in', label: t('signIn') }]}
            style={{ marginBottom: 16 }}
          />
          <Card>
            {mode === 'up' && <Field label={t('name')} value={name} onChangeText={setName} autoComplete="name" placeholder="Amira Ben Ali" />}
            <Field label={t('email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="amira@mail.tn" />
            <Field label={t('password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" placeholder="••••••" />
            {err && <T v="label" color={colors.danger} style={{ marginBottom: 10 }}>{err}</T>}
            <Button label={mode === 'up' ? t('signUp') : t('signIn')} onPress={submit} loading={busy} />
          </Card>
          <Pressable onPress={() => router.replace('/(passenger)')} style={{ alignSelf: 'center', marginTop: 18, padding: 8 }}>
            <T v="label" style={{ textDecorationLine: 'underline' }}>{t('continueGuest')}</T>
          </Pressable>
          {backend.mode === 'demo' && <T v="caption" center style={{ marginTop: 6 }}>{t('demoMode')}</T>}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
