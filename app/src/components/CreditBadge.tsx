import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '../theme';
import { formatCredits } from '../utils/formatCredits';

type Size = 'sm' | 'md' | 'lg';

type Props = {
  credits: number;
  size?: Size;
  style?: ViewStyle;
};

const SIZES: Record<Size, { paddingV: number; paddingH: number; font: number; icon: number }> = {
  sm: { paddingV: 4, paddingH: 8, font: 12, icon: 14 },
  md: { paddingV: 6, paddingH: 12, font: 14, icon: 16 },
  lg: { paddingV: 10, paddingH: 16, font: 18, icon: 22 },
};

export const CreditBadge: React.FC<Props> = ({ credits, size = 'md', style }) => {
  const dim = SIZES[size];
  return (
    <View
      style={[
        styles.pill,
        {
          paddingVertical: dim.paddingV,
          paddingHorizontal: dim.paddingH,
        },
        style,
      ]}
    >
      <Ionicons name="star" size={dim.icon} color={colors.gold} />
      <Text style={[styles.text, { fontSize: dim.font }]}>{formatCredits(credits)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E7',
    borderColor: colors.gold,
    borderWidth: 1.5,
    borderRadius: radii.pill,
    gap: 6,
    alignSelf: 'flex-start',
  },
  text: {
    color: '#D97706',
    fontWeight: '800',
  },
});
