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
import { LinearGradient } from 'expo-linear-gradient';
import { GamifiedButton } from '../../components/GamifiedButton';
import { GamifiedInput } from '../../components/GamifiedInput';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../config/api';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { AuthScreenProps } from '../../navigation/types';
import type { LoginResponse } from '../../types/auth.types';

export const LoginScreen: React.FC<AuthScreenProps<'Login'>> = ({ navigation }) => {
  const setAuth = useAuthStore((s) => s.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [topError, setTopError] = useState<string | null>(null);

  const shake = useRef(new Animated.Value(0)).current;

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shake, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const validate = (): boolean => {
    let ok = true;
    setEmailError(null);
    setPasswordError(null);
    if (!email.trim()) {
      setEmailError('Email is required');
      ok = false;
    }
    if (!password) {
      setPasswordError('Password is required');
      ok = false;
    }
    return ok;
  };

  const onSubmit = async () => {
    setTopError(null);
    if (!validate()) {
      triggerShake();
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post<LoginResponse>('/api/auth/login', {
        email: email.trim(),
        password,
      });
      await setAuth(data.user, null, data.access_token, data.refresh_token);
    } catch (err: any) {
      const message =
        err?.response?.data?.error ?? 'Login failed. Check your credentials and try again.';
      setTopError(message);
      triggerShake();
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
          <Text style={styles.wordmark}>SkillSwap</Text>
          <Text style={styles.tagline}>Exchange Skills. Skip the Cash. </Text>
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
          <Animated.View style={[styles.card, { transform: [{ translateX: shake }] }]}>
            <Text style={styles.heading}>Welcome back, legend!</Text>
            <Text style={styles.subheading}>Time to swap some skills</Text>

            {topError ? <Text style={styles.topError}>{topError}</Text> : null}

            <GamifiedInput
              label="Email"
              placeholder="you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              error={emailError}
            />

            <GamifiedInput
              label="Password"
              placeholder="••••••••"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              error={passwordError}
            />

            <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.toggle}>
              <Text style={styles.toggleText}>
                {showPassword ? 'Hide password' : ' Show password'}
              </Text>
            </Pressable>

            <GamifiedButton label="Log In " onPress={onSubmit} loading={loading} />

            <Pressable
              onPress={() => navigation.navigate('ForgotPassword')}
              style={styles.linkWrap}
            >
              <Text style={styles.linkMuted}>Forgot password?</Text>
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={() => navigation.navigate('Register')}
              style={styles.linkWrap}
            >
              <Text style={styles.linkPrimary}>New here? Join the swap!</Text>
            </Pressable>
          </Animated.View>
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
  wordmark: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    marginTop: spacing.sm,
  },
  tagline: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E8F5F0',
    marginTop: 6,
  },
  scroll: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginTop: -spacing.lg,
    ...shadow.card,
  },
  heading: { ...typography.hero, marginBottom: 4 },
  subheading: { ...typography.bodyMuted, marginBottom: spacing.lg },
  topError: {
    ...typography.error,
    backgroundColor: '#FFE5E5',
    padding: 12,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  toggle: { alignSelf: 'flex-end', marginBottom: spacing.md },
  toggleText: { ...typography.helper, color: colors.primary, fontWeight: '700' },
  linkWrap: { alignItems: 'center', marginTop: spacing.md },
  linkMuted: { ...typography.helper, fontWeight: '700' },
  linkPrimary: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
});
