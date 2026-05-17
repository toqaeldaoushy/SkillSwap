import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, shadow } from '../theme';
import { CreditBadge } from './CreditBadge';
import { findCategory } from '../constants/categories';
import type { Task, TaskLevel } from '../types/task.types';

const LEVEL_COLORS: Record<TaskLevel, string> = {
  Beginner: colors.accent,
  Intermediate: colors.gold,
  Advanced: colors.urgent,
};

type Props = {
  task: Task;
  onPress: () => void;
};

const initials = (name: string | undefined): string => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
};

export const TaskCard: React.FC<Props> = ({ task, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const category = task.category ?? findCategory(task.category_id);
  const levelColor = LEVEL_COLORS[task.level] ?? colors.textSecondary;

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
          <View style={styles.categoryRow}>
            <View style={[styles.dot, { backgroundColor: category?.color ?? colors.border }]} />
            <Text style={styles.categoryName}>{category?.name ?? 'Uncategorized'}</Text>
          </View>
          {task.is_urgent ? (
            <View style={styles.urgentPill}>
              <Ionicons name="flame-outline" size={12} color={colors.urgent} />
              <Text style={styles.urgentText}>Urgent</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {task.title}
        </Text>

        <View style={styles.middleRow}>
          <View style={[styles.levelPill, { backgroundColor: levelColor }]}>
            <Ionicons name="bar-chart-outline" size={12} color="#FFFFFF" />
            <Text style={styles.levelText}>{task.level}</Text>
          </View>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.seekerRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(task.seeker?.full_name)}</Text>
            </View>
            <Text style={styles.seekerName} numberOfLines={1}>
              {task.seeker?.full_name ?? 'Unknown'}
            </Text>
            {task.seeker?.is_verified ? (
              <Ionicons name="checkmark-circle" size={14} color={colors.accent} />
            ) : null}
          </View>
          <CreditBadge credits={task.credits} size="md" />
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
    marginBottom: 16,
    ...shadow.card,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  urgentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFE5E5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  urgentText: {
    color: colors.urgent,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 8,
  },
  middleRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  levelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  levelText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  seekerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primaryExtraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
  },
  seekerName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    flexShrink: 1,
  },
});
