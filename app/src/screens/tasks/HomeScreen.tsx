import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../config/api';
import { useAuthStore } from '../../store/authStore';
import { TaskCard } from '../../components/TaskCard';
import { FilterBar } from '../../components/FilterBar';
import { CreditBadge } from '../../components/CreditBadge';
import { SkeletonCard } from '../../components/SkeletonCard';
import { GamifiedButton } from '../../components/GamifiedButton';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { Task, TaskLevel } from '../../types/task.types';
import type { Profile } from '../../types/auth.types';
import type { HomeStackScreenProps } from '../../navigation/types';

type LevelFilter = 'All' | TaskLevel;

export const HomeScreen: React.FC<HomeStackScreenProps<'Home'>> = ({ navigation }) => {
  const profile = useAuthStore((s) => s.profile);
  const user = useAuthStore((s) => s.user);
  const setProfile = useAuthStore((s) => s.setProfile);

  const fetchProfile = useCallback(async () => {
    try {
      const { data } = await api.get<Profile>('/api/auth/me');
      setProfile(data);
    } catch (err) {
      // silent; credit_balance shows 0 until profile loads
    }
  }, [setProfile]);

  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const { data } = await api.get<{ unread_count?: number; notifications?: unknown[] }>(
        '/api/notifications',
        { params: { unread_only: 'true', limit: 1 } }
      );
      if (typeof data.unread_count === 'number') {
        setUnreadCount(data.unread_count);
      } else {
        setUnreadCount(data.notifications?.length ?? 0);
      }
    } catch {
      setUnreadCount(0);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
    fetchUnreadCount();
  }, [fetchProfile, fetchUnreadCount]);

const firstName = profile?.full_name?.split(' ')[0] 
  || user?.email?.split('@')[0] 
  || 'there';
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState<string | null>(null);
  const [level, setLevel] = useState<LevelFilter>('All');
  const [isUrgent, setIsUrgent] = useState(false);
  const [search, setSearch] = useState('');

  const fetchTasks = useCallback(async () => {
    setError(null);
    try {
      const params: Record<string, string> = { status: 'open', limit: '20' };
      if (category) params.category_id = category;
      if (level !== 'All') params.level = level;
      if (isUrgent) params.is_urgent = 'true';
      if (search.trim()) params.search = search.trim();

      const { data } = await api.get<{ tasks: Task[] }>('/api/tasks', { params });
      setTasks(data.tasks ?? []);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not load tasks');
      setTasks([]);
    }
  }, [category, level, isUrgent, search]);

  useEffect(() => {
    setLoading(true);
    fetchTasks().finally(() => setLoading(false));
  }, [fetchTasks]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchTasks(), fetchProfile()]);
    setRefreshing(false);
  };

  const renderEmpty = () => (
    <View style={styles.empty}>
      <Ionicons name="search-circle-outline" size={96} color={colors.border} />
      <Text style={styles.emptyTitle}>No tasks found</Text>
      <Text style={styles.emptySub}>Be the first to post one!</Text>
      <View style={{ width: 220, marginTop: spacing.md }}>
        <GamifiedButton label="Post a Task" onPress={() => navigation.navigate('PostTask')} />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hello, {firstName}!</Text>
        <Pressable
          onPress={() => navigation.navigate('Notifications')}
          hitSlop={8}
          style={styles.iconBtn}
        >
          <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
          {unreadCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <View style={styles.creditWrap}>
        <CreditBadge credits={profile?.credit_balance ?? 0} size="lg" />
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={20} color={colors.textSecondary} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search for a skill..."
          placeholderTextColor={colors.textSecondary}
          style={styles.searchInput}
          returnKeyType="search"
        />
      </View>

      <View style={styles.filterWrap}>
        <FilterBar
          selectedCategory={category}
          onSelectCategory={setCategory}
          selectedLevel={level}
          onSelectLevel={setLevel}
          isUrgent={isUrgent}
          onToggleUrgent={() => setIsUrgent((v) => !v)}
        />
      </View>

      {loading ? (
        <View style={styles.listContent}>
          {[0, 1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </View>
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TaskCard
              task={item}
              onPress={() => navigation.navigate('TaskDetail', { id: item.id })}
            />
          )}
          ListEmptyComponent={!error ? renderEmpty : null}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
        />
      )}

      {error ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle-outline" size={18} color={colors.urgent} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <Pressable
        onPress={() => navigation.navigate('PostTask')}
        style={styles.fab}
      >
        <Ionicons name="add" size={32} color="#FFFFFF" />
      </Pressable>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    marginBottom: 16,
  },
  greeting: {
    ...typography.h1,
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
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.urgent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.card,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  creditWrap: {
    paddingHorizontal: spacing.lg,
    marginBottom: 16,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    height: 48,
    marginHorizontal: spacing.lg,
    marginBottom: 12,
    gap: 8,
    ...shadow.card,
  },
  filterWrap: {
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
    flexGrow: 1,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    ...typography.h2,
    marginTop: spacing.md,
  },
  emptySub: {
    ...typography.bodyMuted,
    marginTop: 4,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFE5E5',
    padding: 12,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: radii.md,
  },
  errorText: {
    color: colors.urgent,
    fontWeight: '700',
    flex: 1,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.button,
  },
});
