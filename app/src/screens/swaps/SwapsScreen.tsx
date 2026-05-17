import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../config/api';
import { SwapCard } from '../../components/SwapCard';
import { SkeletonCard } from '../../components/SkeletonCard';
import { GamifiedButton } from '../../components/GamifiedButton';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { Swap, SwapRole, SwapStatus } from '../../types/swap.types';
import type { SwapsStackScreenProps } from '../../navigation/types';

type StatusFilter = 'All' | SwapStatus;
const STATUS_FILTERS: StatusFilter[] = ['All', 'pending', 'accepted', 'completed', 'cancelled'];

const STATUS_LABEL: Record<StatusFilter, string> = {
  All: 'All',
  pending: 'Pending',
  accepted: 'Accepted',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const SwapsScreen: React.FC<SwapsStackScreenProps<'Swaps'>> = ({ navigation }) => {
  const [role, setRole] = useState<SwapRole>('seeker');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [swaps, setSwaps] = useState<Swap[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSwaps = useCallback(async () => {
    setError(null);
    try {
      const params: Record<string, string> = { role };
      if (statusFilter !== 'All') params.status = statusFilter;
      const { data } = await api.get<{ swaps: Swap[] }>('/api/swaps/my', { params });
      setSwaps(data.swaps ?? []);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not load swaps');
      setSwaps([]);
    }
  }, [role, statusFilter]);

  useEffect(() => {
    setLoading(true);
    fetchSwaps().finally(() => setLoading(false));
  }, [fetchSwaps]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchSwaps();
    setRefreshing(false);
  };

  const renderEmpty = () => (
    <View style={styles.empty}>
      <Ionicons name="file-tray-outline" size={96} color={colors.border} />
      <Text style={styles.emptyTitle}>No swaps yet</Text>
      <Text style={styles.emptySub}>Browse tasks to get started</Text>
      <View style={{ width: 220, marginTop: spacing.md }}>
        <GamifiedButton
          label="Browse Tasks"
          onPress={() => navigation.getParent()?.navigate('HomeTab' as never)}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Swaps</Text>
      </View>

      <View style={styles.roleRow}>
        <RoleTab
          label="As Seeker"
          icon="person-outline"
          active={role === 'seeker'}
          onPress={() => setRole('seeker')}
        />
        <RoleTab
          label="As Provider"
          icon="hammer-outline"
          active={role === 'provider'}
          onPress={() => setRole('provider')}
        />
      </View>

      <View style={styles.statusRow}>
        {STATUS_FILTERS.map((s) => {
          const active = statusFilter === s;
          return (
            <Pressable
              key={s}
              onPress={() => setStatusFilter(s)}
              style={[
                styles.statusPill,
                { backgroundColor: active ? colors.primary : '#F0F0F0' },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: active ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                {STATUS_LABEL[s]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.listContent}>
          {[0, 1, 2].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </View>
      ) : (
        <FlatList
          data={swaps}
          keyExtractor={(s) => s.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <SwapCard
              swap={item}
              role={role}
              onPress={() => navigation.navigate('ActiveSwap', { id: item.id })}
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
    </SafeAreaView>
  );
};

const RoleTab: React.FC<{
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  active: boolean;
  onPress: () => void;
}> = ({ label, icon, active, onPress }) => (
  <Pressable
    onPress={onPress}
    style={[
      styles.roleTab,
      { backgroundColor: active ? colors.primary : '#F0F0F0' },
    ]}
  >
    <Ionicons name={icon} size={16} color={active ? '#FFFFFF' : colors.textSecondary} />
    <Text
      style={[
        styles.roleText,
        { color: active ? '#FFFFFF' : colors.textSecondary },
      ]}
    >
      {label}
    </Text>
  </Pressable>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  title: { ...typography.h1 },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  roleTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radii.pill,
    ...shadow.card,
  },
  roleText: { fontWeight: '800', fontSize: 14 },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    marginTop: spacing.md,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  statusText: { fontWeight: '700', fontSize: 12 },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 80,
    paddingTop: spacing.md,
    flexGrow: 1,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyTitle: { ...typography.h2, marginTop: spacing.md },
  emptySub: { ...typography.bodyMuted, marginTop: 4 },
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
  errorText: { color: colors.urgent, fontWeight: '700', flex: 1 },
});
