import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { colors, radii, typography } from '../theme';

type Props = {
  current: number;
  total: number;
};

export const ProgressBar: React.FC<Props> = ({ current, total }) => {
  const safeTotal = Math.max(total, 1);
  const safeCurrent = Math.min(Math.max(current, 0), safeTotal);

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {Array.from({ length: safeTotal }).map((_, i) => (
          <Segment key={i} filled={i < safeCurrent} index={i} />
        ))}
      </View>
      <Text style={styles.label}>
        Step {safeCurrent} of {safeTotal}
      </Text>
    </View>
  );
};

const Segment: React.FC<{ filled: boolean; index: number }> = ({ filled, index }) => {
  const progress = useRef(new Animated.Value(filled ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: filled ? 1 : 0,
      duration: 300,
      delay: index * 50,
      useNativeDriver: false,
    }).start();
  }, [filled, index, progress]);

  const backgroundColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.border, colors.accent],
  });

  return <Animated.View style={[styles.segment, { backgroundColor }]} />;
};

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  segment: {
    flex: 1,
    height: 10,
    borderRadius: radii.pill,
  },
  label: {
    ...typography.helper,
    marginTop: 8,
    textAlign: 'center',
  },
});
