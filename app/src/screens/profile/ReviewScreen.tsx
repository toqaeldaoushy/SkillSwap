import React, { useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../config/api';
import { AvatarCircle } from '../../components/AvatarCircle';
import { GamifiedButton } from '../../components/GamifiedButton';
import { GamifiedInput } from '../../components/GamifiedInput';
import { StarRating } from '../../components/StarRating';
import { StatBadge } from '../../components/StatBadge';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { SwapsStackScreenProps } from '../../navigation/types';

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Great',
  5: 'Excellent',
};

const QUICK_TAGS = [
  'Clear Communication',
  'On Time',
  'High Quality',
  'Helpful',
  'Professional',
  'Responsive',
  'Would Swap Again',
  'Needs Improvement',
];

const COMMENT_MAX = 300;

export const ReviewScreen: React.FC<SwapsStackScreenProps<'Review'>> = ({
  navigation,
  route,
}) => {
  const { swap_id, reviewee_id, reviewee_name, reviewee_avatar, reviewee_rating } =
    route.params;

  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const successScale = useRef(new Animated.Value(0)).current;

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const onSubmit = async () => {
    if (rating === 0) return;
    setError(null);
    setSubmitting(true);
    try {
      await api.post('/api/reviews', {
        swap_id,
        reviewee_id,
        rating,
        comment: comment.trim() || undefined,
        tags: tags.length > 0 ? tags : undefined,
      });
      setSuccess(true);
      Animated.sequence([
        Animated.spring(successScale, {
          toValue: 1,
          useNativeDriver: true,
          bounciness: 14,
          speed: 12,
        }),
        Animated.delay(1000),
        Animated.timing(successScale, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => navigation.goBack());
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Leave a Review</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.subheading}>How was your experience?</Text>

          <View style={styles.userCard}>
            <AvatarCircle
              avatarUrl={reviewee_avatar ?? null}
              fullName={reviewee_name ?? 'User'}
              size={60}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{reviewee_name ?? 'User'}</Text>
              <View style={{ marginTop: 4 }}>
                <StatBadge
                  icon="star"
                  iconColor={colors.gold}
                  value={(reviewee_rating ?? 0).toFixed(1)}
                  label="Rating"
                />
              </View>
            </View>
          </View>

          <View style={styles.ratingBlock}>
            <StarRating rating={rating} size="lg" interactive onRate={setRating} />
            <Text style={styles.ratingLabel}>
              {rating > 0 ? RATING_LABELS[rating] : 'Tap a star to rate'}
            </Text>
          </View>

          <Text style={styles.fieldLabel}>Quick Tags (Optional)</Text>
          <View style={styles.tagsWrap}>
            {QUICK_TAGS.map((tag) => {
              const active = tags.includes(tag);
              return (
                <Pressable
                  key={tag}
                  onPress={() => toggleTag(tag)}
                  style={[
                    styles.tagPill,
                    { backgroundColor: active ? colors.primary : '#F0F0F0' },
                  ]}
                >
                  <Text
                    style={[
                      styles.tagText,
                      { color: active ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {tag}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <GamifiedInput
            label="Write a review (Optional)"
            placeholder="Share your experience..."
            value={comment}
            onChangeText={(v) => setComment(v.slice(0, COMMENT_MAX))}
            multiline
            numberOfLines={4}
            containerStyle={{ marginTop: spacing.md }}
          />
          <Text style={styles.charCount}>
            {comment.length} / {COMMENT_MAX}
          </Text>

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.urgent} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={{ marginTop: spacing.lg }}>
            <SubmitButton
              disabled={rating === 0 || submitting}
              loading={submitting}
              onPress={onSubmit}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {success ? (
        <View style={styles.successOverlay} pointerEvents="none">
          <Animated.View style={[styles.successBadge, { transform: [{ scale: successScale }] }]}>
            <Ionicons name="checkmark-circle" size={96} color={colors.accent} />
            <Text style={styles.successText}>Review submitted!</Text>
          </Animated.View>
        </View>
      ) : null}
    </SafeAreaView>
  );
};

const SubmitButton: React.FC<{ disabled: boolean; loading: boolean; onPress: () => void }> = ({
  disabled,
  loading,
  onPress,
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={[
      styles.submitBtn,
      { backgroundColor: disabled ? colors.border : colors.primary },
    ]}
  >
    <Ionicons name="star" size={20} color="#FFFFFF" />
    <Text style={styles.submitText}>{loading ? 'Submitting…' : 'Submit Review'}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    ...shadow.card,
  },
  headerTitle: { ...typography.h2 },
  scroll: { padding: spacing.lg, paddingBottom: 80 },
  subheading: { ...typography.bodyMuted, marginBottom: spacing.md },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    padding: spacing.md,
    borderRadius: radii.lg,
    ...shadow.card,
  },
  userName: { ...typography.h2, fontSize: 16 },
  ratingBlock: {
    alignItems: 'center',
    marginTop: spacing.xl,
    gap: 10,
  },
  ratingLabel: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.textPrimary,
  },
  fieldLabel: { ...typography.label, marginTop: spacing.xl, marginBottom: 8 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  tagText: { fontSize: 13, fontWeight: '700' },
  charCount: {
    alignSelf: 'flex-end',
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: -8,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFE5E5',
    padding: 12,
    marginTop: spacing.md,
    borderRadius: radii.md,
  },
  errorText: { color: colors.urgent, fontWeight: '700', flex: 1 },
  submitBtn: {
    height: 56,
    borderRadius: radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadow.button,
  },
  submitText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  successOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  successBadge: { alignItems: 'center', gap: 8 },
  successText: { ...typography.h1, color: colors.accent, marginTop: spacing.sm },
});
