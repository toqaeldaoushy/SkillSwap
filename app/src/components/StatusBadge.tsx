import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '../theme';
import type { SwapStatus } from '../types/swap.types';

type Props = {
  status: SwapStatus;
  size?: 'sm' | 'md';
};

const CONFIG: Record<
  SwapStatus,
  { label: string; icon: React.ComponentProps<typeof Ionicons>['name']; bg: string; fg: string }
> = {
  pending: { label: 'Pending', icon: 'time-outline', bg: '#FFF8E7', fg: colors.gold },
  accepted: {
    label: 'Accepted',
    icon: 'checkmark-circle-outline',
    bg: '#E8F5F0',
    fg: colors.primary,
  },
  completed: { label: 'Completed', icon: 'trophy-outline', bg: '#E0FDF4', fg: colors.accent },
  cancelled: { label: 'Cancelled', icon: 'close-circle-outline', bg: '#FFF0F0', fg: colors.urgent },
};

export const StatusBadge: React.FC<Props> = ({ status, size = 'md' }) => {
  const cfg = CONFIG[status];
  const isSm = size === 'sm';
  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: cfg.bg,
          paddingHorizontal: isSm ? 8 : 10,
          paddingVertical: isSm ? 3 : 5,
        },
      ]}
    >
      <Ionicons name={cfg.icon} size={isSm ? 12 : 14} color={cfg.fg} />
      <Text style={[styles.text, { color: cfg.fg, fontSize: isSm ? 11 : 12 }]}>
        {cfg.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '800',
  },
});
