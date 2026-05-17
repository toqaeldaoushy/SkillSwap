import React, { useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { api } from '../../config/api';
import { GamifiedButton } from '../../components/GamifiedButton';
import { GamifiedInput } from '../../components/GamifiedInput';
import { CategoryChip } from '../../components/CategoryChip';
import { CreditBadge } from '../../components/CreditBadge';
import { CATEGORIES } from '../../constants/categories';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { TaskLevel, CreateTaskPayload } from '../../types/task.types';
import type { HomeStackScreenProps } from '../../navigation/types';

const LEVELS: TaskLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const PostTaskScreen: React.FC<HomeStackScreenProps<'PostTask'>> = ({ navigation }) => {
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<TaskLevel | null>(null);
  const [credits, setCredits] = useState('');
  const [deadline, setDeadline] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [tagsRaw, setTagsRaw] = useState('');
  const [slots, setSlots] = useState(1);
  const [isUrgent, setIsUrgent] = useState(false);

  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [topError, setTopError] = useState<string | null>(null);

  const shake = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0)).current;

  const tags = tagsRaw
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const creditsNum = Number(credits);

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
    const next: Record<string, string | null> = {};
    if (!title.trim()) next.title = 'Add a title';
    if (!categoryId) next.category = 'Pick a category';
    if (!description.trim()) next.description = 'Add a description';
    else if (description.trim().length < 20) next.description = 'At least 20 characters';
    if (!level) next.level = 'Pick a difficulty';
    if (!credits) next.credits = 'Set the credits';
    else if (Number.isNaN(creditsNum) || creditsNum <= 0) next.credits = 'Must be a positive number';
    setErrors(next);
    return Object.values(next).every((v) => !v);
  };

  const playSuccess = () => {
    Animated.sequence([
      Animated.spring(successScale, {
        toValue: 1,
        useNativeDriver: true,
        bounciness: 14,
        speed: 12,
      }),
      Animated.delay(900),
      Animated.timing(successScale, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => navigation.goBack());
  };

  const onSubmit = async () => {
    setTopError(null);
    if (!validate()) {
      triggerShake();
      return;
    }
    setSubmitting(true);
    try {
      const payload: CreateTaskPayload = {
        title: title.trim(),
        description: description.trim(),
        category_id: categoryId!,
        level: level!,
        credits: creditsNum,
        slots_available: slots,
        is_urgent: isUrgent,
      };
      if (deadline) payload.deadline = deadline.toISOString();
      if (tags.length) payload.tags = tags;

      await api.post('/api/tasks', payload);
      setSuccess(true);
      playSuccess();
    } catch (err: any) {
      setTopError(err?.response?.data?.error ?? 'Could not post task');
      triggerShake();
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
        <Text style={styles.headerTitle}>Post a Task</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View style={{ flex: 1, transform: [{ translateX: shake }] }}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.subheading}>Describe what you need help with</Text>

            {topError ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle-outline" size={18} color={colors.urgent} />
                <Text style={styles.errorBannerText}>{topError}</Text>
              </View>
            ) : null}

            <GamifiedInput
              label="Task Title"
              placeholder="e.g. Help me with React Native navigation"
              value={title}
              onChangeText={setTitle}
              error={errors.title}
            />

            <Text style={styles.fieldLabel}>Category</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRow}
            >
              {CATEGORIES.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  category={cat}
                  selected={categoryId === cat.id}
                  onPress={() => setCategoryId(cat.id)}
                />
              ))}
            </ScrollView>
            {errors.category ? <Text style={styles.fieldError}>{errors.category}</Text> : null}

            <GamifiedInput
              label="Description"
              placeholder="What are you trying to accomplish? Min 20 characters."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              error={errors.description}
            />

            <Text style={styles.fieldLabel}>Difficulty Level</Text>
            <View style={styles.levelRow}>
              {LEVELS.map((lvl) => {
                const selected = level === lvl;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => setLevel(lvl)}
                    style={[
                      styles.levelPill,
                      {
                        backgroundColor: selected ? colors.primary : colors.card,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="bar-chart-outline"
                      size={14}
                      color={selected ? '#FFFFFF' : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.levelText,
                        { color: selected ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {lvl}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {errors.level ? <Text style={styles.fieldError}>{errors.level}</Text> : null}

            <View style={styles.creditsRow}>
              <View style={{ flex: 1 }}>
                <GamifiedInput
                  label="Credits Offered"
                  placeholder="50"
                  value={credits}
                  onChangeText={(v) => setCredits(v.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  error={errors.credits}
                />
              </View>
              <View style={styles.creditPreview}>
                <CreditBadge credits={creditsNum || 0} size="md" />
              </View>
            </View>

            <Text style={styles.fieldLabel}>Deadline (Optional)</Text>
            <Pressable onPress={() => setShowPicker(true)} style={styles.deadlineBtn}>
              <Ionicons name="calendar-outline" size={18} color={colors.textPrimary} />
              <Text style={styles.deadlineText}>
                {deadline
                  ? deadline.toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })
                  : 'Pick a date'}
              </Text>
              {deadline ? (
                <Pressable hitSlop={10} onPress={() => setDeadline(null)} style={{ marginLeft: 'auto' }}>
                  <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                </Pressable>
              ) : null}
            </Pressable>
            {showPicker ? (
              <DateTimePicker
                value={deadline ?? new Date()}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                minimumDate={new Date()}
                onChange={(event, selected) => {
                  setShowPicker(Platform.OS === 'ios');
                  if (selected) setDeadline(selected);
                }}
              />
            ) : null}

            <GamifiedInput
              label="Tags (Optional)"
              placeholder="e.g. React, Algebra"
              value={tagsRaw}
              onChangeText={setTagsRaw}
              containerStyle={{ marginTop: spacing.sm }}
            />
            {tags.length > 0 ? (
              <View style={styles.tagsPreview}>
                {tags.map((t) => (
                  <View key={t} style={styles.tagChip}>
                    <Ionicons name="pricetag-outline" size={12} color={colors.primary} />
                    <Text style={styles.tagText}>{t}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            <Text style={styles.fieldLabel}>Slots Available</Text>
            <View style={styles.stepperRow}>
              <Pressable
                onPress={() => setSlots((s) => Math.max(1, s - 1))}
                hitSlop={10}
                disabled={slots <= 1}
              >
                <Ionicons
                  name="remove-circle-outline"
                  size={36}
                  color={slots <= 1 ? colors.border : colors.primary}
                />
              </Pressable>
              <Text style={styles.stepperValue}>{slots}</Text>
              <Pressable
                onPress={() => setSlots((s) => Math.min(5, s + 1))}
                hitSlop={10}
                disabled={slots >= 5}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={36}
                  color={slots >= 5 ? colors.border : colors.primary}
                />
              </Pressable>
            </View>

            <View style={styles.urgentRow}>
              <View style={styles.urgentLabelRow}>
                <Ionicons name="flame-outline" size={18} color={colors.urgent} />
                <Text style={styles.fieldLabelInline}>Mark as Urgent</Text>
              </View>
              <Switch
                value={isUrgent}
                onValueChange={setIsUrgent}
                trackColor={{ false: colors.border, true: colors.urgent }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={{ marginTop: spacing.lg }}>
              <GamifiedButton
                label="Post Task"
                onPress={onSubmit}
                loading={submitting}
              />
            </View>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>

      {success ? (
        <View style={styles.successOverlay} pointerEvents="none">
          <Animated.View
            style={[styles.successBadge, { transform: [{ scale: successScale }] }]}
          >
            <Ionicons name="checkmark-circle" size={96} color={colors.accent} />
            <Text style={styles.successText}>Posted!</Text>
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
  scroll: {
    padding: spacing.lg,
    paddingBottom: 80,
  },
  subheading: {
    ...typography.bodyMuted,
    marginBottom: spacing.md,
  },
  fieldLabel: {
    ...typography.label,
    marginTop: spacing.sm,
    marginBottom: 8,
  },
  fieldLabelInline: { ...typography.label },
  fieldError: { ...typography.error, marginTop: 4 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFE5E5',
    padding: 12,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  errorBannerText: { color: colors.urgent, fontWeight: '700', flex: 1 },
  categoryRow: {
    gap: 8,
    paddingRight: spacing.md,
  },
  levelRow: { flexDirection: 'row', gap: 8 },
  levelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 2,
  },
  levelText: { fontWeight: '800', fontSize: 13 },
  creditsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  creditPreview: { paddingBottom: 16 },
  deadlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    height: 52,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.border,
  },
  deadlineText: { ...typography.body, fontWeight: '600' },
  tagsPreview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryExtraLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  tagText: { color: colors.primary, fontWeight: '700', fontSize: 12 },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    backgroundColor: colors.card,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radii.lg,
    alignSelf: 'flex-start',
    ...shadow.card,
  },
  stepperValue: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.textPrimary,
    minWidth: 30,
    textAlign: 'center',
  },
  urgentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingVertical: 12,
  },
  urgentLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  successOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  successBadge: {
    alignItems: 'center',
    gap: 10,
  },
  successText: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.accent,
  },
});
