import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, shadow, typography } from '../theme';

type Props = {
  label: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconColor: string;
  valueColor?: string;
  style?: ViewStyle;
};

const hexWithAlpha = (hex: string, alpha: number): string => {
  if (!hex.startsWith('#') || hex.length !== 7) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

export const WalletStatCard: React.FC<Props> = ({
  label,
  value,
  icon,
  iconColor,
  valueColor,
  style,
}) => (
  <View style={[styles.card, style]}>
    <View style={[styles.iconWrap, { backgroundColor: hexWithAlpha(iconColor, 0.15) }]}>
      <Ionicons name={icon} size={20} color={iconColor} />
    </View>
    <Text style={[styles.value, valueColor ? { color: valueColor } : null]}>{value}</Text>
    <Text style={styles.label}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.md,
    padding: 16,
    ...shadow.card,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  value: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.textPrimary,
  },
  label: {
    ...typography.helper,
    marginTop: 2,
  },
});
