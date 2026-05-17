import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, shadow } from '../theme';
import { formatCredits } from '../utils/formatCredits';
import type { CreditPack } from '../types/wallet.types';

type Props = {
  pack: CreditPack;
  selected: boolean;
  onPress: () => void;
};

export const CreditPackCard: React.FC<Props> = ({ pack, selected, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () =>
    Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 30, bounciness: 6 }).start();
  const onPressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 6 }).start();

  return (
    <Animated.View style={{ flex: 1, transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[
          styles.card,
          {
            backgroundColor: selected ? colors.primaryExtraLight : colors.card,
            borderColor: selected ? colors.primary : colors.border,
          },
        ]}
      >
        {pack.popular ? (
          <View style={styles.popularBanner}>
            <Ionicons name="star" size={10} color="#FFFFFF" />
            <Text style={styles.popularText}>Most Popular</Text>
          </View>
        ) : null}

        <Text style={styles.name}>{pack.name}</Text>

        <View style={styles.creditsRow}>
          <Text style={styles.creditsNumber}>{formatCredits(pack.credits)}</Text>
          <Text style={styles.creditsLabel}>credits</Text>
        </View>

        <View style={styles.priceRow}>
          <Ionicons name="cash-outline" size={16} color={colors.textPrimary} />
          <Text style={styles.priceText}>EGP {pack.price_egp}</Text>
        </View>

        <Text style={styles.perCredit}>EGP {pack.price_per_credit.toFixed(2)} / credit</Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    padding: 14,
    borderWidth: 2,
    ...shadow.card,
    minHeight: 160,
  },
  popularBanner: {
    position: 'absolute',
    top: -1,
    right: -1,
    backgroundColor: colors.gold,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderTopRightRadius: radii.lg,
    borderBottomLeftRadius: radii.md,
  },
  popularText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 10,
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 8,
    marginTop: 8,
  },
  creditsRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  creditsNumber: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.gold,
  },
  creditsLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  priceText: { fontSize: 14, fontWeight: '800', color: colors.textPrimary },
  perCredit: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 4,
  },
});
