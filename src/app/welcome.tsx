/** Welcome: minimal, with a Tunisian touch. One way in (your account), plus a little Tunis humour. */
import React, { useCallback, useEffect, useState } from 'react';
import { Animated, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppContext';
import { Button, LogoMark, Segmented, T } from '../components/ui';
import { BusFront, TunisDoor } from '../components/illustrations';
import { colors, radius, shadows } from '../theme';
import type { Lang, StringKey } from '../i18n';

const FUN: StringKey[] = ['fun1', 'fun2', 'fun3', 'fun4', 'fun5', 'fun6'];
const FUN_EVERY_MS = 7000;

/** "Only in Tunis": one funny transport moment at a time; changes by itself, or on tap. */
function FunFact() {
  const { t } = useApp();
  const [i, setI] = useState(() => Math.floor(Math.random() * FUN.length));
  const [fade] = useState(() => new Animated.Value(1));
  const [tick, setTick] = useState(0); // restarts the auto-advance timer after a tap

  const next = useCallback(() => {
    Animated.timing(fade, { toValue: 0, duration: 160, useNativeDriver: true }).start(() => {
      setI((n) => (n + 1) % FUN.length);
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    });
  }, [fade]);

  useEffect(() => {
    const id = setInterval(next, FUN_EVERY_MS);
    return () => clearInterval(id);
  }, [next, tick]);

  return (
    <Pressable
      onPress={() => {
        next();
        setTick((n) => n + 1);
      }}
      accessibilityRole="button"
      accessibilityHint={t('funNext')}
      style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.99 : 1 }] }]}
    >
      <View style={[{ backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, paddingTop: 14 }, shadows.card]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.sidiBlue }} />
            <T v="overline" color={colors.sidiBlue}>{t('funTitle')}</T>
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {FUN.map((k, n) => (
              <View key={k} style={{ width: n === i ? 14 : 5, height: 5, borderRadius: 3, backgroundColor: n === i ? colors.ink : colors.line }} />
            ))}
          </View>
        </View>
        <Animated.View style={{ opacity: fade, minHeight: 63 }}>
          <T v="bodyMed">{t(FUN[i])}</T>
        </Animated.View>
      </View>
    </Pressable>
  );
}

export default function Welcome() {
  const { t, lang, setLang } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const doorW = Math.min(196, width * 0.5);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 18, paddingHorizontal: 22, maxWidth: 480, width: '100%', alignSelf: 'center' }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <LogoMark size={38} />
          <Segmented<Lang>
            style={{ width: 168 }}
            value={lang}
            onChange={setLang}
            options={[{ key: 'ar', label: 'عربي' }, { key: 'fr', label: 'FR' }, { key: 'en', label: 'EN' }]}
          />
        </View>

        <View style={{ alignItems: 'center', marginTop: 22 }}>
          <TunisDoor width={doorW}>
            <BusFront width={doorW * 0.5} code="20" />
          </TunisDoor>
        </View>

        <View style={{ marginTop: 18, alignItems: 'center' }}>
          <T v="hero" center>{t('aslema')}</T>
          <T v="caption" center style={{ marginTop: 2 }}>{t('aslemaSub')}</T>
          <T v="body" center style={{ marginTop: 10, maxWidth: 310 }}>{t('welcomeSub')}</T>
        </View>

        <View style={{ marginTop: 20 }}>
          <FunFact />
        </View>

        <View style={{ flex: 1, minHeight: 20 }} />

        <Button label={t('signIn')} onPress={() => router.push({ pathname: '/auth/passenger', params: { mode: 'in' } })} />
        <Button label={t('signUp')} variant="outline" style={{ marginTop: 10 }} onPress={() => router.push({ pathname: '/auth/passenger', params: { mode: 'up' } })} />
        <Pressable onPress={() => router.push('/auth/driver')} style={{ alignSelf: 'center', marginTop: 14, padding: 6 }}>
          <T v="label" color={colors.muted}>{t('driverLink')}</T>
        </Pressable>
      </ScrollView>
    </View>
  );
}
