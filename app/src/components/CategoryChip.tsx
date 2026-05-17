import React from 'react';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '../theme';
import type { Category } from '../types/task.types';

type Props = {
  category: Category;
  selected: boolean;
  onPress: () => void;
  style?: ViewStyle;
};

export const CategoryChip: React.FC<Props> = ({ category, selected, onPress, style }) => {
  const bg = selected ? category.color : '#F0F0F0';
  const fg = selected ? '#FFFFFF' : colors.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, { backgroundColor: bg }, style]}
    >
      <Ionicons name={category.icon as any} size={16} color={fg} />
      <Text style={[styles.text, { color: fg }]}>{category.name}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    gap: 6,
  },
  text: {
    fontSize: 14,
    fontWeight: '700',
  },
});
