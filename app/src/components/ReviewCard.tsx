import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, shadow } from '../theme';
import { AvatarCircle } from './AvatarCircle';
import { StarRating } from './StarRating';
import { timeAgo } from '../utils/timeAgo';
import type { Review } from '../types/review.types';

type Props = {
  review: Review;
  showReviewee?: boolean;
};

export const ReviewCard: React.FC<Props> = ({ review, showReviewee }) => (
  <View style={styles.card}>
    {showReviewee && review.reviewee ? (
      <Text style={styles.revieweeLabel}>Review for {review.reviewee.full_name}</Text>
    ) : null}

    <View style={styles.topRow}>
      <AvatarCircle
        avatarUrl={review.reviewer?.avatar_url}
        fullName={review.reviewer?.full_name ?? '?'}
        size={40}
      />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={styles.name} numberOfLines={1}>
          {review.reviewer?.full_name ?? 'Someone'}
        </Text>
        <View style={{ marginTop: 2 }}>
          <StarRating rating={review.rating} size="sm" />
        </View>
      </View>
      <Text style={styles.time}>{timeAgo(review.created_at)}</Text>
    </View>

    {review.comment ? <Text style={styles.comment}>{review.comment}</Text> : null}

    {review.tags && review.tags.length > 0 ? (
      <View style={styles.tagsRow}>
        {review.tags.map((tag) => (
          <View key={tag} style={styles.tag}>
            <Text style={styles.tagText}>{tag}</Text>
          </View>
        ))}
      </View>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    padding: 14,
    marginBottom: 10,
    ...shadow.card,
  },
  revieweeLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  topRow: { flexDirection: 'row', alignItems: 'center' },
  name: { fontSize: 14, fontWeight: '800', color: colors.textPrimary },
  time: { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
  comment: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '500',
    marginTop: 10,
    lineHeight: 20,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  tag: {
    backgroundColor: colors.background,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
});
