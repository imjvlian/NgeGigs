import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { repository } from '@/api';
import { isApiError } from '@/api/errors';
import { Badge, PrimaryButton, Screen, type BadgeVariant } from '@/components';
import { AdBanner } from '@/components/ad-banner';
import { Spacing } from '@/constants/theme';
import { colors, typography } from '@/theme';
import type { WalletSummary, Withdrawal, WithdrawalStatus } from '@/types';
import { formatDateID, formatIDR } from '@/utils/format';

const statusVariant: Record<WithdrawalStatus, BadgeVariant> = {
  pending: 'neutral',
  processing: 'warning',
  settled: 'primary',
  failed: 'danger',
};

const statusLabel: Record<WithdrawalStatus, string> = {
  pending: 'Menunggu',
  processing: 'Diproses',
  settled: 'Berhasil',
  failed: 'Gagal',
};

/** Tab 4: Wallet — ringkasan saldo & riwayat penarikan (form tarik dana: Step 7). */
export default function WalletScreen() {
  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [summary, history] = await Promise.all([
        repository.getWallet(signal),
        repository.listWithdrawals(signal),
      ]);
      if (signal?.aborted) return;
      setWallet(summary);
      setWithdrawals(history);
    } catch (err) {
      if (signal?.aborted) return;
      setError(isApiError(err) ? err.message : 'Belum bisa dimuat. Coba lagi ya.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      void load(controller.signal);
      return () => controller.abort();
    }, [load]),
  );

  return (
    <Screen scrollable>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Text style={styles.eyebrow}>NGEGIG</Text>
        </View>
        <Text style={styles.title}>Wallet</Text>
        <Text style={styles.subtitle}>Uang kamu dan uang yang sedang menunggu.</Text>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.stateText}>Sedang dimuat…</Text>
        </View>
      ) : error || !wallet ? (
        <View style={styles.centerState}>
          <Text style={styles.stateTitle}>Gagal memuat</Text>
          <Text style={styles.stateText}>{error ?? 'Data wallet kosong.'}</Text>
          <PrimaryButton title="Coba Lagi" onPress={() => void load()} />
        </View>
      ) : (
        <>
          <View style={styles.heroCard}>
            <Text style={styles.cardLabel}>SALDO TERSEDIA</Text>
            <Text style={styles.heroAmount}>{formatIDR(wallet.availableBalance)}</Text>
            <Text style={styles.cardCaption}>
              Bisa ditarik mulai {formatIDR(wallet.minWithdrawAmount)}
            </Text>
            <PrimaryButton
              title="Tarik Uang"
              onPress={() => router.push('/wallet/withdraw')}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.card, styles.flexCard]}>
              <Text style={styles.cardLabel}>SEDANG MENUNGGU</Text>
              <Text style={styles.cardAmount}>{formatIDR(wallet.pendingHoldBalance)}</Text>
              <Text style={styles.cardCaption}>Masuk saldo setelah masa tunggu selesai</Text>
            </View>
            <View style={[styles.card, styles.flexCard]}>
              <Text style={styles.cardLabel}>TERKUNCI</Text>
              <Text style={styles.cardAmount}>{formatIDR(wallet.escrowLockedBalance)}</Text>
              <Text style={styles.cardCaption}>Uang untuk tugas yang sedang berjalan</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Riwayat Tarik Uang</Text>
          {withdrawals.length === 0 ? (
            <Text style={styles.stateText}>Belum pernah tarik uang.</Text>
          ) : (
            withdrawals.map((item) => (
              <View key={item.id} style={styles.historyRow}>
                <View style={styles.historyMain}>
                  <Text style={styles.historyAmount}>{formatIDR(item.amount)}</Text>
                  <Text style={styles.cardCaption}>
                    {formatDateID(item.createdAt)}
                    {item.destinationLabel ? ` • ${item.destinationLabel}` : ''}
                  </Text>
                </View>
                <Badge label={statusLabel[item.status]} variant={statusVariant[item.status]} />
              </View>
            ))
          )}
        </>
      )}
      <AdBanner />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 6,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    ...typography.caption,
    color: colors.primary,
    letterSpacing: 2,
    fontWeight: '800',
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  centerState: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: Spacing.six,
  },
  stateTitle: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  stateText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 20,
    padding: Spacing.four,
    gap: 6,
  },
  heroAmount: {
    ...typography.display,
    color: colors.primary,
  },
  cardLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    letterSpacing: 1,
  },
  cardCaption: {
    ...typography.caption,
    color: colors.textDisabled,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    gap: 6,
  },
  flexCard: {
    flex: 1,
  },
  cardAmount: {
    ...typography.title,
    color: colors.textPrimary,
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.textPrimary,
    marginTop: Spacing.two,
  },
  historyRow: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: Spacing.three,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.three,
  },
  historyMain: {
    gap: 2,
    flexShrink: 1,
  },
  historyAmount: {
    ...typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});
