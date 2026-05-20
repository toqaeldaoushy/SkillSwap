import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../config/api';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import { AvatarCircle } from '../../components/AvatarCircle';
import { StarRating } from '../../components/StarRating';
import { SkillChip } from '../../components/SkillChip';
import { StatBadge } from '../../components/StatBadge';
import { TaskCard } from '../../components/TaskCard';
import { ReviewCard } from '../../components/ReviewCard';
import { GamifiedButton } from '../../components/GamifiedButton';
import { useAuthStore } from '../../store/authStore';
import { timeAgo } from '../../utils/timeAgo';
import type { User, UserStats } from '../../types/user.types';
import type { Task } from '../../types/task.types';
import type { Review } from '../../types/review.types';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<HomeStackParamList, 'UserProfile'>;

type ProfileData = {
  profile: User | null;
  stats: UserStats | null;
  tasks: Task[];
  taskTotal: number;
  reviews: Review[];
  reviewTotal: number;
  averageRating: number;
};

export const UserProfileScreen: React.FC<Props> = ({ navigation, route }) => {
  const { userId } = route.params;
  const currentUserId = useAuthStore((s) => s.user?.id);
  const isOwnProfile = currentUserId === userId;

  const tasksRef = useRef<ScrollView>(null);

  const [data, setData] = useState<ProfileData>({
    profile: null,
    stats: null,
    tasks: [],
    taskTotal: 0,
    reviews: [],
    reviewTotal: 0,
    averageRating: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [reviewOffset, setReviewOffset] = useState(3);

  // ---------------------------------------------------------------------------
  // Load all data in parallel
  // ---------------------------------------------------------------------------
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileRes, statsRes, tasksRes, reviewsRes] = await Promise.all([
        api.get<User>(`/api/users/${userId}`),
        api.get<UserStats>(`/api/users/${userId}/stats`),
        api.get<{ tasks: Task[]; total_count: number }>(`/api/users/${userId}/tasks`, {
          params: { limit: 10 },
        }),
        api.get<{ reviews: Review[]; total_count: number; average_rating: number }>(
          `/api/users/${userId}/reviews`,
          { params: { limit: 3 } }
        ),
      ]);

      setData({
        profile: profileRes.data,
        stats: statsRes.data,
        tasks: tasksRes.data.tasks ?? [],
        taskTotal: tasksRes.data.total_count ?? 0,
        reviews: reviewsRes.data.reviews ?? [],
        reviewTotal: reviewsRes.data.total_count ?? 0,
        averageRating: reviewsRes.data.average_rating ?? 0,
      });
    } catch (e: any) {
      setError(e?.response?.data?.error ?? 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  // ---------------------------------------------------------------------------
  // Load more reviews
  // ---------------------------------------------------------------------------
  const loadMoreReviews = async () => {
    if (loadingMoreReviews) return;
    setLoadingMoreReviews(true);
    try {
      const res = await api.get<{ reviews: Review[]; total_count: number; average_rating: number }>(
        `/api/users/${userId}/reviews`,
        { params: { limit: 5, offset: reviewOffset } }
      );
      setData((prev) => ({
        ...prev,
        reviews: [...prev.reviews, ...(res.data.reviews ?? [])],
      }));
      setReviewOffset((o) => o + (res.data.reviews?.length ?? 0));
    } catch {
      // silent
    } finally {
      setLoadingMoreReviews(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Share
  // ---------------------------------------------------------------------------
  const handleShare = async () => {
    if (!data.profile) return;
    await Share.share({ message: `Check out ${data.profile.full_name} on SkillSwap!` });
  };

  // ---------------------------------------------------------------------------
  // Loading / error states
  // ---------------------------------------------------------------------------
  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !data.profile) {
    return (
      <SafeAreaView style={styles.safe}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.loadingWrap}>
          <Ionicons name="alert-circle-outline" size={56} color={colors.urgent} />
          <Text style={styles.errorText}>{error ?? 'Profile not found'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const { profile, stats, tasks, taskTotal, reviews, reviewTotal, averageRating } = data;

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <SafeAreaView style={styles.safe}>
      {/* Fixed header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerName} numberOfLines={1}>
          {profile.full_name}
        </Text>
        <Pressable onPress={handleShare} hitSlop={8} style={styles.headerBtn}>
          <Ionicons name="share-outline" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        ref={tasksRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero card */}
        <View style={styles.heroCard}>
          <AvatarCircle
            avatarUrl={profile.avatar_url}
            fullName={profile.full_name}
            size={80}
            style={{ alignSelf: 'center', marginBottom: 12 }}
          />

          {/* Name + badges */}
          <View style={styles.heroNameRow}>
            <Text style={styles.heroName}>{profile.full_name}</Text>
            {profile.is_verified && (
              <Ionicons name="checkmark-circle" size={20} color={colors.accent} style={{ marginLeft: 6 }} />
            )}
            {profile.is_premium && (
              <Ionicons name="diamond-outline" size={18} color={colors.primary} style={{ marginLeft: 4 }} />
            )}
          </View>

          {/* University + major */}
          {(profile.university || profile.major) ? (
            <View style={styles.heroMeta}>
              <Ionicons name="school-outline" size={14} color={colors.textSecondary} />
              <Text style={styles.heroMetaText}>
                {[profile.university, profile.major].filter(Boolean).join(' · ')}
              </Text>
            </View>
          ) : null}

          {/* Bio */}
          {profile.bio ? (
            <Text style={styles.bio}>{profile.bio}</Text>
          ) : null}

          {/* Stats row */}
          {stats && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.statsRow}
            >
              <StatBadge
                icon="swap-horizontal-outline"
                iconColor={colors.primary}
                value={String(stats.swap_count)}
                label="Swaps"
              />
              <StatBadge
                icon="star"
                iconColor={colors.gold}
                value={(stats.rating ?? 0).toFixed(1)}
                label="Rating"
              />
              <StatBadge
                icon="chatbubbles-outline"
                iconColor={colors.accent}
                value={String(stats.review_count)}
                label="Reviews"
              />
              <StatBadge
                icon="clipboard-outline"
                iconColor="#7C3AED"
                value={String(stats.total_tasks_posted)}
                label="Tasks Posted"
              />
              <StatBadge
                icon="hand-right-outline"
                iconColor="#D97706"
                value={String(stats.total_helped)}
                label="Helped"
              />
            </ScrollView>
          )}
        </View>

        {/* Skills Offered */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="hammer-outline" size={18} color={colors.primary} />
            <Text style={styles.sectionTitle}>Skills Offered</Text>
          </View>
          {(profile.skills_offered ?? []).length > 0 ? (
            <View style={styles.chipsWrap}>
              {profile.skills_offered.map((skill) => (
                <SkillChip key={skill} skill={skill} variant="offered" />
              ))}
            </View>
          ) : (
            <Text style={styles.emptyText}>No skills listed</Text>
          )}
        </View>

        {/* Skills Needed */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="search-outline" size={18} color="#D97706" />
            <Text style={styles.sectionTitle}>Looking to Learn</Text>
          </View>
          {(profile.skills_needed ?? []).length > 0 ? (
            <View style={styles.chipsWrap}>
              {profile.skills_needed.map((skill) => (
                <SkillChip key={skill} skill={skill} variant="needed" />
              ))}
            </View>
          ) : (
            <Text style={styles.emptyText}>No skills listed</Text>
          )}
        </View>

        {/* Open Tasks */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="clipboard-outline" size={18} color="#7C3AED" />
            <Text style={styles.sectionTitle}>Open Tasks</Text>
          </View>
          {tasks.length > 0 ? (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12 }}
              >
                {tasks.slice(0, 3).map((task) => (
                  <View key={task.id} style={{ width: 260 }}>
                    <TaskCard
                      task={task}
                      onPress={() =>
                        (navigation as any).navigate('TaskDetail', { id: task.id })
                      }
                    />
                  </View>
                ))}
              </ScrollView>
              {taskTotal > 3 && (
                <Pressable style={styles.seeAll}>
                  <Text style={styles.seeAllText}>See all {taskTotal} tasks</Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                </Pressable>
              )}
            </>
          ) : (
            <Text style={styles.emptyText}>No open tasks</Text>
          )}
        </View>

        {/* Reviews */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="chatbubbles-outline" size={18} color={colors.accent} />
            <Text style={styles.sectionTitle}>Reviews</Text>
            {reviewTotal > 0 && (
              <View style={styles.avgRatingBadge}>
                <StarRating rating={averageRating} size="sm" />
                <Text style={styles.avgRatingText}>{averageRating.toFixed(1)}</Text>
              </View>
            )}
          </View>

          {reviews.length > 0 ? (
            <>
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
              {reviewOffset < reviewTotal && (
                <Pressable onPress={loadMoreReviews} style={styles.loadMoreBtn} disabled={loadingMoreReviews}>
                  {loadingMoreReviews ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Text style={styles.loadMoreText}>Load more reviews</Text>
                  )}
                </Pressable>
              )}
            </>
          ) : (
            <View style={styles.emptyReviews}>
              <Ionicons name="chatbubbles-outline" size={40} color={colors.border} />
              <Text style={styles.emptyText}>No reviews yet</Text>
            </View>
          )}
        </View>

        {/* Bottom spacing for fixed bar */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Fixed bottom action bar */}
      <View style={styles.bottomBar}>
        {isOwnProfile ? (
          <GamifiedButton
            label="Edit Profile"
            onPress={() => (navigation as any).navigate('EditProfile')}
          />
        ) : (
          <View style={styles.bottomActions}>
            <GamifiedButton
              label="View Tasks"
              onPress={() =>
                tasksRef.current?.scrollTo({ y: 600, animated: true })
              }
              style={{ flex: 1, marginRight: 10 }}
            />
            <GamifiedButton
              label="Invite to Swap"
              variant="secondary"
              onPress={() =>
                Alert.alert('Coming Soon', 'This feature is coming in the next update!')
              }
              style={{ flex: 1 }}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  errorText: {
    ...typography.body,
    color: colors.urgent,
    textAlign: 'center',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerBtn: {
    padding: 4,
  },
  headerName: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  backBtn: {
    padding: spacing.md,
  },

  scrollContent: {
    paddingBottom: 24,
  },

  // Hero
  heroCard: {
    backgroundColor: colors.card,
    borderBottomLeftRadius: radii.xl,
    borderBottomRightRadius: radii.xl,
    padding: spacing.lg,
    ...shadow.card,
    marginBottom: spacing.md,
  },
  heroNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroName: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 6,
  },
  heroMetaText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  bio: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    paddingBottom: 2,
  },

  // Section
  section: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    padding: spacing.md,
    ...shadow.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    flex: 1,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 10,
    alignSelf: 'flex-end',
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  avgRatingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  avgRatingText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  emptyReviews: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  loadMoreBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 4,
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },

  // Bottom bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    paddingBottom: 24,
  },
  bottomActions: {
    flexDirection: 'row',
  },
});
