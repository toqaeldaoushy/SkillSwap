import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors, radii, shadow } from '../theme';

export const SkeletonCard: React.FC = () => {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.3, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View style={[styles.card, { opacity }]}>
      <View style={[styles.bar, { width: '40%', height: 12 }]} />
      <View style={[styles.bar, { width: '90%', height: 18, marginTop: 12 }]} />
      <View style={[styles.bar, { width: '70%', height: 18, marginTop: 8 }]} />
      <View style={[styles.bar, { width: '30%', height: 16, marginTop: 16, borderRadius: 999 }]} />
      <View style={styles.bottomRow}>
        <View style={[styles.bar, { width: 120, height: 16 }]} />
        <View style={[styles.bar, { width: 80, height: 28, borderRadius: 999 }]} />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    padding: 16,
    marginBottom: 12,
    ...shadow.card,
  },
  bar: {
    backgroundColor: colors.border,
    borderRadius: radii.sm,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
});
