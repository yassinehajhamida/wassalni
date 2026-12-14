/**
 * Wassalni UI kit v2 — editorial serif titles, geometric sans, pills, glass and soft cards.
 */
import React from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, radius, shadows } from '../theme';
import { lineById } from '../data/network';
import { useApp } from '../state/AppContext';
import { ReportIcon } from './illustrations';
import type { Report } from '../types';

export const logoTransparent = require('../../assets/brand/logo-transparent.png');
export const logoSquare = require('../../assets/icon.png');

/** Removes the browser focus ring in the web preview (no effect on phones). */
export const noOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as TextStyle;

// ---------------------------------------------------------------- Typography
type Variant = 'hero' | 'title' | 'h1' | 'h2' | 'h3' | 'body' | 'bodyMed' | 'label' | 'caption' | 'number' | 'overline';
const SPEC: Record<Variant, { latin: string; ar: string; size: number; lh: number; ls?: number; color?: string }> = {
  hero: { latin: fonts.serif, ar: fonts.arSerif, size: 44, lh: 46, ls: -0.6 },
  title: { latin: fonts.serif, ar: fonts.arSerif, size: 34, lh: 38, ls: -0.4 },
  h1: { latin: fonts.serif, ar: fonts.arSerif, size: 28, lh: 32, ls: -0.2 },
  h2: { latin: fonts.sansBold, ar: fonts.arSansBold, size: 18, lh: 24, ls: -0.2 },
  h3: { latin: fonts.sansSemi, ar: fonts.arSansSemi, size: 15.5, lh: 21, ls: -0.1 },
  body: { latin: fonts.sans, ar: fonts.arSans, size: 15, lh: 21, color: colors.ink2 },
  bodyMed: { latin: fonts.sansMed, ar: fonts.arSansMed, size: 15, lh: 21 },
  label: { latin: fonts.sansSemi, ar: fonts.arSansSemi, size: 13, lh: 18 },
  caption: { latin: fonts.sans, ar: fonts.arSans, size: 12.5, lh: 17, color: colors.muted },
  number: { latin: fonts.sansHeavy, ar: fonts.arSansBold, size: 28, lh: 30, ls: -1 },
  overline: { latin: fonts.sansBold, ar: fonts.arSansBold, size: 11, lh: 14, ls: 1.2, color: colors.muted },
};
const AR = /[؀-ۿ]/;

export function T({
  v = 'body',
  children,
  style,
  color,
  italic,
  numberOfLines,
  center,
}: {
  v?: Variant;
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
  color?: string;
  italic?: boolean;
  numberOfLines?: number;
  center?: boolean;
}) {
  const { lang } = useApp();
  const spec = SPEC[v];
  const text = typeof children === 'string' ? children : Array.isArray(children) ? children.filter((c) => typeof c === 'string').join('') : '';
  const arabic = AR.test(text) || (lang === 'ar' && !text);
  let family = arabic ? spec.ar : spec.latin;
  if (italic && !arabic && family === fonts.serif) family = fonts.serifItalic;
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          fontFamily: family,
          fontSize: arabic && family === fonts.arSerif ? spec.size * 0.82 : spec.size,
          lineHeight: arabic ? spec.lh * 1.15 : spec.lh,
          letterSpacing: arabic ? 0 : spec.ls,
          color: color ?? spec.color ?? colors.ink,
          textAlign: center ? 'center' : lang === 'ar' ? 'right' : 'left',
          textTransform: v === 'overline' ? 'uppercase' : undefined,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

// ---------------------------------------------------------------- Surfaces
export function Glass({ children, style, dark, intensity = 40 }: { children?: React.ReactNode; style?: StyleProp<ViewStyle>; dark?: boolean; intensity?: number }) {
  return (
    <View style={[{ overflow: 'hidden', borderRadius: radius.pill, zIndex: 0 }, shadows.pill, style]}>
      <BlurView
        intensity={intensity}
        tint={dark ? 'dark' : 'light'}
        blurMethod={Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : undefined}
        style={[StyleSheet.absoluteFill, { zIndex: -1 }]}
      />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: -1, backgroundColor: dark ? 'rgba(14,14,16,0.72)' : 'rgba(255,255,255,0.78)' }]} />
      {children}
    </View>
  );
}

export function Card({ children, style, dark }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; dark?: boolean }) {
  return <View style={[{ backgroundColor: dark ? colors.night2 : colors.card, borderRadius: radius.lg, padding: 16 }, !dark && shadows.card, style]}>{children}</View>;
}

