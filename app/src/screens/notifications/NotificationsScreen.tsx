import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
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
import { NotificationItem } from '../../components/NotificationItem';
import { colors, radii, spacing, typography } from '../../theme';
import type { Notification } from '../../types/notification.types';
import type { HomeStackScreenProps } from '../../navigation/types';

export const NotificationsScreen: React.FC<HomeStackScreenProps<'Notifications'>> = ({
  navigation,
}) => {
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const unreadCount = items.filter((n) => !n.is_read).length;

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get<{ notifications: Notification[] }>(
        '/api/notifications',
        { params: { limit: 30 } }
      );
      setItems(data.notifications ?? []);
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchNotifications().finally(() => setLoading(false));
  }, [fetchNotifications]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchNotifications();
    setRefreshing(false);
  };

  const handlePress = async (n: Notification) => {
    if (!n.is_read) {
      setItems((prev) =>
        prev.map((it) => (it.id === n.id ? { ...it, is_read: true } : it))
      );
      try {
        await api.patch(`/api/notifications/${n.id}/read`);
      } catch {
        // ignore
      }
    }

    const parent = navigation.getParent();
    switch (n.type) {
      case 'swap_request':
      case 'swap_accepted':
      case 'swap_completed': {
        const swapId = n.data?.swap_id;
        if (swapId && parent) {
          parent.navigate('SwapsTab', {
            screen: 'ActiveSwap',
            params: { id: swapId },
          } as any);
        }
        break;
      }
      case 'credits_received':
        if (parent) {
          parent.navigate('WalletTab', { screen: 'Wallet' } as any);
        }
        break;
      case 'review_received':
        if (parent) {
          parent.navigate('ProfileTab', { screen: 'Profile' } as any);
        }
        break;
      case 'system':
      default:
        break;
    }
  };

  const handleDelete = (n: Notification) => {
    Alert.alert('Delete notification?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setItems((prev) => prev.filter((it) => it.id !== n.id));
          try {
            await api.delete(`/api/notifications/${n.id}`);
          } catch {
            // ignore
          }
        },
      },
    ]);
  };

  const handleMarkAllRead = async () => {
    setItems((prev) => prev.map((it) => ({ ...it, is_read: true })));
    try {
      await api.patch('/api/notifications/read-all');
      await fetchNotifications();
    } catch {
      // ignore
    }
  };

  const renderSkeleton = () => (
    <View>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={styles.skeletonRow}>
          <View style={styles.skeletonCircle} />
          <View style={styles.skeletonMiddle}>
            <View style={[styles.skeletonLine, { width: '60%' }]} />
            <View style={[styles.skeletonLine, { width: '90%' }]} />
            <View style={[styles.skeletonLine, { width: '30%', height: 10 }]} />
          </View>
        </View>
      ))}
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.empty}>
      <Ionicons name="notifications-outline" size={96} color={colors.border} />
      <Text style={styles.emptyTitle}>No notifications yet</Text>
      <Text style={styles.emptySub}>Start swapping to get notified</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={8}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Notifications</Text>
        {unreadCount > 0 ? (
          <Pressable onPress={handleMarkAllRead} hitSlop={8}>
            <Text style={styles.markAll}>Mark all read</Text>
          </Pressable>
        ) : (
          <View style={styles.spacer} />
        )}
      </View>

      {loading ? (
        renderSkeleton()
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <NotificationItem
              notification={item}
              onPress={handlePress}
              onDelete={handleDelete}
            />
          )}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={items.length === 0 ? styles.emptyContainer : undefined}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.card },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h2,
    flex: 1,
    textAlign: 'center',
  },
  markAll: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  spacer: { width: 36 },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyContainer: { flexGrow: 1 },
  emptyTitle: {
    ...typography.h2,
    marginTop: spacing.md,
  },
  emptySub: {
    ...typography.bodyMuted,
    marginTop: 4,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  skeletonCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.border,
  },
  skeletonMiddle: { flex: 1, gap: 6 },
  skeletonLine: {
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.border,
  },
});
