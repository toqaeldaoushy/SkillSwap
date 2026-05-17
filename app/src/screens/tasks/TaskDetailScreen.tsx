import React, { useEffect, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../config/api';
import { useAuthStore } from '../../store/authStore';
import { CategoryChip } from '../../components/CategoryChip';
import { CreditBadge } from '../../components/CreditBadge';
import { GamifiedButton } from '../../components/GamifiedButton';
import { SkeletonCard } from '../../components/SkeletonCard';
import { findCategory } from '../../constants/categories';
import { timeAgo } from '../../utils/timeAgo';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { Task, TaskLevel } from '../../types/task.types';
import type { HomeStackScreenProps } from '../../navigation/types';

const LEVEL_COLORS: Record<TaskLevel, string> = {
  Beginner: colors.accent,
  Intermediate: colors.gold,
  Advanced: colors.urgent,
};

const initials = (name: string | undefined): string => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
};

const formatDate = (iso: string): string => {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
};

export const TaskDetailScreen: React.FC<HomeStackScreenProps<'TaskDetail'>> = ({
  navigation,
  route,
}) => {
  const { id } = route.params;
  const user = useAuthStore((s) => s.user);

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const toastOpacity = React.useRef(new Animated.Value(0)).current;

  const isOwner = task?.seeker_id === user?.id;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get<Task>(`/api/tasks/${id}`);
        if (active) setTask(data);
      } catch (err: any) {
        if (active) setError(err?.response?.data?.error ?? 'Could not load task');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const showToast = (message: string) => {
    setToast(message);
    Animated.sequence([
      Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(2000),
      Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setToast(null));
  };

  const onApply = async () => {
    if (!task) return;
    setApplying(true);
    try {
      await api.post('/api/swaps/apply', { task_id: task.id });
      setApplied(true);
      showToast('Application sent!');
    } catch (err: any) {
      showToast(err?.response?.data?.error ?? 'Could not apply');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.root}>
        <Header onBack={() => navigation.goBack()} />
        <View style={styles.content}>
          <SkeletonCard />
          <SkeletonCard />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !task) {
    return (
      <SafeAreaView style={styles.root}>
        <Header onBack={() => navigation.goBack()} />
        <View style={styles.errorWrap}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.urgent} />
          <Text style={styles.errorText}>{error ?? 'Task not found'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const category = task.category ?? findCategory(task.category_id);
  const levelColor = LEVEL_COLORS[task.level] ?? colors.textSecondary;

  return (
    <SafeAreaView style={styles.root}>
      <Header onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          {category ? (
            <CategoryChip category={category} selected onPress={() => {}} />
          ) : null}
          {task.is_urgent ? (
            <View style={styles.urgentPill}>
              <Ionicons name="flame-outline" size={14} color={colors.urgent} />
              <Text style={styles.urgentText}>Urgent</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.title}>{task.title}</Text>

        <View style={styles.seekerCard}>
          <View style={styles.seekerLeft}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(task.seeker?.full_name)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.seekerNameRow}>
                <Text style={styles.seekerName}>{task.seeker?.full_name ?? 'Unknown'}</Text>
                {task.seeker?.is_verified ? (
                  <Ionicons name="checkmark-circle" size={16} color={colors.accent} />
                ) : null}
              </View>
              <View style={styles.starsRow}>
                <Ionicons name="star" size={14} color={colors.gold} />
                <Text style={styles.rating}>{(task.seeker?.rating ?? 0).toFixed(1)}</Text>
                <Text style={styles.muted}>· {timeAgo(task.created_at)}</Text>
              </View>
            </View>
          </View>
          <View style={styles.viewsRow}>
            <Ionicons name="eye-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.muted}>{task.views ?? 0}</Text>
          </View>
        </View>

        <View style={styles.creditRow}>
          <CreditBadge credits={task.credits} size="lg" />
        </View>

        <View style={styles.metaRow}>
          <View style={[styles.levelPill, { backgroundColor: levelColor }]}>
            <Ionicons name="bar-chart-outline" size={14} color="#FFFFFF" />
            <Text style={styles.levelText}>{task.level}</Text>
          </View>
          {task.deadline ? (
            <View style={styles.deadlinePill}>
              <Ionicons name="calendar-outline" size={14} color={colors.textPrimary} />
              <Text style={styles.deadlineText}>Due {formatDate(task.deadline)}</Text>
            </View>
          ) : null}
        </View>

        <Section title="Description">
          <Text style={styles.description} numberOfLines={showFullDesc ? undefined : 5}>
            {task.description}
          </Text>
          {task.description.length > 200 ? (
            <Pressable onPress={() => setShowFullDesc((v) => !v)}>
              <Text style={styles.linkPrimary}>
                {showFullDesc ? 'Show less' : 'Show more'}
              </Text>
            </Pressable>
          ) : null}
        </Section>

        {task.tags && task.tags.length > 0 ? (
          <Section title="Tags">
            <View style={styles.tagsRow}>
              {task.tags.map((tag) => (
                <View key={tag} style={styles.tagChip}>
                  <Ionicons name="pricetag-outline" size={12} color={colors.primary} />
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        <View style={styles.slotsRow}>
          <Ionicons name="people-outline" size={18} color={colors.textSecondary} />
          <Text style={styles.slotsText}>
            {task.slots_filled} of {task.slots_available} providers accepted
          </Text>
        </View>
      </ScrollView>

      <View style={styles.applyBar}>
        {isOwner ? (
          <GamifiedButton label="Your Task" onPress={() => {}} disabled />
        ) : applied ? (
          <View style={styles.appliedBtn}>
            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
            <Text style={styles.appliedText}>Applied</Text>
          </View>
        ) : (
          <GamifiedButton
            label="Apply to Help"
            onPress={onApply}
            loading={applying}
          />
        )}
      </View>

      {toast ? (
        <Animated.View style={[styles.toast, { opacity: toastOpacity }]}>
          <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
          <Text style={styles.toastText}>{toast}</Text>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
};

const Header: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <View style={styles.header}>
    <Pressable onPress={onBack} hitSlop={10} style={styles.iconBtn}>
      <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
    </Pressable>
    <Text style={styles.headerTitle}>Task Details</Text>
    <View style={{ width: 40 }} />
  </View>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {children}
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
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
  content: {
    padding: spacing.lg,
    paddingBottom: 120,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.sm,
  },
  urgentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFE5E5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  urgentText: {
    color: colors.urgent,
    fontWeight: '800',
    fontSize: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  seekerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    padding: spacing.md,
    borderRadius: radii.lg,
    ...shadow.card,
    marginBottom: spacing.md,
  },
  seekerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryExtraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '800', color: colors.primary },
  seekerNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  seekerName: { fontSize: 15, fontWeight: '800', color: colors.textPrimary },
  starsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  rating: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  muted: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  viewsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  creditRow: { marginBottom: spacing.md },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.md },
  levelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  levelText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  deadlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryExtraLight,
  },
  deadlineText: { color: colors.textPrimary, fontWeight: '700', fontSize: 13 },
  section: { marginBottom: spacing.md },
  sectionTitle: { ...typography.label, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  description: { ...typography.body, lineHeight: 22 },
  linkPrimary: { color: colors.primary, fontWeight: '800', marginTop: 6 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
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
  slotsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.sm },
  slotsText: { ...typography.body, fontWeight: '600' },
  applyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  appliedBtn: {
    flexDirection: 'row',
    height: 56,
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadow.button,
  },
  appliedText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { color: colors.urgent, fontWeight: '700', fontSize: 15 },
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: 88,
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...shadow.button,
  },
  toastText: { color: '#FFFFFF', fontWeight: '800' },
});
