import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, shadow } from '../theme';
import { CreditBadge } from './CreditBadge';
import { StatusBadge } from './StatusBadge';
import { timeAgo } from '../utils/timeAgo';
import type { Swap, SwapRole } from '../types/swap.types';

type Props = {
  swap: Swap;
  role: SwapRole;
  onPress: () => void;
};

const initials = (name: string | undefined | null): string => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
};

export const SwapCard: React.FC<Props> = ({ swap, role, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const counterpart = role === 'seeker' ? swap.provider : swap.seeker;
  const counterpartIcon = role === 'seeker' ? 'hammer-outline' : 'person-outline';
  const counterpartLabel = role === 'seeker' ? 'Provider' : 'Seeker';

  const onPressIn = () =>
    Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 30, bounciness: 6 }).start();
  const onPressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 6 }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.card}
      >
        <View style={styles.topRow}>
          <StatusBadge status={swap.status} />
          <CreditBadge credits={swap.credits_held} size="sm" />
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {swap.task?.title ?? 'Task'}
        </Text>

        <View style={styles.counterpartRow}>
          <Ionicons name={counterpartIcon as any} size={16} color={colors.textSecondary} />
          <Text style={styles.counterpartLabel}>{counterpartLabel}:</Text>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(counterpart?.full_name)}</Text>
          </View>
          <Text style={styles.counterpartName} numberOfLines={1}>
            {counterpart?.full_name ?? 'Unknown'}
          </Text>
          {counterpart?.is_verified ? (
            <Ionicons name="checkmark-circle" size={14} color={colors.accent} />
          ) : null}
        </View>

        <View style={styles.bottomRow}>
          <Text style={styles.timeText}>{timeAgo(swap.created_at)}</Text>
          <Ionicons name="arrow-forward" size={18} color={colors.textSecondary} />
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    padding: 16,
    marginBottom: 12,
    ...shadow.card,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 10,
  },
  counterpartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  counterpartLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primaryExtraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 10, fontWeight: '800', color: colors.primary },
  counterpartName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
