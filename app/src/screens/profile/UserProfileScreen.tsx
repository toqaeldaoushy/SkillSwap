import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../config/api';
import { supabase } from '../../config/supabase';
import { AvatarCircle } from '../../components/AvatarCircle';
import { GamifiedButton } from '../../components/GamifiedButton';
import { ReviewCard } from '../../components/ReviewCard';
import { SkillChip } from '../../components/SkillChip';
import { StarRating } from '../../components/StarRating';
import { StatBadge } from '../../components/StatBadge';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import { formatCredits } from '../../utils/formatCredits';
import type { Profile } from '../../types/auth.types';
import type { Review, ReviewSummary } from '../../types/review.types';
import type { ProfileStackScreenProps } from '../../navigation/types';

const PAGE_SIZE = 5;

export const UserProfileScreen: React.FC<ProfileStackScreenProps<'UserProfile'>> = ({
  navigation,
  route,
}) => {
  const { userId } = route.params;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<{ total: number; avg: number }>({ total: 0, avg: 0 });
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReviews = useCallback(
    async (nextOffset: number, replace: boolean) => {
      const { data } = await api.get<ReviewSummary>(`/api/reviews/user/${userId}`, {
        params: { limit: PAGE_SIZE, offset: nextOffset },
      });
      const rows = data.reviews ?? [];
      setReviews((prev) => (replace ? rows : [...prev, ...rows]));
      setHasMore(rows.length === PAGE_SIZE);
      setOffset(nextOffset + rows.length);
      setSummary({ total: data.total_count ?? 0, avg: data.average_rating ?? 0 });
    },
    [userId]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data, error: pErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();
        if (pErr) throw pErr;
        if (!data) {
          if (active) setError('User not found');
          return;
        }
        if (active) setProfile(data as Profile);
        await fetchReviews(0, true);
      } catch (err: any) {
        if (active) setError(err?.message ?? 'Could not load profile');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId, fetchReviews]);

  const onLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      await fetchReviews(offset, false);
    } finally {
      setLoadingMore(false);
    }
  };

  const onShare = () => {
    if (!profile) return;
    Share.share({
      message: `Check out ${profile.full_name} on SkillSwap`,
      url: `skillswap://user/${profile.id}`,
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !profile) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.urgent} />
          <Text style={styles.errorText}>{error ?? 'User not found'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const firstName = profile.full_name.split(' ')[0];

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {profile.full_name}
        </Text>
        <Pressable onPress={onShare} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="share-outline" size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroCard}>
          <AvatarCircle
            avatarUrl={profile.avatar_url}
            fullName={profile.full_name}
            size={80}
          />
          <Text style={styles.fullName}>{profile.full_name}</Text>

          {profile.university || profile.major ? (
            <View style={styles.metaRow}>
              {profile.university ? (
                <View style={styles.metaItem}>
                  <Ionicons name="school-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.metaText}>{profile.university}</Text>
                </View>
              ) : null}
              {profile.major ? (
                <View style={styles.metaItem}>
                  <Ionicons name="book-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.metaText}>{profile.major}</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.badgesRow}>
            {profile.is_verified ? (
              <View style={styles.verifiedPill}>
                <Ionicons name="checkmark-circle" size={14} color={colors.accent} />
                <Text style={[styles.badgeText, { color: colors.accent }]}>Verified</Text>
              </View>
            ) : null}
            {profile.is_premium ? (
              <View style={styles.premiumPill}>
                <Ionicons name="diamond-outline" size={14} color={colors.primary} />
                <Text style={[styles.badgeText, { color: colors.primary }]}>Premium</Text>
              </View>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statsRow}
          >
            <StatBadge
              icon="swap-horizontal-outline"
              iconColor={colors.primary}
              value={formatCredits(profile.swap_count ?? 0)}
              label="Swaps"
            />
            <StatBadge
              icon="star"
              iconColor={colors.gold}
              value={(profile.rating ?? 0).toFixed(1)}
              label="Rating"
            />
            <StatBadge
              icon="chatbubbles-outline"
              iconColor={colors.primaryLight}
              value={formatCredits(profile.review_count ?? 0)}
              label="Reviews"
            />
          </ScrollView>
        </View>

        {profile.bio ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Bio</Text>
            <Text style={styles.bodyText}>{profile.bio}</Text>
          </View>
        ) : null}

        {profile.skills_offered && profile.skills_offered.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Ionicons name="hammer-outline" size={18} color={colors.textPrimary} />
              <Text style={styles.sectionTitle}>Skills Offered</Text>
            </View>
            <View style={styles.skillsWrap}>
              {profile.skills_offered.map((s) => (
                <SkillChip key={s} skill={s} variant="offered" />
              ))}
            </View>
          </View>
        ) : null}

        {profile.skills_needed && profile.skills_needed.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Ionicons name="search-outline" size={18} color={colors.textPrimary} />
              <Text style={styles.sectionTitle}>Skills Needed</Text>
            </View>
            <View style={styles.skillsWrap}>
              {profile.skills_needed.map((s) => (
                <SkillChip key={s} skill={s} variant="needed" />
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Ionicons name="chatbubbles-outline" size={18} color={colors.textPrimary} />
            <Text style={styles.sectionTitle}>Reviews</Text>
            <View style={{ flex: 1 }} />
            <StarRating rating={summary.avg} size="sm" />
          </View>

          {reviews.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="chatbubbles-outline" size={48} color={colors.border} />
              <Text style={styles.muted}>No reviews yet</Text>
            </View>
          ) : (
            <>
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
              {hasMore ? (
                <Pressable
                  onPress={onLoadMore}
                  disabled={loadingMore}
                  style={styles.loadMore}
                >
                  <Text style={styles.loadMoreText}>
                    {loadingMore ? 'Loading…' : 'Load more'}
                  </Text>
                </Pressable>
              ) : null}
            </>
          )}
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <GamifiedButton
            label={`Swap with ${firstName}`}
            onPress={() => navigation.getParent()?.navigate('HomeTab' as never)}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { color: colors.urgent, fontWeight: '700' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    gap: 8,
  },
  headerTitle: { ...typography.h2, flex: 1, marginHorizontal: 4 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    ...shadow.card,
  },
  scroll: { padding: spacing.lg, paddingBottom: 80 },
  heroCard: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    padding: spacing.lg,
    ...shadow.card,
  },
  fullName: { ...typography.h1, marginTop: spacing.sm, textAlign: 'center' },
  metaRow: { flexDirection: 'row', gap: 12, marginTop: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  badgesRow: { flexDirection: 'row', gap: 8, marginTop: spacing.sm },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E0FDF4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  premiumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryExtraLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  badgeText: { fontSize: 12, fontWeight: '800' },
  statsRow: { gap: 8, marginTop: spacing.md, paddingHorizontal: 4 },
  section: { marginTop: spacing.lg },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.sm,
  },
  sectionTitle: { ...typography.h2, fontSize: 18 },
  bodyText: { ...typography.body, lineHeight: 22 },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 16 },
  muted: { ...typography.bodyMuted },
  loadMore: { paddingVertical: 12, alignItems: 'center' },
  loadMoreText: { color: colors.primary, fontWeight: '800', fontSize: 14 },
});
