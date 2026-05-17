import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radii, typography } from '../theme';

type Props = TextInputProps & {
  label?: string;
  error?: string | null;
  icon?: React.ReactNode;
  containerStyle?: ViewStyle;
};

export const GamifiedInput: React.FC<Props> = ({
  label,
  error,
  icon,
  containerStyle,
  onFocus,
  onBlur,
  style,
  multiline,
  ...rest
}) => {
  const [focused, setFocused] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (error) {
      Animated.sequence([
        Animated.timing(shake, { toValue: 8, duration: 50, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -8, duration: 50, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 6, duration: 50, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -6, duration: 50, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start();
    }
  }, [error, shake]);

  const borderColor = error
    ? colors.urgent
    : focused
    ? colors.accent
    : colors.border;

  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Animated.View
        style={[
          styles.field,
          multiline ? styles.fieldMultiline : styles.fieldSingle,
          { borderColor, transform: [{ translateX: shake }] },
        ]}
      >
        {icon ? (
          <View style={[styles.icon, multiline ? styles.iconMultiline : null]}>
            {icon}
          </View>
        ) : null}
        <TextInput
          placeholderTextColor={colors.textSecondary}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[
            styles.input,
            multiline ? styles.inputMultiline : null,
            style,
          ]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
      </Animated.View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    marginBottom: 14,
  },
  label: {
    ...typography.label,
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radii.md,
    borderWidth: 2,
    paddingHorizontal: 14,
  },
  fieldSingle: {
    alignItems: 'center',
    height: 52,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 12,
    minHeight: 100,
  },
  icon: {
    marginRight: 8,
  },
  iconMultiline: {
    marginTop: 2,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
    fontWeight: '500',
    padding: 0,
  },
  inputMultiline: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  error: {
    ...typography.error,
    marginTop: 6,
  },
});
