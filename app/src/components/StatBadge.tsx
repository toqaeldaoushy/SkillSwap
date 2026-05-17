import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '../theme';

type Props = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconColor: string;
  value: string;
  label: string;
};

const hexWithAlpha = (hex: string, alpha: number): string => {
  if (!hex.startsWith('#') || hex.length !== 7) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

export const StatBadge: React.FC<Props> = ({ icon, iconColor, value, label }) => (
  <View style={[styles.wrap, { backgroundColor: hexWithAlpha(iconColor, 0.1) }]}>
    <Ionicons name={icon} size={18} color={iconColor} />
    <Text style={styles.value}>{value}</Text>
    <Text style={styles.label}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  value: { fontSize: 14, fontWeight: '900', color: colors.textPrimary },
  label: { fontSize: 12, color: colors.textSecondary, fontWeight: '700' },
});
