import { TextStyle, ViewStyle } from 'react-native';

export const colors = {
  primary: '#0D5E45',
  primaryLight: '#2E7D5E',
  primaryExtraLight: '#E8F5F0',
  accent: '#00C896',
  gold: '#FFB800',
  urgent: '#FF4444',
  background: '#F8F9FA',
  card: '#FFFFFF',
  textPrimary: '#1A1A1A',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const typography = {
  hero: { fontSize: 32, fontWeight: '800', color: colors.textPrimary } as TextStyle,
  h1: { fontSize: 28, fontWeight: '800', color: colors.textPrimary } as TextStyle,
  h2: { fontSize: 22, fontWeight: '700', color: colors.textPrimary } as TextStyle,
  body: { fontSize: 16, fontWeight: '500', color: colors.textPrimary } as TextStyle,
  bodyMuted: { fontSize: 16, fontWeight: '500', color: colors.textSecondary } as TextStyle,
  label: { fontSize: 14, fontWeight: '700', color: colors.textPrimary } as TextStyle,
  helper: { fontSize: 13, fontWeight: '500', color: colors.textSecondary } as TextStyle,
  error: { fontSize: 13, fontWeight: '600', color: colors.urgent } as TextStyle,
};

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  } as ViewStyle,
  button: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  } as ViewStyle,
};
