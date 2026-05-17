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
import { ProgressBar } from '../../components/ProgressBar';
import { api } from '../../config/api';
import { useAuthStore } from '../../store/authStore';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { AuthScreenProps } from '../../navigation/types';

const FALLBACK_CATEGORIES = [
  'Development',
  'Design',
  'Languages',
  'Business',
  'Math & Science',
  'Writing',
  'Music',
  'Other',
];

const TOTAL_STEPS = 3;

export const OnboardingScreen: React.FC<AuthScreenProps<'Onboarding'>> = () => {
  const setProfile = useAuthStore((s) => s.setProfile);

  const [step, setStep] = useState(1);
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('');
  const [skillsOffered, setSkillsOffered] = useState<string[]>([]);
  const [skillsNeeded, setSkillsNeeded] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleChip = (
    value: string,
    list: string[],
    setList: (next: string[]) => void
  ) => {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  const submit = async () => {
    setError(null);
    setLoading(true);
    try {
      const { data } = await api.patch('/api/auth/onboarding', {
        university: university.trim() || undefined,
        major: major.trim() || undefined,
        bio: bio.trim() || undefined,
        skills_offered: skillsOffered,
        skills_needed: skillsNeeded,
      });
      setProfile(data);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not save onboarding');
    } finally {
      setLoading(false);
    }
  };

  const next = () => {
    if (step < TOTAL_STEPS) setStep(step + 1);
    else submit();
  };

  const skip = () => {
    if (step < TOTAL_STEPS) setStep(step + 1);
    else submit();
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.progressWrap}>
          <ProgressBar current={step} total={TOTAL_STEPS} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {step === 1 && (
            <View style={styles.card}>
              <Text style={styles.title}>What's your vibe? 🎯</Text>
              <Text style={styles.subtitle}>
                Help others find you by sharing where you study.
              </Text>
              <GamifiedInput
                label="University"
                placeholder="e.g. Cairo University"
                value={university}
                onChangeText={setUniversity}
              />
              <GamifiedInput
                label="Major"
                placeholder="e.g. Computer Science"
                value={major}
                onChangeText={setMajor}
              />
            </View>
          )}

          {step === 2 && (
            <View style={styles.card}>
              <Text style={styles.title}>What can you teach? 💡</Text>
              <Text style={styles.subtitle}>Tap all the skills you can offer.</Text>
              <ChipGroup
                options={FALLBACK_CATEGORIES}
                selected={skillsOffered}
                onToggle={(v) => toggleChip(v, skillsOffered, setSkillsOffered)}
              />
            </View>
          )}

          {step === 3 && (
            <View style={styles.card}>
              <Text style={styles.title}>What do you want to learn? </Text>
              <Text style={styles.subtitle}>Pick the skills you're hungry for.</Text>
              <ChipGroup
                options={FALLBACK_CATEGORIES}
                selected={skillsNeeded}
                onToggle={(v) => toggleChip(v, skillsNeeded, setSkillsNeeded)}
              />
              <View style={{ marginTop: spacing.md }}>
                <GamifiedInput
                  label="Short bio"
                  placeholder="Tell others what makes you a great swap partner..."
                  value={bio}
                  onChangeText={setBio}
                  multiline
                  numberOfLines={4}
                />
              </View>
            </View>
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.cta}>
            <GamifiedButton
              label={step === TOTAL_STEPS ? 'Finish & Go! ' : 'Next →'}
              onPress={next}
              loading={loading}
            />
            <Pressable onPress={skip} style={styles.skipWrap}>
              <Text style={styles.skip}>Skip for now</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const ChipGroup: React.FC<{
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
}> = ({ options, selected, onToggle }) => (
  <View style={styles.chipWrap}>
    {options.map((opt) => {
      const isSelected = selected.includes(opt);
      return (
        <Pressable
          key={opt}
          onPress={() => onToggle(opt)}
          style={[
            styles.chip,
            {
              backgroundColor: isSelected ? colors.primary : colors.background,
              borderColor: isSelected ? colors.primary : colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.chipText,
              { color: isSelected ? '#FFFFFF' : colors.textPrimary },
            ]}
          >
            {opt}
          </Text>
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  progressWrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  scroll: { padding: spacing.lg },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    padding: spacing.lg,
    ...shadow.card,
  },
  title: { ...typography.h1, marginBottom: 4 },
  subtitle: { ...typography.bodyMuted, marginBottom: spacing.md },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 2,
  },
  chipText: { fontSize: 14, fontWeight: '700' },
  cta: { marginTop: spacing.lg },
  skipWrap: { alignItems: 'center', marginTop: spacing.md },
  skip: { ...typography.helper, fontWeight: '700' },
  error: {
    ...typography.error,
    backgroundColor: '#FFE5E5',
    padding: 12,
    borderRadius: radii.md,
    marginTop: spacing.md,
    textAlign: 'center',
  },
});
