import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

type Size = 'sm' | 'md' | 'lg';

const SIZES: Record<Size, number> = { sm: 12, md: 18, lg: 24 };

type Props = {
  rating: number;
  size?: Size;
  interactive?: boolean;
  onRate?: (value: number) => void;
};

const iconFor = (i: number, rating: number): React.ComponentProps<typeof Ionicons>['name'] => {
  if (rating >= i) return 'star';
  if (rating >= i - 0.5) return 'star-half-outline';
  return 'star-outline';
};

export const StarRating: React.FC<Props> = ({ rating, size = 'md', interactive, onRate }) => {
  const px = SIZES[size];

  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((i) => (
        <StarItem
          key={i}
          index={i}
          rating={rating}
          px={px}
          interactive={!!interactive}
          onRate={onRate}
        />
      ))}
    </View>
  );
};

const StarItem: React.FC<{
  index: number;
  rating: number;
  px: number;
  interactive: boolean;
  onRate?: (value: number) => void;
}> = ({ index, rating, px, interactive, onRate }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const filled = rating >= index;

  const onPress = () => {
    if (!interactive || !onRate) return;
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.4, useNativeDriver: true, speed: 30, bounciness: 14 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 10 }),
    ]).start();
    onRate(index);
  };

  return (
    <Pressable disabled={!interactive} onPress={onPress} hitSlop={4}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons
          name={iconFor(index, rating)}
          size={px}
          color={filled || rating >= index - 0.5 ? colors.gold : colors.border}
        />
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2 },
});
