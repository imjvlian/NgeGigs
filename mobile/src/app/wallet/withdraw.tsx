import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { repository } from '@/api';
import { isApiError } from '@/api/errors';
import { PrimaryButton, Screen } from '@/components';
import { Spacing } from '@/constants/theme';
import { colors, typography } from '@/theme';
import { formatIDR } from '@/utils/format';

/** Layar pengajuan penarikan uang dari saldo tersedia. */
export default function WithdrawScreen() {
  const [wallet, setWallet] = useState<{
    availableBalance: number;
    minWithdrawAmount: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const [amount, setAmount] = useState('');
  const [destination, setDestination] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Muat saldo saat layar dibuka. State diperbarui dari callback async saja.
  useEffect(() => {
    const controller = new AbortController();
    repository
      .getWallet()
      .then((summary) => {
        if (!summary) throw new Error('Saldo tidak ditemukan.');
        setWallet({
          availableBalance: summary.availableBalance,
          minWithdrawAmount: summary.minWithdrawAmount,
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const maxWithdrawable = wallet?.availableBalance ?? 0;
  const minAmount = wallet?.minWithdrawAmount ?? 0;
  const amountNumber = parseFloat(amount.replace(/[^0-9,]/g, '').replace(',', '.'));

  const canSubmit =
    !submitting &&
    amountNumber >= minAmount &&
    amountNumber <= maxWithdrawable &&
    amountNumber > 0;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setSubmitError(null);
    setSuccess(false);
    try {
      await repository.requestWithdrawal({
        amount: Math.round(amountNumber),
        destinationLabel: destination.trim() || undefined,
      });
      setSuccess(true);
      setAmount('');
      setDestination('');
    } catch (err) {
      setSubmitError(isApiError(err) ? err.message : 'Gagal mengajukan penarikan. Coba lagi ya.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} size="large" />
      </Screen>
    );
  }

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Kembali"
        onPress={handleBack}
        style={({ pressed }) => [styles.backButton, pressed ? styles.pressed : null]}>
        <Text style={styles.backText}>‹ Kembali</Text>
      </Pressable>

      {success ? (
        <View style={styles.successCard}>
          <Text style={styles.successTitle}>Penarikan diajukan</Text>
          <Text style={styles.successText}>
            Uang akan diproses dan masuk ke {destination || 'saldo'} kamu.
          </Text>
          <PrimaryButton title="Kembali ke Wallet" onPress={handleBack} />
        </View>
      ) : (
        <>
          <Text style={styles.title}>Tarik Uang</Text>
          <Text style={styles.subtitle}>
            Tarik saldo tersedia ke rekening atau dompet digital kamu.
          </Text>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Tersedia</Text>
              <Text style={styles.infoValue}>{formatIDR(maxWithdrawable)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Minimum penarikan</Text>
              <Text style={styles.infoValue}>{formatIDR(minAmount)}</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.formLabel}>JUMLAH (Rp)</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0"
              placeholderTextColor={colors.textDisabled}
              keyboardType="numeric"
              style={styles.input}
              maxLength={12}
            />
            <Text style={styles.caption}>
              Maksimal {formatIDR(maxWithdrawable)}
            </Text>

            <Text style={styles.formLabel}>TUJUAN (boleh kosong)</Text>
            <TextInput
              value={destination}
              onChangeText={setDestination}
              placeholder="Contoh: DANA 0812xxxx"
              placeholderTextColor={colors.textDisabled}
              style={styles.input}
            />

            <PrimaryButton
              title="Ajukan Penarikan"
              loading={submitting}
              disabled={!canSubmit}
              onPress={() => void handleSubmit()}
            />
            {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}

            {!canSubmit && !submitError ? (
              <Text style={styles.hint}>
                Masukkan jumlah antara {formatIDR(minAmount)} dan {formatIDR(maxWithdrawable)}.
              </Text>
            ) : null}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.three,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingRight: 12,
  },
  pressed: {
    opacity: 0.6,
  },
  backText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.primary,
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  successCard: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 20,
    padding: Spacing.four,
    gap: 10,
    alignItems: 'center',
  },
  successTitle: {
    ...typography.heading,
    color: colors.primary,
    textAlign: 'center',
  },
  successText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  infoValue: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    gap: 10,
  },
  formLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    letterSpacing: 1,
    fontWeight: '700',
    marginBottom: 4,
  },
  input: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  hint: {
    ...typography.caption,
    color: colors.textDisabled,
    textAlign: 'center',
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.danger,
    textAlign: 'center',
  },
});