/** Bottom sheet surface with grabber — the main container on map screens. */
export function Sheet({ children, style, dark }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; dark?: boolean }) {
  return (
    <View style={[{ backgroundColor: dark ? colors.night : colors.card, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingTop: 10 }, shadows.float, style]}>
      <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: dark ? '#3A3A40' : colors.line, marginBottom: 8 }} />
      {children}
    </View>
  );
}

export function BrandGradient({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={[colors.sun, colors.orange]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>
      {children}
    </LinearGradient>
  );
}

/** Soft yellow "poster" tile used behind the illustrations. */
export function IllustrationTile({ children, style, tone = 'yellow' }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; tone?: 'yellow' | 'brand' | 'night' }) {
  const c =
    tone === 'brand' ? ([colors.sun, colors.orange] as const) : tone === 'night' ? (['#26262B', '#151518'] as const) : (['#FFF6DA', '#FFE7A6'] as const);
  return (
    <LinearGradient colors={c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: radius.lg, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
      {children}
    </LinearGradient>
  );
}

// ---------------------------------------------------------------- Controls
type BtnVariant = 'primary' | 'accent' | 'soft' | 'outline' | 'danger' | 'ok' | 'light' | 'ghostDark';
const BTN: Record<BtnVariant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.ink, fg: colors.white },
  accent: { bg: colors.yellow, fg: colors.ink },
  soft: { bg: colors.field, fg: colors.ink },
  outline: { bg: 'transparent', fg: colors.ink, border: colors.line },
  danger: { bg: colors.danger, fg: colors.white },
  ok: { bg: colors.ok, fg: colors.white },
  light: { bg: colors.white, fg: colors.ink },
  ghostDark: { bg: colors.night3, fg: colors.white },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
  small,
}: {
  label: string;
  onPress?: () => void;
  variant?: BtnVariant;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const c = BTN[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          height: small ? 42 : 56,
          paddingHorizontal: small ? 16 : 24,
          borderRadius: radius.pill,
          backgroundColor: c.bg,
          borderWidth: c.border ? 1.5 : 0,
          borderColor: c.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={c.fg} />
      ) : (
        <>
          {icon}
          <T v={small ? 'label' : 'h3'} color={c.fg} style={{ fontFamily: small ? fonts.sansSemi : fonts.sansBold }}>
            {label}
          </T>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ children, onPress, size = 44, style, dark }: { children: React.ReactNode; onPress?: () => void; size?: number; style?: StyleProp<ViewStyle>; dark?: boolean }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.94 : 1 }] }, style]}>
      <Glass dark={dark} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </Glass>
    </Pressable>
  );
}

type ChipTone = 'dark' | 'light' | 'accent' | 'soft' | 'outline';
export function Chip({ label, icon, tone = 'dark', onPress, style }: { label: string; icon?: React.ReactNode; tone?: ChipTone; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const bg = { dark: colors.ink, light: colors.white, accent: colors.yellow, soft: colors.field, outline: 'transparent' }[tone];
  const fg = tone === 'dark' ? colors.white : colors.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[
        { height: 36, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', gap: 6 },
        tone === 'outline' && { borderWidth: 1.5, borderColor: colors.line },
        tone === 'light' && shadows.pill,
        style,
      ]}
    >
      {icon}
      <T v="label" color={fg}>
        {label}
      </T>
    </Pressable>
  );
}

/** Small status tag — like "12 seats available" in the reference. */
export function Tag({ label, tone = 'live', style }: { label: string; tone?: 'live' | 'est' | 'warn' | 'danger' | 'accent' | 'dark'; style?: StyleProp<ViewStyle> }) {
  const map = {
    live: { bg: colors.ok, fg: colors.white },
    est: { bg: colors.field, fg: colors.ink2 },
    warn: { bg: '#FFF0E0', fg: colors.warn },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    accent: { bg: colors.yellow, fg: colors.ink },
    dark: { bg: colors.ink, fg: colors.white },
  }[tone];
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: map.bg, borderRadius: radius.pill, paddingHorizontal: 9, height: 24, alignSelf: 'flex-start' }, style]}>
      {tone === 'live' && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.white }} />}
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 0.4, color: map.fg }}>{label}</Text>
    </View>
  );
}

