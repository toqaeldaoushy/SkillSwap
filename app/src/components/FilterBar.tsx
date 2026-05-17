import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '../theme';
import { CategoryChip } from './CategoryChip';
import { CATEGORIES } from '../constants/categories';
import type { Category, TaskLevel } from '../types/task.types';

type LevelFilter = 'All' | TaskLevel;

type Props = {
  selectedCategory: string | null;
  onSelectCategory: (id: string | null) => void;
  selectedLevel: LevelFilter;
  onSelectLevel: (level: LevelFilter) => void;
  isUrgent: boolean;
  onToggleUrgent: () => void;
};

const ALL_CATEGORY: Category = {
  id: '__all__',
  name: 'All',
  icon: 'globe-outline',
  color: colors.primary,
};

const LEVELS: LevelFilter[] = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export const FilterBar: React.FC<Props> = ({
  selectedCategory,
  onSelectCategory,
  selectedLevel,
  onSelectLevel,
  isUrgent,
  onToggleUrgent,
}) => (
  <View style={styles.wrap}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      <CategoryChip
        category={ALL_CATEGORY}
        selected={!selectedCategory}
        onPress={() => onSelectCategory(null)}
      />
      {CATEGORIES.map((cat) => (
        <CategoryChip
          key={cat.id}
          category={cat}
          selected={selectedCategory === cat.id}
          onPress={() => onSelectCategory(cat.id)}
        />
      ))}
    </ScrollView>

    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.row, styles.rowSpaced]}
    >
      {LEVELS.map((lvl) => {
        const selected = selectedLevel === lvl;
        return (
          <Pressable
            key={lvl}
            onPress={() => onSelectLevel(lvl)}
            style={[
              styles.levelPill,
              { backgroundColor: selected ? colors.primary : '#F0F0F0' },
            ]}
          >
            <Ionicons
              name="bar-chart-outline"
              size={14}
              color={selected ? '#FFFFFF' : colors.textSecondary}
            />
            <Text
              style={[
                styles.levelText,
                { color: selected ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              {lvl}
            </Text>
          </Pressable>
        );
      })}

      <Pressable
        onPress={onToggleUrgent}
        style={[
          styles.levelPill,
          {
            backgroundColor: isUrgent ? colors.urgent : '#F0F0F0',
            marginLeft: 4,
          },
        ]}
      >
        <Ionicons
          name="flame-outline"
          size={14}
          color={isUrgent ? '#FFFFFF' : colors.textSecondary}
        />
        <Text
          style={[
            styles.levelText,
            { color: isUrgent ? '#FFFFFF' : colors.textSecondary },
          ]}
        >
          Urgent only
        </Text>
      </Pressable>
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    paddingVertical: 8,
    backgroundColor: colors.background,
  },
  row: {
    paddingHorizontal: 16,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowSpaced: {
    paddingTop: 8,
  },
  levelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  levelText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
