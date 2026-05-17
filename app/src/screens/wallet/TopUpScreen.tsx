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
import * as WebBrowser from 'expo-web-browser';
import { api } from '../../config/api';
import { CreditPackCard } from '../../components/CreditPackCard';
import { GamifiedButton } from '../../components/GamifiedButton';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import { formatCredits } from '../../utils/formatCredits';
import type { CreditPack, PaymentMethod } from '../../types/wallet.types';
import type { WalletStackScreenProps } from '../../navigation/types';

const PAYMENT_METHODS: { id: PaymentMethod; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { id: 'paymob', label: 'Paymob', icon: 'card-outline' },
  { id: 'fawry', label: 'Fawry', icon: 'cash-outline' },
];

export const TopUpScreen: React.FC<WalletStackScreenProps<'TopUp'>> = ({ navigation }) => {
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [selectedPack, setSelectedPack] = useState<CreditPack | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get<{ packs: CreditPack[] }>('/api/credits/packs');
        if (active) setPacks(data.packs ?? []);
      } catch (err: any) {
        if (active) setError(err?.response?.data?.error ?? 'Could not load packs');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const onSubmit = async () => {
    if (!selectedPack || !paymentMethod) return;
    setSubmitting(true);
    setError(null);
    try {
      const { data } = await api.post<{ payment_url: string }>('/api/payments/initiate', {
        pack_id: selectedPack.id,
        payment_method: paymentMethod,
      });
      if (data?.payment_url) {
        await WebBrowser.openBrowserAsync(data.payment_url);
        navigation.goBack();
      } else {
        setError('Payment URL missing from response');
      }
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not start payment');
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = Boolean(selectedPack && paymentMethod && !submitting);

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Top Up Credits</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.subheading}>Choose a credit pack to purchase</Text>

        {loading ? (
          <View style={styles.gridRow}>
            <SkeletonPack />
            <SkeletonPack />
          </View>
        ) : (
          <View style={styles.grid}>
            {pairs(packs).map((row, i) => (
              <View key={i} style={styles.gridRow}>
                {row.map((pack) => (
                  <CreditPackCard
                    key={pack.id}
                    pack={pack}
                    selected={selectedPack?.id === pack.id}
                    onPress={() => setSelectedPack(pack)}
                  />
                ))}
                {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
              </View>
            ))}
          </View>
        )}

        {selectedPack ? (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Selected Pack</Text>
            <View style={styles.summaryHead}>
              <Text style={styles.summaryName}>{selectedPack.name}</Text>
              {selectedPack.popular ? (
                <View style={styles.bestValuePill}>
                  <Ionicons name="star" size={12} color={colors.gold} />
                  <Text style={styles.bestValueText}>Best value</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.summaryRow}>
              <Ionicons name="star" size={20} color={colors.gold} />
              <Text style={styles.summaryCredits}>{formatCredits(selectedPack.credits)}</Text>
              <Text style={styles.summaryCreditsLabel}>credits</Text>
            </View>
            <View style={styles.summaryPriceRow}>
              <Ionicons name="cash-outline" size={16} color={colors.textPrimary} />
              <Text style={styles.summaryPrice}>EGP {selectedPack.price_egp}</Text>
            </View>
          </View>
        ) : null}

        <Text style={styles.sectionLabel}>Payment Method</Text>
        <View style={styles.paymentRow}>
          {PAYMENT_METHODS.map((m) => {
            const active = paymentMethod === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => setPaymentMethod(m.id)}
                style={[
                  styles.paymentPill,
                  { backgroundColor: active ? colors.primary : '#F0F0F0' },
                ]}
              >
                <Ionicons
                  name={m.icon}
                  size={18}
                  color={active ? '#FFFFFF' : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.paymentText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="information-circle-outline" size={16} color={colors.textSecondary} />
          <Text style={styles.infoText}>
            You will be redirected to complete payment securely
          </Text>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.urgent} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.actionsCol}>
          <SubmitButton
            disabled={!canSubmit}
            loading={submitting}
            onPress={onSubmit}
          />
          <View style={{ height: 8 }} />
          <GamifiedButton label="Cancel" variant="secondary" onPress={() => navigation.goBack()} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const SubmitButton: React.FC<{ disabled: boolean; loading: boolean; onPress: () => void }> = ({
  disabled,
  loading,
  onPress,
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={[
      styles.submitBtn,
      { backgroundColor: disabled ? colors.border : colors.primary },
    ]}
  >
    <Text style={styles.submitText}>{loading ? 'Starting…' : 'Proceed to Payment'}</Text>
    <Ionicons name="arrow-forward-circle-outline" size={20} color="#FFFFFF" />
  </Pressable>
);

const SkeletonPack: React.FC = () => {
  const opacity = React.useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.3, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={[styles.skeletonPack, { opacity }]} />;
};

const pairs = <T,>(arr: T[]): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += 2) out.push(arr.slice(i, i + 2));
  return out;
};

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
  scroll: { padding: spacing.lg, paddingBottom: 100 },
  subheading: { ...typography.bodyMuted, marginBottom: spacing.md },
  grid: { gap: 12 },
  gridRow: { flexDirection: 'row', gap: 12 },
  summaryCard: {
    marginTop: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderColor: colors.primary,
    borderWidth: 2,
    ...shadow.card,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  summaryName: { ...typography.h2, fontSize: 18 },
  bestValuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF8E7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  bestValueText: { color: colors.gold, fontWeight: '800', fontSize: 11 },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 8,
  },
  summaryCredits: { fontSize: 28, fontWeight: '900', color: colors.gold },
  summaryCreditsLabel: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
  summaryPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  summaryPrice: { fontSize: 15, fontWeight: '800', color: colors.textPrimary },
  sectionLabel: { ...typography.label, marginTop: spacing.lg, marginBottom: 8 },
  paymentRow: { flexDirection: 'row', gap: 8 },
  paymentPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radii.pill,
  },
  paymentText: { fontWeight: '800', fontSize: 14 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
  },
  infoText: { ...typography.helper, flex: 1 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFE5E5',
    padding: 12,
    marginTop: spacing.md,
    borderRadius: radii.md,
  },
  errorText: { color: colors.urgent, fontWeight: '700', flex: 1 },
  actionsCol: { marginTop: spacing.lg },
  submitBtn: {
    height: 56,
    borderRadius: radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadow.button,
  },
  submitText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  skeletonPack: {
    flex: 1,
    minHeight: 160,
    backgroundColor: colors.border,
    borderRadius: radii.lg,
  },
});
