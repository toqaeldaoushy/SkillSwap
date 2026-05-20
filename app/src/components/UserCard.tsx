import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, shadow } from '../theme';
import { AvatarCircle } from './AvatarCircle';
import { StarRating } from './StarRating';
import type { User } from '../types/user.types';

type Props = {
  user: User;
  onPress: () => void;
};

export const UserCard: React.FC<Props> = ({ user, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () =>
    Animated.spring(scale, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 30,
      bounciness: 6,
    }).start();

  const onPressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 6,
    }).start();

  const visibleSkills = (user.skills_offered ?? []).slice(0, 3);
  const extraSkills = (user.skills_offered ?? []).length - 3;

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.card}
      >
        {/* Row: avatar + content */}
        <View style={styles.row}>
          <AvatarCircle
            avatarUrl={user.avatar_url}
            fullName={user.full_name}
            size={52}
            style={{ marginRight: 12 }}
          />

          <View style={styles.content}>
            {/* Name + badges */}
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {user.full_name}
              </Text>
              {user.is_verified && (
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={colors.accent}
                  style={{ marginLeft: 4 }}
                />
              )}
              {user.is_premium && (
                <Ionicons
                  name="diamond-outline"
                  size={15}
                  color={colors.primary}
                  style={{ marginLeft: 4 }}
                />
              )}
            </View>

            {/* University + major */}
            {(user.university || user.major) ? (
              <View style={styles.metaRow}>
                <Ionicons name="school-outline" size={12} color={colors.textSecondary} />
                <Text style={styles.metaText} numberOfLines={1}>
                  {[user.university, user.major].filter(Boolean).join(' · ')}
                </Text>
              </View>
            ) : null}

            {/* Stars */}
            <View style={styles.starsRow}>
              <StarRating rating={user.rating ?? 0} size="sm" />
              <Text style={styles.reviewCount}>
                ({user.review_count ?? 0})
              </Text>
            </View>

            {/* Skills offered chips */}
            {visibleSkills.length > 0 && (
              <View style={styles.chipsRow}>
                {visibleSkills.map((skill) => (
                  <View key={skill} style={styles.skillChip}>
                    <Text style={styles.skillChipText} numberOfLines={1}>
                      {skill}
                    </Text>
                  </View>
                ))}
                {extraSkills > 0 && (
                  <View style={[styles.skillChip, styles.skillChipMore]}>
                    <Text style={styles.skillChipMoreText}>+{extraSkills}</Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>

        {/* Footer row */}
        <View style={styles.footer}>
          <View style={styles.swapRow}>
            <Ionicons name="swap-horizontal-outline" size={14} color={colors.textSecondary} />
            <Text style={styles.swapText}>
              {user.swap_count ?? 0} swaps
            </Text>
          </View>
          <Text style={styles.viewProfile}>View Profile</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    padding: 14,
    marginBottom: 12,
    ...shadow.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  content: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  metaText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
    flexShrink: 1,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
  },
  reviewCount: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 7,
  },
  skillChip: {
    backgroundColor: colors.primaryExtraLight,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  skillChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  skillChipMore: {
    backgroundColor: colors.border,
  },
  skillChipMoreText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  swapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  swapText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  viewProfile: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
});
