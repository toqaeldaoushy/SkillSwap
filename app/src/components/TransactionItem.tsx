import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { timeAgo } from '../utils/timeAgo';
import { formatCredits } from '../utils/formatCredits';
import type { Transaction, TransactionType } from '../types/wallet.types';

type Cfg = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  bg: string;
  iconColor: string;
  sign: '+' | '-';
  amountColor: string;
  defaultDescription: string;
};

const CONFIG: Record<TransactionType, Cfg> = {
  earned: {
    icon: 'arrow-down-circle-outline',
    bg: '#E0FDF4',
    iconColor: colors.accent,
    sign: '+',
    amountColor: colors.accent,
    defaultDescription: 'Credits earned',
  },
  spent: {
    icon: 'arrow-up-circle-outline',
    bg: '#FFF0F0',
    iconColor: colors.urgent,
    sign: '-',
    amountColor: colors.urgent,
    defaultDescription: 'Credits spent',
  },
  held: {
    icon: 'lock-closed-outline',
    bg: '#FFF8E7',
    iconColor: colors.gold,
    sign: '-',
    amountColor: colors.urgent,
    defaultDescription: 'Credits held',
  },
  released: {
    icon: 'lock-open-outline',
    bg: '#E8F5F0',
    iconColor: colors.primary,
    sign: '+',
    amountColor: colors.accent,
    defaultDescription: 'Credits released',
  },
  topup: {
    icon: 'add-circle-outline',
    bg: '#E8F5F0',
    iconColor: colors.primary,
    sign: '+',
    amountColor: colors.accent,
    defaultDescription: 'Top-up',
  },
};

type Props = {
  transaction: Transaction;
};

export const TransactionItem: React.FC<Props> = ({ transaction }) => {
  const cfg = CONFIG[transaction.type] ?? CONFIG.spent;
  const description = transaction.description ?? cfg.defaultDescription;

  return (
    <View style={styles.row}>
      <View style={[styles.iconWrap, { backgroundColor: cfg.bg }]}>
        <Ionicons name={cfg.icon} size={22} color={cfg.iconColor} />
      </View>

      <View style={styles.middle}>
        <Text style={styles.description} numberOfLines={1}>
          {description}
        </Text>
        <Text style={styles.time}>{timeAgo(transaction.created_at)}</Text>
      </View>

      <View style={styles.amountWrap}>
        <Text style={[styles.amount, { color: cfg.amountColor }]}>
          {cfg.sign}
          {formatCredits(transaction.amount)}
        </Text>
        <Ionicons name="star" size={14} color={colors.gold} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: { flex: 1, gap: 2 },
  description: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  time: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  amountWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  amount: {
    fontSize: 15,
    fontWeight: '900',
  },
});
