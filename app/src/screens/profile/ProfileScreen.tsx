import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../config/api';
import { useAuthStore } from '../../store/authStore';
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

export const ProfileScreen: React.FC<ProfileStackScreenProps<'Profile'>> = ({ navigation }) => {
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewSummary, setReviewSummary] = useState<{ total: number; avg: number }>({
    total: 0,
    avg: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const meRes = await api.get<Profile>('/api/auth/me');
      setProfile(meRes.data);
      const reviewsRes = await api.get<ReviewSummary>('/api/reviews/my', {
        params: { limit: 3 },
      });
      setReviews(reviewsRes.data.reviews ?? []);
      setReviewSummary({
        total: reviewsRes.data.total_count ?? 0,
        avg: reviewsRes.data.average_rating ?? 0,
      });
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not load profile');
    }
  }, [setProfile]);

  useEffect(() => {
    setLoading(true);
    fetchAll().finally(() => setLoading(false));
  }, [fetchAll]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  };

  const onLogout = () => {
    Alert.alert('Log out?', 'You can sign back in any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => clearAuth() },
    ]);
  };

  const fullName = profile?.full_name ?? 'You';
  const skillsOffered = profile?.skills_offered ?? [];
  const skillsNeeded = profile?.skills_needed ?? [];

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
        <Pressable
          onPress={() => Alert.alert('Settings', 'Coming soon')}
          hitSlop={8}
          style={styles.iconBtn}
        >
          <Ionicons name="settings-outline" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.heroCard}>
          <AvatarCircle avatarUrl={profile?.avatar_url} fullName={fullName} size={80} />
          <Text style={styles.fullName}>{fullName}</Text>

          {profile?.university || profile?.major ? (
            <View style={styles.metaRow}>
              {profile?.university ? (
                <View style={styles.metaItem}>
                  <Ionicons name="school-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.metaText}>{profile.university}</Text>
                </View>
              ) : null}
              {profile?.major ? (
                <View style={styles.metaItem}>
                  <Ionicons name="book-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.metaText}>{profile.major}</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.badgesRow}>
            {profile?.is_verified ? (
              <View style={styles.verifiedPill}>
                <Ionicons name="checkmark-circle" size={14} color={colors.accent} />
                <Text style={[styles.badgeText, { color: colors.accent }]}>Verified</Text>
              </View>
            ) : null}
            {profile?.is_premium ? (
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
              value={formatCredits(profile?.swap_count ?? 0)}
              label="Swaps"
            />
            <StatBadge
              icon="star"
              iconColor={colors.gold}
              value={(profile?.rating ?? 0).toFixed(1)}
              label="Rating"
            />
            <StatBadge
              icon="chatbubbles-outline"
              iconColor={colors.primaryLight}
              value={formatCredits(profile?.review_count ?? 0)}
              label="Reviews"
            />
            <StatBadge
              icon="star"
              iconColor={colors.gold}
              value={formatCredits(profile?.credit_balance ?? 0)}
              label="Credits"
            />
          </ScrollView>
        </View>

        <Section title="Bio">
          {profile?.bio ? (
            <Text style={styles.bodyText}>{profile.bio}</Text>
          ) : (
            <Pressable onPress={() => navigation.navigate('EditProfile')}>
              <Text style={styles.placeholderLink}>Add a bio</Text>
            </Pressable>
          )}
        </Section>

        <SkillsSection
          title="Skills I Offer"
          icon="hammer-outline"
          skills={skillsOffered}
          variant="offered"
          emptyLabel="Add skills you offer"
          onEmptyPress={() => navigation.navigate('EditProfile')}
        />

        <SkillsSection
          title="Skills I Need"
          icon="search-outline"
          skills={skillsNeeded}
          variant="needed"
          emptyLabel="Add skills you need"
          onEmptyPress={() => navigation.navigate('EditProfile')}
        />

        <View style={styles.editBtnWrap}>
          <GamifiedButton
            label="Edit Profile"
            variant="secondary"
            onPress={() => navigation.navigate('EditProfile')}
          />
        </View>

        <Section
          title="Reviews"
          icon="chatbubbles-outline"
          right={<StarRating rating={reviewSummary.avg} size="sm" />}
        >
          {loading ? (
            <Text style={styles.muted}>Loading reviews…</Text>
          ) : reviews.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="chatbubbles-outline" size={48} color={colors.border} />
              <Text style={styles.muted}>No reviews yet</Text>
            </View>
          ) : (
            <>
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
              {reviewSummary.total > reviews.length ? (
                <Pressable
                  onPress={() => Alert.alert('All reviews', 'Coming soon')}
                  style={styles.seeAll}
                >
                  <Text style={styles.seeAllText}>See all reviews</Text>
                </Pressable>
              ) : null}
            </>
          )}
        </Section>

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.urgent} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.logoutWrap}>
          <Pressable onPress={onLogout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={20} color={colors.urgent} />
            <Text style={styles.logoutText}>Log Out</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const Section: React.FC<{
  title: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  right?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, icon, right, children }) => (
  <View style={styles.section}>
    <View style={styles.sectionHead}>
      {icon ? <Ionicons name={icon} size={18} color={colors.textPrimary} /> : null}
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={{ flex: 1 }} />
      {right}
    </View>
    {children}
  </View>
);

const SkillsSection: React.FC<{
  title: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  skills: string[];
  variant: 'offered' | 'needed';
  emptyLabel: string;
  onEmptyPress: () => void;
}> = ({ title, icon, skills, variant, emptyLabel, onEmptyPress }) => (
  <Section title={title} icon={icon}>
    {skills.length === 0 ? (
      <Pressable onPress={onEmptyPress}>
        <Text style={styles.placeholderLink}>{emptyLabel}</Text>
      </Pressable>
    ) : (
      <View style={styles.skillsWrap}>
        {skills.map((s) => (
          <SkillChip key={s} skill={s} variant={variant} />
        ))}
      </View>
    )}
  </Section>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  headerTitle: { ...typography.h1 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    ...shadow.card,
  },
  scroll: { padding: spacing.lg, paddingBottom: 100 },
  heroCard: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    padding: spacing.lg,
    ...shadow.card,
  },
  fullName: { ...typography.h1, marginTop: spacing.sm, textAlign: 'center' },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginTop: 6,
  },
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
  statsRow: {
    gap: 8,
    marginTop: spacing.md,
    paddingHorizontal: 4,
  },
  section: { marginTop: spacing.lg },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.sm,
  },
  sectionTitle: { ...typography.h2, fontSize: 18 },
  bodyText: { ...typography.body, lineHeight: 22 },
  placeholderLink: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '700',
  },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  editBtnWrap: { marginTop: spacing.lg },
  muted: { ...typography.bodyMuted, marginTop: 6 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 16 },
  seeAll: { paddingVertical: 8, alignItems: 'center' },
  seeAllText: { color: colors.primary, fontWeight: '800', fontSize: 14 },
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
  logoutWrap: { marginTop: spacing.xl },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.urgent,
  },
  logoutText: { color: colors.urgent, fontWeight: '800', fontSize: 16 },
});
