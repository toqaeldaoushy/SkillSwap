import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '../theme';

type Variant = 'offered' | 'needed';

type Props = {
  skill: string;
  variant: Variant;
  removable?: boolean;
  onRemove?: () => void;
};

const CONFIG: Record<Variant, { bg: string; fg: string; icon: React.ComponentProps<typeof Ionicons>['name'] }> = {
  offered: { bg: '#E8F5F0', fg: colors.primary, icon: 'hammer-outline' },
  needed: { bg: '#FFF8E7', fg: '#D97706', icon: 'search-outline' },
};

export const SkillChip: React.FC<Props> = ({ skill, variant, removable, onRemove }) => {
  const cfg = CONFIG[variant];
  return (
    <View style={[styles.chip, { backgroundColor: cfg.bg }]}>
      <Ionicons name={cfg.icon} size={14} color={cfg.fg} />
      <Text style={[styles.text, { color: cfg.fg }]}>{skill}</Text>
      {removable ? (
        <Pressable onPress={onRemove} hitSlop={6}>
          <Ionicons name="close-circle" size={16} color={cfg.fg} />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  text: {
    fontSize: 13,
    fontWeight: '700',
  },
});
