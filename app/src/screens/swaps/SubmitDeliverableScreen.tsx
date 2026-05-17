import React, { useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../config/api';
import { GamifiedButton } from '../../components/GamifiedButton';
import { GamifiedInput } from '../../components/GamifiedInput';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { SwapsStackScreenProps } from '../../navigation/types';

export const SubmitDeliverableScreen: React.FC<SwapsStackScreenProps<'SubmitDeliverable'>> = ({
  navigation,
  route,
}) => {
  const { id } = route.params;
  const [fileUrl, setFileUrl] = useState('');
  const [link, setLink] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const successScale = useRef(new Animated.Value(0)).current;

  const onSubmit = async () => {
    setError(null);
    if (!fileUrl.trim() && !link.trim()) {
      setError('Provide a file URL or a direct link');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/api/swaps/${id}/deliverable`, {
        file_url: fileUrl.trim() || undefined,
        link: link.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setSuccess(true);
      Animated.sequence([
        Animated.spring(successScale, {
          toValue: 1,
          useNativeDriver: true,
          bounciness: 14,
          speed: 12,
        }),
        Animated.delay(1100),
        Animated.timing(successScale, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => navigation.goBack());
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not submit');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Submit Deliverable</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.subheading}>Share your work with the seeker</Text>

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.urgent} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <GamifiedInput
            label="File URL"
            placeholder="Paste a Google Drive, Dropbox link..."
            value={fileUrl}
            onChangeText={setFileUrl}
            autoCapitalize="none"
            keyboardType="url"
            icon={<Ionicons name="document-outline" size={18} color={colors.textSecondary} />}
          />

          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.divider} />
          </View>

          <GamifiedInput
            label="Direct Link"
            placeholder="Paste any relevant URL..."
            value={link}
            onChangeText={setLink}
            autoCapitalize="none"
            keyboardType="url"
            icon={<Ionicons name="link-outline" size={18} color={colors.textSecondary} />}
          />

          <GamifiedInput
            label="Notes"
            placeholder="Describe what you're submitting..."
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={4}
            icon={<Ionicons name="create-outline" size={18} color={colors.textSecondary} />}
          />

          <View style={{ marginTop: spacing.lg }}>
            <GamifiedButton label="Submit Work" onPress={onSubmit} loading={submitting} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {success ? (
        <View style={styles.successOverlay} pointerEvents="none">
          <Animated.View style={[styles.successBadge, { transform: [{ scale: successScale }] }]}>
            <Ionicons name="checkmark-circle" size={96} color={colors.accent} />
            <Text style={styles.successTitle}>Deliverable submitted!</Text>
            <Text style={styles.successSub}>Waiting for seeker confirmation.</Text>
          </Animated.View>
        </View>
      ) : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    ...shadow.card,
  },
  headerTitle: { ...typography.h2 },
  scroll: { padding: spacing.lg, paddingBottom: 80 },
  subheading: { ...typography.bodyMuted, marginBottom: spacing.md },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFE5E5',
    padding: 12,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  errorText: { color: colors.urgent, fontWeight: '700', flex: 1 },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: spacing.sm,
  },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { color: colors.textSecondary, fontWeight: '800', fontSize: 12 },
  successOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  successBadge: { alignItems: 'center', gap: 8 },
  successTitle: { ...typography.h1, color: colors.accent, marginTop: spacing.sm },
  successSub: { ...typography.bodyMuted, textAlign: 'center' },
});
