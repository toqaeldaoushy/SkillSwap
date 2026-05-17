import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GamifiedButton } from '../../components/GamifiedButton';
import { GamifiedInput } from '../../components/GamifiedInput';
import { api } from '../../config/api';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { AuthScreenProps } from '../../navigation/types';

export const ForgotPasswordScreen: React.FC<AuthScreenProps<'ForgotPassword'>> = ({
  navigation,
}) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setSuccess(null);
    if (!email.trim()) {
      setError('We need your email to send the reset link');
      return;
    }
    setLoading(true);
    try {
      await api.post('/api/auth/forgot-password', { email: email.trim() });
      setSuccess('Email sent! Check your inbox');
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.heading}>Forgot your password?</Text>
          <Text style={styles.heading}>No stress!</Text>
          <Text style={styles.subheading}>
            We'll send you a reset link instantly.
          </Text>

          <View style={styles.card}>
            <GamifiedInput
              label="Email"
              placeholder="you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              error={error}
            />

            {success ? (
              <View style={styles.success}>
                <Text style={styles.successText}>{success}</Text>
              </View>
            ) : null}

            <GamifiedButton
              label="Send Reset Link 📩"
              onPress={onSubmit}
              loading={loading}
            />

            <Pressable
              onPress={() => navigation.navigate('Login')}
              style={styles.linkWrap}
            >
              <Text style={styles.linkPrimary}>← Back to login</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { padding: spacing.lg, paddingTop: spacing.xl },
  heading: { ...typography.hero, lineHeight: 38 },
  subheading: { ...typography.bodyMuted, marginTop: spacing.sm, marginBottom: spacing.lg },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    padding: spacing.lg,
    ...shadow.card,
  },
  success: {
    backgroundColor: colors.primaryExtraLight,
    padding: 14,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  successText: {
    color: colors.accent,
    fontWeight: '800',
    textAlign: 'center',
  },
  linkWrap: { alignItems: 'center', marginTop: spacing.md },
  linkPrimary: { color: colors.primary, fontSize: 15, fontWeight: '800' },
});