/** Line identity: ink pill with the line's colour dot and number. */
export function LinePill({ lineId, size = 'md', selected }: { lineId: string; size?: 'sm' | 'md' | 'lg'; selected?: boolean }) {
  const line = lineById[lineId];
  if (!line) return null;
  const d = { sm: { h: 24, f: 12, dot: 6, px: 8 }, md: { h: 30, f: 14, dot: 7, px: 10 }, lg: { h: 42, f: 18, dot: 9, px: 14 } }[size];
  return (
    <View
      style={{
        height: d.h,
        paddingHorizontal: d.px,
        borderRadius: radius.pill,
        backgroundColor: selected ? colors.yellow : colors.ink,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <View style={{ width: d.dot, height: d.dot, borderRadius: d.dot, backgroundColor: line.color === '#111111' ? '#9A9AA2' : line.color }} />
      <Text style={{ fontFamily: fonts.sansHeavy, fontSize: d.f, color: selected ? colors.ink : colors.white, letterSpacing: -0.2 }}>{line.code}</Text>
    </View>
  );
}

export function Segmented<K extends string>({ options, value, onChange, dark, style }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void; dark?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', gap: 8 }, style]}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={{
              flex: 1,
              height: 44,
              borderRadius: radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 8,
              backgroundColor: on ? (dark ? colors.yellow : colors.ink) : dark ? colors.night3 : colors.white,
              borderWidth: on ? 0 : 1.5,
              borderColor: dark ? colors.night3 : colors.line,
            }}
          >
            <T v="label" numberOfLines={1} color={on ? (dark ? colors.ink : colors.white) : dark ? colors.white : colors.ink}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field(props: TextInputProps & { label: string; dark?: boolean; right?: React.ReactNode }) {
  const { label, style, dark, right, ...rest } = props;
  return (
    <View style={{ marginBottom: 14 }}>
      <T v="label" color={dark ? colors.nightText : colors.ink2} style={{ marginBottom: 7, marginLeft: 4 }}>
        {label}
      </T>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: dark ? colors.night3 : colors.field, borderRadius: radius.md, paddingHorizontal: 16 }}>
        <TextInput
          placeholderTextColor={dark ? '#6E6A64' : colors.faint}
          style={[{ flex: 1, height: 54, fontFamily: fonts.sansMed, fontSize: 16, color: dark ? colors.white : colors.ink }, noOutline, style]}
          {...rest}
        />
        {right}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- People & badges
export function Avatar({ name, size = 40, style }: { name?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  const initial = (name ?? '?').trim().charAt(0).toUpperCase() || '?';
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white }, style]}>
      <Text style={{ fontFamily: fonts.sansHeavy, fontSize: size * 0.42, color: colors.ink }}>{initial}</Text>
    </View>
  );
}

const PEOPLE = ['S', 'A', 'M', 'Y', 'R', 'H'];
const PEOPLE_BG = ['#FFD66B', '#BFD9EE', '#CDE8C9', '#F7C6C6', '#E3D3F5', '#FFE3B0'];
/** "Booked by Reshma & 3 others" style stack — here: passengers who confirmed. */
export function AvatarStack({ count, size = 26 }: { count: number; size?: number }) {
  const n = Math.min(3, Math.max(1, count));
  return (
    <View style={{ flexDirection: 'row' }}>
      {Array.from({ length: n }).map((_, i) => (
        <View
          key={i}
          style={{ width: size, height: size, borderRadius: size / 2, marginLeft: i ? -size * 0.32 : 0, backgroundColor: PEOPLE_BG[(i + count) % 6], borderWidth: 2, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ fontFamily: fonts.sansBold, fontSize: size * 0.4, color: colors.ink }}>{PEOPLE[(i + count) % 6]}</Text>
        </View>
      ))}
    </View>
  );
}

/** Round brand mark (the real logo) — used like an app avatar. */
export function LogoMark({ size = 40 }: { size?: number }) {
  return <Image source={logoSquare} style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: colors.white }} />;
}

export function ReportTile({ report, type, size = 44 }: { report?: Report; type?: string; size?: number }) {
  const k = report?.type ?? type ?? 'other';
  const urgent = k === 'breakdown' || k === 'accident';
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: urgent ? colors.dangerSoft : colors.yellowTint, alignItems: 'center', justifyContent: 'center' }}>
      <ReportIcon type={k} size={size * 0.62} />
    </View>
  );
}

export function Divider({ dark, style }: { dark?: boolean; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: dark ? colors.night3 : colors.line }, style]} />;
}

export function Loading() {
  return (
    <BrandGradient style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Image source={logoTransparent} style={{ width: 220, height: 206 }} resizeMode="contain" />
    </BrandGradient>
  );
}
