import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { colors, radii, shadow } from '../theme';

type Variant = 'primary' | 'secondary' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};

export const GamifiedButton: React.FC<Props> = ({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const bounce = () => {
    Animated.sequence([
      Animated.spring(scale, {
        toValue: 0.94,
        useNativeDriver: true,
        speed: 50,
        bounciness: 8,
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 30,
        bounciness: 14,
      }),
    ]).start();
  };

  const handlePress = () => {
    if (disabled || loading) return;
    bounce();
    onPress();
  };

  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
      ? colors.urgent
      : 'transparent';

  const borderColor =
    variant === 'secondary' ? colors.primary : 'transparent';

  const textColor = variant === 'secondary' ? colors.primary : '#FFFFFF';

  const isDimmed = disabled || loading;

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        onPress={handlePress}
        disabled={isDimmed}
        style={[
          styles.button,
          {
            backgroundColor: bg,
            borderColor,
            borderWidth: variant === 'secondary' ? 2 : 0,
            opacity: isDimmed ? 0.6 : 1,
          },
          variant !== 'secondary' && shadow.button,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={variant === 'secondary' ? colors.primary : colors.accent} />
        ) : (
          <Text style={[styles.label, { color: textColor }]}>{label}</Text>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  button: {
    height: 56,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    width: '100%',
  },
  label: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
