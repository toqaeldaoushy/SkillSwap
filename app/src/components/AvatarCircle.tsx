import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

const PALETTE = [
  colors.primary,
  colors.primaryLight,
  colors.accent,
  colors.gold,
  colors.urgent,
];

const initialsFor = (name: string | undefined | null): string => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
};

const colorFor = (name: string | undefined | null): string => {
  const safe = name ?? '';
  let sum = 0;
  for (let i = 0; i < safe.length; i += 1) sum += safe.charCodeAt(i);
  return PALETTE[sum % PALETTE.length];
};

type Props = {
  avatarUrl?: string | null;
  fullName: string;
  size: number;
  showCamera?: boolean;
  onCameraPress?: () => void;
  style?: ViewStyle;
};

export const AvatarCircle: React.FC<Props> = ({
  avatarUrl,
  fullName,
  size,
  showCamera,
  onCameraPress,
  style,
}) => {
  const bg = colorFor(fullName);
  const fontSize = Math.round(size * 0.38);
  const cameraSize = Math.max(22, Math.round(size * 0.32));

  return (
    <View style={[{ width: size, height: size }, style]}>
      <View
        style={[
          styles.circle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: bg,
          },
        ]}
      >
        {avatarUrl ? (
          <Image
            source={{ uri: avatarUrl }}
            style={{ width: size, height: size, borderRadius: size / 2 }}
          />
        ) : (
          <Text style={[styles.initials, { fontSize }]}>{initialsFor(fullName)}</Text>
        )}
      </View>

      {showCamera ? (
        <Pressable
          onPress={onCameraPress}
          hitSlop={6}
          style={[
            styles.camera,
            {
              width: cameraSize,
              height: cameraSize,
              borderRadius: cameraSize / 2,
            },
          ]}
        >
          <Ionicons name="camera-outline" size={cameraSize * 0.55} color="#FFFFFF" />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  initials: {
    fontWeight: '900',
    color: '#FFFFFF',
  },
  camera: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
