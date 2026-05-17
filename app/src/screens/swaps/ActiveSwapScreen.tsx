import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../config/api';
import { supabase } from '../../config/supabase';
import { useAuthStore } from '../../store/authStore';
import { StatusBadge } from '../../components/StatusBadge';
import { CreditBadge } from '../../components/CreditBadge';
import { DeliverableCard } from '../../components/DeliverableCard';
import { GamifiedButton } from '../../components/GamifiedButton';
import { timeAgo } from '../../utils/timeAgo';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { Swap, Message } from '../../types/swap.types';
import type { SwapsStackScreenProps } from '../../navigation/types';

const initials = (name: string | undefined | null): string => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
};

const truncate = (s: string, n: number): string => (s.length > n ? `${s.slice(0, n)}…` : s);

export const ActiveSwapScreen: React.FC<SwapsStackScreenProps<'ActiveSwap'>> = ({
  navigation,
  route,
}) => {
  const { id } = route.params;
  const user = useAuthStore((s) => s.user);

  const [swap, setSwap] = useState<Swap | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [actionPending, setActionPending] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);

  const listRef = useRef<FlatList<Message>>(null);

  const loadSwap = async () => {
    try {
      const { data } = await api.get<Swap>(`/api/swaps/${id}`);
      setSwap(data);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not load swap');
    }
  };

  const loadMessages = async () => {
    const { data, error: msgError } = await supabase
      .from('messages')
      .select('*, sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url)')
      .eq('swap_id', id)
      .order('created_at', { ascending: true });

    if (msgError) {
      console.warn('[ActiveSwap] load messages failed', msgError.message);
      return;
    }
    setMessages((data as Message[]) ?? []);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.all([loadSwap(), loadMessages()]);
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    const channel = supabase
      .channel(`swap-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `swap_id=eq.${id}`,
        },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev, incoming];
          });
          setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const onSendMessage = async () => {
    const content = draft.trim();
    if (!content || !user) return;
    setSending(true);
    try {
      const { data, error: insertError } = await supabase
        .from('messages')
        .insert({ swap_id: id, sender_id: user.id, content })
        .select('*, sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url)')
        .single();
      if (insertError) {
        Alert.alert('Could not send', insertError.message);
        return;
      }
      if (data) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.id) ? prev : [...prev, data as Message]
        );
        setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
      }
      setDraft('');
      Keyboard.dismiss();
    } finally {
      setSending(false);
    }
  };

  const acceptSwap = async () => {
    setActionPending(true);
    try {
      await api.patch(`/api/swaps/${id}/accept`);
      await loadSwap();
    } catch (err: any) {
      Alert.alert('Could not accept', err?.response?.data?.error ?? 'Try again');
    } finally {
      setActionPending(false);
    }
  };

  const confirmCompletion = async () => {
    setActionPending(true);
    try {
      await api.patch(`/api/swaps/${id}/complete`);
      setSuccessOpen(true);
    } catch (err: any) {
      Alert.alert('Could not confirm', err?.response?.data?.error ?? 'Try again');
    } finally {
      setActionPending(false);
    }
  };

  const cancelSwap = () => {
    Alert.alert(
      'Cancel swap?',
      'This will end the swap. If credits were held, they will be released.',
      [
        { text: 'Keep going', style: 'cancel' },
        {
          text: 'Cancel swap',
          style: 'destructive',
          onPress: async () => {
            setActionPending(true);
            try {
              await api.patch(`/api/swaps/${id}/cancel`);
              await loadSwap();
            } catch (err: any) {
              Alert.alert('Could not cancel', err?.response?.data?.error ?? 'Try again');
            } finally {
              setActionPending(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !swap || !user) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.urgent} />
          <Text style={styles.errorText}>{error ?? 'Swap not found'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isSeeker = swap.seeker_id === user.id;
  const isProvider = swap.provider_id === user.id;
  const chatLocked = swap.status === 'completed' || swap.status === 'cancelled';
  const deliverable = swap.deliverables?.[0];

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {truncate(swap.task?.title ?? 'Swap', 20)}
        </Text>
        <StatusBadge status={swap.status} size="sm" />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>{swap.task?.title ?? 'Task'}</Text>
          <View style={styles.creditWrap}>
            <CreditBadge credits={swap.credits_held} size="lg" />
          </View>
          <View style={styles.partiesRow}>
            <PartyChip
              icon="person-outline"
              label="Seeker"
              name={swap.seeker?.full_name ?? '—'}
            />
            <PartyChip
              icon="hammer-outline"
              label="Provider"
              name={swap.provider?.full_name ?? '—'}
            />
          </View>
        </View>

        {swap.status === 'pending' && isSeeker ? (
          <View style={styles.infoBanner}>
            <Ionicons name="time-outline" size={18} color={colors.gold} />
            <Text style={styles.infoBannerText}>Waiting for you to accept</Text>
          </View>
        ) : null}

        {swap.status === 'completed' ? (
          <View style={styles.completionCard}>
            <Ionicons name="trophy-outline" size={28} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.completionTitle}>Swap Completed</Text>
              {swap.completed_at ? (
                <Text style={styles.completionDate}>
                  {new Date(swap.completed_at).toLocaleString()}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}

        {swap.status === 'cancelled' ? (
          <View style={styles.cancelledCard}>
            <Ionicons name="close-circle-outline" size={24} color={colors.urgent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cancelledTitle}>Swap Cancelled</Text>
              {swap.cancelled_reason ? (
                <Text style={styles.cancelledReason}>{swap.cancelled_reason}</Text>
              ) : null}
            </View>
          </View>
        ) : null}

        {deliverable && isSeeker && swap.status === 'accepted' ? (
          <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
            <DeliverableCard deliverable={deliverable} />
          </View>
        ) : null}

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.chatContent}
          renderItem={({ item, index }) => {
            const isOwn = item.sender_id === user.id;
            const prev = messages[index - 1];
            const showSender = !prev || prev.sender_id !== item.sender_id;
            return (
              <View style={[styles.msgRow, isOwn ? styles.msgRowOwn : styles.msgRowOther]}>
                {!isOwn && showSender ? (
                  <View style={styles.msgAvatarWrap}>
                    <View style={styles.msgAvatar}>
                      <Text style={styles.msgAvatarText}>
                        {initials(item.sender?.full_name)}
                      </Text>
                    </View>
                  </View>
                ) : !isOwn ? (
                  <View style={styles.msgAvatarSpacer} />
                ) : null}
                <View>
                  {showSender && !isOwn ? (
                    <Text style={styles.msgSender}>{item.sender?.full_name ?? 'User'}</Text>
                  ) : null}
                  <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
                    <Text style={isOwn ? styles.bubbleTextOwn : styles.bubbleTextOther}>
                      {item.content}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.msgTime,
                      { textAlign: isOwn ? 'right' : 'left' },
                    ]}
                  >
                    {timeAgo(item.created_at)}
                  </Text>
                </View>
              </View>
            );
          }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
        />

        <View style={styles.inputBar}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={chatLocked ? 'Chat is closed' : 'Type a message...'}
            placeholderTextColor={colors.textSecondary}
            style={styles.input}
            editable={!chatLocked}
            multiline
          />
          <Pressable
            onPress={onSendMessage}
            disabled={!draft.trim() || sending || chatLocked}
            style={[
              styles.sendBtn,
              { opacity: !draft.trim() || chatLocked ? 0.4 : 1 },
            ]}
          >
            <Ionicons name="send" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.actionsBar}>
          {isProvider && swap.status === 'accepted' ? (
            <>
              <GamifiedButton
                label="Submit Deliverable"
                onPress={() => navigation.navigate('SubmitDeliverable', { id: swap.id })}
              />
              <View style={{ height: 8 }} />
              <GamifiedButton
                label="Cancel Swap"
                variant="secondary"
                onPress={cancelSwap}
                loading={actionPending}
              />
            </>
          ) : null}

          {isSeeker && swap.status === 'accepted' ? (
            <>
              <GamifiedButton
                label="Confirm Completion"
                onPress={confirmCompletion}
                loading={actionPending}
              />
              <View style={{ height: 8 }} />
              <GamifiedButton
                label="Cancel Swap"
                variant="secondary"
                onPress={cancelSwap}
              />
            </>
          ) : null}

          {isSeeker && swap.status === 'pending' ? (
            <>
              <GamifiedButton
                label="Accept Swap"
                onPress={acceptSwap}
                loading={actionPending}
              />
              <View style={{ height: 8 }} />
              <GamifiedButton label="Decline" variant="secondary" onPress={cancelSwap} />
            </>
          ) : null}

          {isProvider && swap.status === 'pending' ? (
            <GamifiedButton label="Cancel Request" variant="secondary" onPress={cancelSwap} />
          ) : null}

          {swap.status === 'completed' ? (
            <GamifiedButton
              label="Leave a Review"
              onPress={() => {
                const counterpart = isSeeker ? swap.provider : swap.seeker;
                if (!counterpart) return;
                navigation.navigate('Review', {
                  swap_id: swap.id,
                  reviewee_id: counterpart.id,
                  reviewee_name: counterpart.full_name,
                  reviewee_avatar: counterpart.avatar_url,
                  reviewee_rating: counterpart.rating,
                });
              }}
            />
          ) : null}
        </View>
      </KeyboardAvoidingView>

      <Modal visible={successOpen} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Ionicons name="lock-open-outline" size={64} color={colors.accent} />
            <Text style={styles.modalTitle}>Credits released!</Text>
            <Text style={styles.modalSub}>Well done.</Text>
            <View style={{ width: 220, marginTop: spacing.md }}>
              <GamifiedButton
                label="Back to swaps"
                onPress={() => {
                  setSuccessOpen(false);
                  navigation.goBack();
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const PartyChip: React.FC<{
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  name: string;
}> = ({ icon, label, name }) => (
  <View style={styles.partyChip}>
    <Ionicons name={icon} size={14} color={colors.textSecondary} />
    <View>
      <Text style={styles.partyLabel}>{label}</Text>
      <Text style={styles.partyName} numberOfLines={1}>
        {name}
      </Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { color: colors.urgent, fontWeight: '700' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: 8,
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
  headerTitle: { ...typography.h2, flex: 1, marginHorizontal: 4 },
  infoCard: {
    backgroundColor: colors.card,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: radii.lg,
    padding: spacing.md,
    ...shadow.card,
  },
  infoTitle: { ...typography.h2, fontSize: 18 },
  creditWrap: { marginTop: spacing.sm },
  partiesRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: spacing.md,
  },
  partyChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radii.md,
    backgroundColor: colors.background,
  },
  partyLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  partyName: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF8E7',
    padding: 12,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: radii.md,
  },
  infoBannerText: { color: colors.gold, fontWeight: '800' },
  completionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#E0FDF4',
    padding: 14,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: radii.md,
  },
  completionTitle: { fontWeight: '800', color: colors.accent, fontSize: 15 },
  completionDate: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  cancelledCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFE5E5',
    padding: 14,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: radii.md,
  },
  cancelledTitle: { fontWeight: '800', color: colors.urgent, fontSize: 15 },
  cancelledReason: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  chatContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: 8,
    flexGrow: 1,
  },
  msgRow: {
    flexDirection: 'row',
    maxWidth: '85%',
  },
  msgRowOwn: { alignSelf: 'flex-end', justifyContent: 'flex-end' },
  msgRowOther: { alignSelf: 'flex-start' },
  msgAvatarWrap: { marginRight: 8, justifyContent: 'flex-end' },
  msgAvatarSpacer: { width: 32, marginRight: 8 },
  msgAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryExtraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  msgAvatarText: { fontSize: 11, fontWeight: '800', color: colors.primary },
  msgSender: { fontSize: 11, fontWeight: '700', color: colors.textSecondary, marginBottom: 2 },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.lg,
    maxWidth: '100%',
  },
  bubbleOwn: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: '#F0F0F0',
    borderBottomLeftRadius: 4,
  },
  bubbleTextOwn: { color: '#FFFFFF', fontWeight: '500', fontSize: 14 },
  bubbleTextOther: { color: colors.textPrimary, fontWeight: '500', fontSize: 14 },
  msgTime: { fontSize: 10, color: colors.textSecondary, fontWeight: '600', marginTop: 2 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.textPrimary,
    maxHeight: 100,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.button,
  },
  actionsBar: {
    padding: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 6,
    width: '100%',
    ...shadow.card,
  },
  modalTitle: { ...typography.h1, marginTop: spacing.sm },
  modalSub: { ...typography.bodyMuted },
});
