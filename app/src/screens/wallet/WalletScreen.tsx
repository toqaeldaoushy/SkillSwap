import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Animated,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../config/api';
import { TransactionItem } from '../../components/TransactionItem';
import { WalletStatCard } from '../../components/WalletStatCard';
import { GamifiedButton } from '../../components/GamifiedButton';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import { formatCredits } from '../../utils/formatCredits';
import type { Transaction, TransactionType, Wallet } from '../../types/wallet.types';
import type { WalletStackScreenProps } from '../../navigation/types';

type TypeFilter = 'All' | TransactionType;

const TYPE_FILTERS: TypeFilter[] = ['All', 'earned', 'spent', 'held', 'released', 'topup'];
const TYPE_LABEL: Record<TypeFilter, string> = {
  All: 'All',
  earned: 'Earned',
  spent: 'Spent',
  held: 'Held',
  released: 'Released',
  topup: 'Top-up',
};

const PAGE_SIZE = 20;

export const WalletScreen: React.FC<WalletStackScreenProps<'Wallet'>> = ({ navigation }) => {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWallet = useCallback(async () => {
    const { data } = await api.get<Wallet>('/api/credits/wallet');
    setWallet(data);
  }, []);

  const fetchTransactions = useCallback(
    async (nextOffset: number, replace: boolean) => {
      const params: Record<string, string> = {
        limit: String(PAGE_SIZE),
        offset: String(nextOffset),
      };
      if (typeFilter !== 'All') params.type = typeFilter;
      const { data } = await api.get<{ transactions: Transaction[] }>(
        '/api/credits/transactions',
        { params }
      );
      const rows = data.transactions ?? [];
      setTransactions((prev) => (replace ? rows : [...prev, ...rows]));
      setHasMore(rows.length === PAGE_SIZE);
      setOffset(nextOffset + rows.length);
    },
    [typeFilter]
  );

  const refresh = useCallback(async () => {
    setError(null);
    try {
      await Promise.all([fetchWallet(), fetchTransactions(0, true)]);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not load wallet');
    }
  }, [fetchWallet, fetchTransactions]);

  useEffect(() => {
    setLoading(true);
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const onLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      await fetchTransactions(offset, false);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not load more');
    } finally {
      setLoadingMore(false);
    }
  };

  const showHoldInfo = () => {
    Alert.alert('Credits on hold', 'Credits held in active swaps.');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Wallet</Text>
        <Pressable
          onPress={onRefresh}
          hitSlop={8}
          style={styles.iconBtn}
          disabled={refreshing}
        >
          <Ionicons name="refresh-outline" size={22} color={colors.textPrimary} />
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
        <LinearGradient
          colors={[colors.primary, colors.primaryLight]}
          style={styles.hero}
        >
          <Text style={styles.heroLabel}>Available Balance</Text>
          <View style={styles.heroRow}>
            <Ionicons name="star" size={32} color={colors.gold} />
            <Text style={styles.heroBalance}>
              {formatCredits(wallet?.credit_balance ?? 0)}
            </Text>
          </View>

          <View style={styles.heroPillsRow}>
            <View style={styles.holdPill}>
              <Ionicons name="lock-closed-outline" size={14} color={colors.gold} />
              <Text style={styles.holdText}>
                {formatCredits(wallet?.credits_on_hold ?? 0)} on hold
              </Text>
            </View>
            <Pressable onPress={showHoldInfo} hitSlop={10}>
              <Ionicons name="information-circle-outline" size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          <Pressable
            onPress={() => navigation.navigate('TopUp')}
            style={styles.topUpBtn}
          >
            <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
            <Text style={styles.topUpText}>Top Up Credits</Text>
          </Pressable>
        </LinearGradient>

        <View style={styles.statsRow}>
          <WalletStatCard
            label="Total Earned"
            value={formatCredits(wallet?.total_credits_earned ?? 0)}
            icon="trending-up-outline"
            iconColor={colors.accent}
            style={styles.statHalf}
          />
          <WalletStatCard
            label="Total Spent"
            value={formatCredits(wallet?.total_credits_spent ?? 0)}
            icon="trending-down-outline"
            iconColor={colors.urgent}
            style={styles.statHalf}
          />
        </View>
        <View style={styles.statsRow}>
          <WalletStatCard
            label="Swap Count"
            value={formatCredits(wallet?.swap_count ?? 0)}
            icon="swap-horizontal-outline"
            iconColor={colors.primary}
            style={styles.statHalf}
          />
          <WalletStatCard
            label="Credits on Hold"
            value={formatCredits(wallet?.credits_on_hold ?? 0)}
            icon="lock-closed-outline"
            iconColor={colors.gold}
            style={styles.statHalf}
          />
        </View>

        <View style={styles.txHeaderRow}>
          <Ionicons name="list-outline" size={20} color={colors.textPrimary} />
          <Text style={styles.txHeader}>Transaction History</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {TYPE_FILTERS.map((t) => {
            const active = typeFilter === t;
            return (
              <Pressable
                key={t}
                onPress={() => setTypeFilter(t)}
                style={[
                  styles.filterPill,
                  { backgroundColor: active ? colors.primary : '#F0F0F0' },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {TYPE_LABEL[t]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading ? (
          <View style={styles.txList}>
            {[0, 1, 2, 3, 4].map((i) => (
              <SkeletonRow key={i} />
            ))}
          </View>
        ) : transactions.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="wallet-outline" size={80} color={colors.border} />
            <Text style={styles.emptyTitle}>No transactions yet</Text>
            <Text style={styles.emptySub}>Start swapping to earn credits</Text>
            <View style={{ width: 220, marginTop: spacing.md }}>
              <GamifiedButton
                label="Browse Tasks"
                onPress={() => navigation.getParent()?.navigate('HomeTab' as never)}
              />
            </View>
          </View>
        ) : (
          <FlatList
            data={transactions}
            keyExtractor={(t) => t.id}
            scrollEnabled={false}
            renderItem={({ item }) => <TransactionItem transaction={item} />}
            contentContainerStyle={styles.txList}
            ListFooterComponent={
              hasMore ? (
                <Pressable
                  onPress={onLoadMore}
                  disabled={loadingMore}
                  style={styles.loadMore}
                >
                  <Text style={styles.loadMoreText}>
                    {loadingMore ? 'Loading…' : 'Load More'}
                  </Text>
                </Pressable>
              ) : null
            }
          />
        )}

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.urgent} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const SkeletonRow: React.FC = () => {
  const opacity = React.useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.3, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View style={[styles.skeletonRow, { opacity }]}>
      <View style={styles.skeletonCircle} />
      <View style={{ flex: 1, gap: 6 }}>
        <View style={[styles.skeletonBar, { width: '60%' }]} />
        <View style={[styles.skeletonBar, { width: '30%' }]} />
      </View>
      <View style={[styles.skeletonBar, { width: 60 }]} />
    </Animated.View>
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
  },
  title: { ...typography.h1 },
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
  hero: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    ...shadow.card,
  },
  heroLabel: {
    color: '#E8F5F0',
    fontWeight: '700',
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  heroBalance: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '900',
  },
  heroPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.sm,
  },
  holdPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  holdText: { color: colors.gold, fontWeight: '800', fontSize: 12 },
  topUpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.lg,
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderRadius: radii.md,
  },
  topUpText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 15,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: spacing.md,
  },
  statHalf: { flex: 1 },
  txHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  txHeader: { ...typography.h2, fontSize: 18 },
  filterRow: { gap: 8, paddingVertical: 6 },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  filterText: { fontWeight: '700', fontSize: 12 },
  txList: { marginTop: 6 },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyTitle: { ...typography.h2, marginTop: spacing.md },
  emptySub: { ...typography.bodyMuted, marginTop: 4 },
  loadMore: {
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  loadMoreText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 14,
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
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  skeletonCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.border,
  },
  skeletonBar: {
    height: 12,
    backgroundColor: colors.border,
    borderRadius: 6,
  },
});
