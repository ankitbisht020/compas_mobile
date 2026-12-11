/**
 * Compass design tokens, taken from "Compass — Brand and App Designs" (Brand board v2).
 */

export const Colors = {
  // Brand
  blue: '#1F5EFF', // Compass Blue: buttons, links
  navy: '#1B2A3A', // Logo Navy: logo, dark panels
  terracotta: '#C8623A', // logo needle
  sunrise: '#FF7A1A', // offers, stars
  green: '#067A55', // verified
  mist: '#F3F5FA', // section breaks

  // Neutrals
  ink: '#0F172A',
  text: '#111827',
  textSecondary: '#5B6475',
  textMuted: '#8A93A6',
  border: '#DADDE6',
  divider: '#EEF0F5',
  field: '#F3F4F8',
  white: '#FFFFFF',

  // Tints
  blueTint: '#E8EEFF',
  blueSoft: '#4A7DFF',
  greenTint: '#E6F4EE',
  sunriseTint: '#FFF0E6',
  warnText: '#B5431A', // "6 seats left", balances due
  danger: '#B42318',
  sun: '#FFB547',
  bannerNavy: '#13204A',
} as const;

export const Fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
  wordmark: 'LibreCaslonText_700Bold',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 12,
  xl: 16,
  pill: 999,
} as const;

/** Horizontal page padding used across screens. */
export const PagePadding = 16;
