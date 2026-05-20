import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography } from '../theme';
import { timeAgo } from '../utils/timeAgo';
import type { Notification, NotificationType } from '../types/notification.types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TYPE_META: Record<NotificationType, { icon: IconName; color: string }> = {
  swap_request: { icon: 'git-pull-request-outline', color: '#0D5E45' },
  swap_accepted: { icon: 'checkmark-circle-outline', color: '#00C896' },
  swap_completed: { icon: 'trophy-outline', color: '#00C896' },
  credits_received: { icon: 'star', color: '#FFB800' },
  review_received: { icon: 'chatbubble-outline', color: '#7C3AED' },
  system: { icon: 'information-circle-outline', color: '#6B7280' },
};

const hexWithAlpha = (hex: string, alpha: number) => {
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
};

interface Props {
  notification: Notification;
  onPress: (n: Notification) => void;
  onDelete: (n: Notification) => void;
}

export const NotificationItem: React.FC<Props> = ({ notification, onPress, onDelete }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const meta = TYPE_META[notification.type] ?? TYPE_META.system;

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.98, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5 }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={() => onPress(notification)}
        onLongPress={() => onDelete(notification)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.row,
          { backgroundColor: notification.is_read ? colors.card : '#F8FFF8' },
        ]}
      >
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: hexWithAlpha(meta.color, 0.15) },
          ]}
        >
          <Ionicons name={meta.icon} size={22} color={meta.color} />
        </View>

        <View style={styles.middle}>
          <Text style={styles.title} numberOfLines={1}>
            {notification.title}
          </Text>
          <Text style={styles.body} numberOfLines={2}>
            {notification.body}
          </Text>
          <Text style={styles.time}>{timeAgo(notification.created_at)}</Text>
        </View>

        {!notification.is_read ? <View style={styles.unreadDot} /> : null}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.label,
    fontSize: 15,
  },
  body: {
    ...typography.helper,
    color: colors.textSecondary,
  },
  time: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textSecondary,
    marginTop: 2,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0D5E45',
    marginLeft: spacing.sm,
  },
});
