import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, shadow } from '../theme';
import { timeAgo } from '../utils/timeAgo';
import type { Deliverable } from '../types/swap.types';

type Props = {
  deliverable: Deliverable;
};

const extractFileName = (url: string): string => {
  try {
    const u = new URL(url);
    const last = u.pathname.split('/').filter(Boolean).pop();
    return decodeURIComponent(last ?? u.hostname);
  } catch {
    return url;
  }
};

export const DeliverableCard: React.FC<Props> = ({ deliverable }) => {
  const target = deliverable.file_url ?? deliverable.link;
  const icon = deliverable.file_url ? 'document-outline' : 'link-outline';
  const displayText = deliverable.file_url
    ? extractFileName(deliverable.file_url)
    : deliverable.link ?? 'Open';

  const openLink = async () => {
    if (!target) return;
    const supported = await Linking.canOpenURL(target);
    if (supported) Linking.openURL(target);
  };

  return (
    <View style={styles.card}>
      <Pressable onPress={openLink} style={styles.row}>
        <View style={styles.iconWrap}>
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Deliverable</Text>
          <Text style={styles.target} numberOfLines={1}>
            {displayText}
          </Text>
        </View>
        {target ? <Ionicons name="open-outline" size={18} color={colors.textSecondary} /> : null}
      </Pressable>

      {deliverable.notes ? (
        <View style={styles.notesWrap}>
          <Ionicons name="create-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.notes}>{deliverable.notes}</Text>
        </View>
      ) : null}

      <Text style={styles.time}>{timeAgo(deliverable.created_at)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    padding: 14,
    ...shadow.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryExtraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  target: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 2,
  },
  notesWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  notes: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
    lineHeight: 18,
  },
  time: {
    marginTop: 8,
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
