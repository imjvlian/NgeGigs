import { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { authStore } from '@/storage/auth-store';
import { authRepository } from '@/api';
import { isApiError } from '@/api/errors';
import { PrimaryButton, Screen } from '@/components';
import { Spacing } from '@/constants/theme';
import { colors, typography } from '@/theme';

/**
 * Layar kedua auth: memasukkan kode OTP yang diterima via HP.
 * Setelah berhasil, disimpan sesi (user + tokens) dan dialihkan ke tab utama.
 */
export default function OtpVerifyScreen() {
  const params = useLocalSearchParams<{ phone: string }>();
  const phone = Array.isArray(params.phone) ? params.phone[0] : params.phone ?? '';

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCountdown, setResendCountdown] = useState(0);

  const resendEnabled = resendCountdown === 0;

  const handleVerify = async () => {
    if (!code || code.length !== 6) {
      setError('Masukkan kode OTP 6 digit.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await authRepository.verifyOtp({
        phone,
        code,
      });

      await authStore.setSession(result.user, result.tokens);

      router.replace('/');
    } catch (err) {
      setError(isApiError(err) ? err.message : 'Gagal memverifikasi OTP. Coba lagi ya.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendCountdown(120);
    setError(null);
    try {
      await authRepository.requestOtp({ phone });
    } catch (err) {
      setError(isApiError(err) ? err.message : 'Gagal mengirim ulang OTP. Coba lagi ya.');
    }
  };

  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setInterval(() => {
        setResendCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [resendCountdown]);

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kembali"
          onPress={() => router.back()}
          style={styles.backButton}>
          <Text style={styles.backText}>‹ Kembali</Text>
        </Pressable>
        <Text style={styles.title}>Verifikasi OTP</Text>
        <Text style={styles.subtitle}>
          Kode OTP telah dikirim ke {phone}. Masukkan kode 6 digit di bawah ini.
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.codeRow}>
          {Array.from({ length: 6 }).map((_, i) => (
            <View key={i} style={styles.codeBox}>
              <TextInput
                value={code[i] ?? ''}
                onChangeText={(text) => {
                  const next = code.slice(0, i) + text.slice(0, 1) + code.slice(i + 1);
                  setCode(next);
                }}
                maxLength={1}
                keyboardType="numeric"
                autoCorrect={false}
                style={styles.codeInput}
                textAlign="center"
              />
            </View>
          ))}
        </View>
        <Text style={styles.caption}>
          Kode dikirim ke {phone}. Tidak terima kode?{' '}
          {resendEnabled ? (
            <Pressable onPress={handleResend}>
              <Text style={styles.resendText}>Kirim ulang</Text>
            </Pressable>
          ) : (
            <Text style={styles.resendText}>
              Kirim ulang dalam {resendCountdown} detik
            </Text>
          )}
        </Text>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <PrimaryButton
        title="Verifikasi & Masuk"
        loading={loading}
        disabled={code.length !== 6 || loading}
        onPress={() => void handleVerify()}
      />

      <Text style={styles.caption}>
        Kode OTP contoh (mock): 123456. Setelah masuk, data akan tersimpan di HP kamu.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.three,
  },
  header: {
    gap: 6,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingRight: 12,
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
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    gap: 10,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  codeBox: {
    width: 50,
    height: 56,
  },
  codeInput: {
    ...typography.title,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    textAlign: 'center',
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  resendText: {
    ...typography.caption,
    color: colors.textDisabled,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.danger,
    textAlign: 'center',
  },
});
