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
import { LinearGradient } from 'expo-linear-gradient';
import { GamifiedButton } from '../../components/GamifiedButton';
import { GamifiedInput } from '../../components/GamifiedInput';
import { api } from '../../config/api';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { AuthScreenProps } from '../../navigation/types';

export const RegisterScreen: React.FC<AuthScreenProps<'Register'>> = ({ navigation }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('');

  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [topError, setTopError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const validate = (): boolean => {
    const next: Record<string, string | null> = {};
    if (!fullName.trim()) next.fullName = 'Tell us your name Please';
    if (!email.trim()) next.email = 'Email is required';
    if (!password) next.password = 'Pick a strong password';
    else if (password.length < 6) next.password = 'At least 6 characters';
    if (password !== confirmPassword) next.confirmPassword = 'Passwords must match';
    setErrors(next);
    return Object.values(next).every((v) => !v);
  };

  const onSubmit = async () => {
    setTopError(null);
    setSuccess(null);
    if (!validate()) return;

    setLoading(true);
    try {
      await api.post('/api/auth/register', {
        email: email.trim(),
        password,
        full_name: fullName.trim(),
        ...(university.trim() ? { university: university.trim() } : {}),
        ...(major.trim() ? { major: major.trim() } : {}),
      });
      setSuccess('Check your email to verify!');
      setTimeout(() => navigation.navigate('Login'), 1500);
    } catch (err: any) {
      const message = err?.response?.data?.error ?? 'Something went wrong. Try again.';
      setTopError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[colors.primary, colors.primaryLight]}
        style={styles.hero}
      >
        <SafeAreaView edges={['top']}>
          <Text style={styles.heroTitle}>Join the swap!</Text>
          <Text style={styles.heroTitle}>swapping skills!</Text>
        </SafeAreaView>
      </LinearGradient>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Text style={styles.heading}>Create your account</Text>
            <Text style={styles.subheading}>Earn credits. Trade skills. Level up.</Text>

            {topError ? <Text style={styles.topError}>{topError}</Text> : null}
            {success ? <Text style={styles.success}>{success}</Text> : null}

            <GamifiedInput
              label="Full name"
              placeholder="add your name"
              value={fullName}
              onChangeText={setFullName}
              error={errors.fullName}
            />
            <GamifiedInput
              label="Email"
              placeholder="you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              error={errors.email}
            />
            <GamifiedInput
              label="Password"
              placeholder="At least 6 characters"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              error={errors.password}
            />
            <GamifiedInput
              label="Confirm password"
              placeholder="••••••••"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              error={errors.confirmPassword}
            />
            <GamifiedInput
              label="University (optional)"
              placeholder="Cairo University"
              value={university}
              onChangeText={setUniversity}
            />
            <GamifiedInput
              label="Major (optional)"
              placeholder="Computer Science"
              value={major}
              onChangeText={setMajor}
            />

            <GamifiedButton
              label="Create Account"
              onPress={onSubmit}
              loading={loading}
            />

            <Pressable onPress={() => navigation.navigate('Login')} style={styles.linkWrap}>
              <Text style={styles.linkPrimary}>Already have an account? Log in</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 32,
  },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginTop: -spacing.lg,
    ...shadow.card,
  },
  heading: { ...typography.h1, marginBottom: 4 },
  subheading: { ...typography.bodyMuted, marginBottom: spacing.lg },
  topError: {
    ...typography.error,
    backgroundColor: '#FFE5E5',
    padding: 12,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  success: {
    color: colors.accent,
    fontWeight: '800',
    backgroundColor: colors.primaryExtraLight,
    padding: 12,
    borderRadius: radii.md,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  linkWrap: { alignItems: 'center', marginTop: spacing.md },
  linkPrimary: { color: colors.primary, fontSize: 15, fontWeight: '800' },
});
