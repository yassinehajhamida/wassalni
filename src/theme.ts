// Wassalni design system v2 — premium & calm.
// Kept from the brand: the logo yellow/orange, the bus livery and the illustrations.
// New: editorial serif + geometric sans, soft surfaces, pills, glass and large radii.
import { Platform } from 'react-native';

export const colors = {
  // Brand (from the logo — unchanged)
  orange: '#FFA20C',
  orangeDeep: '#F08C00',
  sun: '#FFC800',
  yellow: '#FFB81C', // primary accent
  yellowSoft: '#FFF1CC',
  yellowTint: '#FFF8E6',

  // Bus livery (used by the illustrations — unchanged)
  busYellow: '#F9C514',
  busYellowDark: '#E0A800',
  busYellowLight: '#FFE066',
  busBlue: '#2F6FD8',
  busBlueDark: '#1F4FA8',
  sidiBlue: '#1B5EA8', // Sidi Bou Said door blue (welcome screen)
  stripeGreen: '#2DB34A',
  stripeBlue: '#2B7BD1',
  glass: '#F6FAFB',
  glassShade: '#D9E1E6',

  // Neutrals
  ink: '#0E0E10',
  ink2: '#3C3A36',
  muted: '#86817A',
  faint: '#B8B2A8',
  line: '#ECE7DE',
  bg: '#F7F5F0',
  field: '#F1EEE7',
  card: '#FFFFFF',
  white: '#FFFFFF',
  paper: '#F7F5F0',

  // Dark (driver space)
  night: '#0E0E10',
  night2: '#18181B',
  night3: '#232327',
  nightText: '#A9A39A',

  // States
  danger: '#E5383B',
  dangerSoft: '#FDECEC',
  ok: '#1FA55A',
  okSoft: '#E5F6EC',
  warn: '#FF7A00',
  info: '#2F6FD8',
  shadow: 'rgba(30, 20, 0, 0.12)',
} as const;

export const fonts = {
  // Latin
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
  sans: 'PlusJakartaSans_400Regular',
  sansMed: 'PlusJakartaSans_500Medium',
  sansSemi: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
  sansHeavy: 'PlusJakartaSans_800ExtraBold',
  // Arabic pairs
  arSerif: 'Amiri_700Bold',
  arSans: 'IBMPlexSansArabic_400Regular',
  arSansMed: 'IBMPlexSansArabic_500Medium',
  arSansSemi: 'IBMPlexSansArabic_600SemiBold',
  arSansBold: 'IBMPlexSansArabic_700Bold',
  // Illustration-only (kept so the drawings stay identical)
  badge: 'BebasNeue_400Regular',
  calligraphy: 'ArefRuqaa_700Bold',
} as const;

export const radius = { xs: 8, sm: 12, md: 18, lg: 24, xl: 32, pill: 999 } as const;

const shadow = (y: number, blur: number, opacity: number, elevation: number) =>
  Platform.select({
    web: { boxShadow: `0px ${y}px ${blur}px rgba(30, 20, 0, ${opacity})` } as object,
    default: { shadowColor: '#1E1400', shadowOffset: { width: 0, height: y }, shadowOpacity: opacity, shadowRadius: blur / 2, elevation },
  }) as object;

export const shadows = {
  card: shadow(8, 28, 0.08, 4),
  float: shadow(12, 36, 0.16, 10),
  pill: shadow(4, 16, 0.12, 6),
};

/** Colour per line, all from the livery palette. */
export const lineColors = ['#2F6FD8', '#2DB34A', '#E5383B', '#8E44AD', '#111111', '#FF7A00', '#0FA3B1'];
