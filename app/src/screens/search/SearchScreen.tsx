import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../config/api';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import { UserCard } from '../../components/UserCard';
import { SkeletonCard } from '../../components/SkeletonCard';
import { debounce } from '../../utils/debounce';
import { CATEGORIES } from '../../constants/categories';
import { useAuthStore } from '../../store/authStore';
import type { User } from '../../types/user.types';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { MainTabsParamList, SearchStackParamList } from '../../navigation/types';

type Props = CompositeScreenProps<
  NativeStackScreenProps<SearchStackParamList, 'Search'>,
  BottomTabScreenProps<MainTabsParamList>
>;

const RATING_OPTIONS = [
  { label: 'Any', value: 0 },
  { label: '3+', value: 3 },
  { label: '4+', value: 4 },
  { label: '4.5+', value: 4.5 },
];

const SKILL_OPTIONS = [
  { label: 'All', value: '' },
  ...CATEGORIES.map((c) => ({ label: c.name, value: c.name })),
];

const LIMIT = 20;

export const SearchScreen: React.FC<Props> = ({ navigation }) => {
  const currentUserId = useAuthStore((s) => s.user?.id);

  const [query, setQuery] = useState('');
  const [skill, setSkill] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [filtersVisible, setFiltersVisible] = useState(false);

  const [users, setUsers] = useState<User[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const offsetRef = useRef(0);
  const hasMore = useRef(true);

  // ---------------------------------------------------------------------------
  // Fetch
  // ---------------------------------------------------------------------------
  const fetchUsers = useCallback(
    async (opts: { q: string; skill: string; rating: number; offset: number; replace: boolean }) => {
      const params: Record<string, string | number> = { limit: LIMIT, offset: opts.offset };
      if (opts.q.trim()) params.q = opts.q.trim();
      if (opts.skill) params.skill = opts.skill;
      if (opts.rating > 0) params.min_rating = opts.rating;

      try {
        const res = await api.get<{ users: User[]; total_count: number }>('/api/users/search', {
          params,
        });
        const incoming = res.data.users ?? [];
        setTotalCount(res.data.total_count ?? 0);
        if (opts.replace) {
          setUsers(incoming);
        } else {
          setUsers((prev) => [...prev, ...incoming]);
        }
        hasMore.current = incoming.length === LIMIT;
        offsetRef.current = opts.offset + incoming.length;
      } catch (e: any) {
        setError(e?.response?.data?.error ?? 'Failed to load users');
      }
    },
    []
  );

  // Initial load
  useEffect(() => {
    setLoading(true);
    setError(null);
    offsetRef.current = 0;
    hasMore.current = true;
    fetchUsers({ q: '', skill: '', rating: 0, offset: 0, replace: true }).finally(() =>
      setLoading(false)
    );
  }, [fetchUsers]);

  // Debounced search triggered by query/filter changes
  const debouncedSearch = useMemo(
    () =>
      debounce((q: string, sk: string, rating: number) => {
        setLoading(true);
        setError(null);
        offsetRef.current = 0;
        hasMore.current = true;
        fetchUsers({ q, skill: sk, rating, offset: 0, replace: true }).finally(() =>
          setLoading(false)
        );
      }, 500),
    [fetchUsers]
  );

  useEffect(() => {
    debouncedSearch(query, skill, minRating);
  }, [query, skill, minRating, debouncedSearch]);

  // Pull to refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    offsetRef.current = 0;
    hasMore.current = true;
    await fetchUsers({ q: query, skill, rating: minRating, offset: 0, replace: true });
    setRefreshing(false);
  }, [fetchUsers, query, skill, minRating]);

  // Infinite scroll
  const onEndReached = useCallback(async () => {
    if (loadingMore || !hasMore.current) return;
    setLoadingMore(true);
    await fetchUsers({
      q: query,
      skill,
      rating: minRating,
      offset: offsetRef.current,
      replace: false,
    });
    setLoadingMore(false);
  }, [fetchUsers, loadingMore, query, skill, minRating]);

  const anyFilterActive = minRating > 0 || skill !== '';

  const clearFilters = () => {
    setMinRating(0);
    setSkill('');
  };

  // ---------------------------------------------------------------------------
  // Filter panel animation
  // ---------------------------------------------------------------------------
  const filterHeight = useRef(new Animated.Value(0)).current;
  const toggleFilters = () => {
    const toValue = filtersVisible ? 0 : 1;
    Animated.spring(filterHeight, {
      toValue,
      useNativeDriver: false,
      speed: 20,
      bounciness: 4,
    }).start();
    setFiltersVisible((v) => !v);
  };

  const filterMaxHeight = filterHeight.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 200],
  });

  // ---------------------------------------------------------------------------
  // Render helpers
  // ---------------------------------------------------------------------------
  const renderItem = useCallback(
    ({ item }: { item: User }) => (
      <UserCard
        user={item}
        onPress={() => (navigation as any).navigate('UserProfile', { userId: item.id })}
      />
    ),
    [navigation]
  );

  const keyExtractor = useCallback((item: User) => item.id, []);

  const ListEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyWrap}>
        <Ionicons name="people-outline" size={64} color={colors.border} />
        <Text style={styles.emptyTitle}>No users found</Text>
        <Text style={styles.emptySubtitle}>Try a different search or clear filters</Text>
      </View>
    );
  };

  const ListFooter = () =>
    loadingMore ? (
      <View style={{ paddingVertical: 16 }}>
        <SkeletonCard />
      </View>
    ) : null;

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------
  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Discover</Text>
        <Pressable onPress={toggleFilters} style={styles.filterBtn} hitSlop={8}>
          <Ionicons
            name="options-outline"
            size={22}
            color={anyFilterActive ? colors.primary : colors.textSecondary}
          />
          {anyFilterActive && <View style={styles.filterDot} />}
        </Pressable>
      </View>

      {/* Search bar */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or skill..."
            placeholderTextColor={colors.textSecondary}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle-outline" size={20} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Collapsible filters */}
      <Animated.View style={[styles.filterPanel, { maxHeight: filterMaxHeight, overflow: 'hidden' }]}>
        {/* Rating pills */}
        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>Min Rating</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {RATING_OPTIONS.map((opt) => (
              <Pressable
                key={opt.value}
                onPress={() => setMinRating(opt.value)}
                style={[
                  styles.pill,
                  minRating === opt.value && styles.pillActive,
                ]}
              >
                {opt.value > 0 && (
                  <Ionicons
                    name="star"
                    size={11}
                    color={minRating === opt.value ? '#FFFFFF' : colors.gold}
                  />
                )}
                <Text style={[styles.pillText, minRating === opt.value && styles.pillTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Skill pills */}
        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>Skill Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {SKILL_OPTIONS.map((opt) => (
              <Pressable
                key={opt.value}
                onPress={() => setSkill(opt.value)}
                style={[styles.pill, skill === opt.value && styles.pillActive]}
              >
                <Text style={[styles.pillText, skill === opt.value && styles.pillTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {anyFilterActive && (
          <Pressable onPress={clearFilters} style={styles.clearFilters}>
            <Ionicons name="close-circle-outline" size={14} color={colors.textSecondary} />
            <Text style={styles.clearFiltersText}>Clear Filters</Text>
          </Pressable>
        )}
      </Animated.View>

      {/* Results count */}
      {!loading && (
        <View style={styles.countRow}>
          <Text style={styles.countText}>
            {totalCount} {totalCount === 1 ? 'user' : 'users'} found
          </Text>
        </View>
      )}

      {/* List */}
      {loading ? (
        <View style={styles.listContent}>
          {[0, 1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </View>
      ) : error ? (
        <View style={styles.emptyWrap}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.urgent} />
          <Text style={styles.emptyTitle}>Something went wrong</Text>
          <Text style={styles.emptySubtitle}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={ListEmpty}
          ListFooterComponent={ListFooter}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  headerTitle: {
    ...typography.h1,
    fontSize: 26,
  },
  filterBtn: {
    position: 'relative',
    padding: 6,
  },
  filterDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  searchWrap: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    ...shadow.card,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: colors.textPrimary,
    padding: 0,
  },
  filterPanel: {
    backgroundColor: colors.card,
    marginHorizontal: spacing.md,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    marginBottom: spacing.sm,
    ...shadow.card,
  },
  filterSection: {
    marginBottom: 10,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  pillActive: {
    backgroundColor: colors.primary,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  clearFilters: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingBottom: 10,
  },
  clearFiltersText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  countRow: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
  },
});
