import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { authRepository } from '@/api';
import { isApiError } from '@/api/errors';
import { PrimaryButton, Screen } from '@/components';
import { Spacing } from '@/constants/theme';
import { colors, typography } from '@/theme';

/**
 * Layar pertama auth: meminta OTP ke nomor HP.
 * Pengguna memasukkan nomor HP, lalu dikirim kode OTP (mock: kode selalu 123456).
 */
export default function OtpRequestScreen() {
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'pencari' | 'pemberi_kerja'>('pencari');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async () => {
    const digits = phone.replace(/\D/g, '');
    if (!digits.startsWith('08') && !digits.startsWith('628')) {
      setError('Nomor HP Indonesia harus diawali 08 atau +628.');
      return;
    }
    if (digits.length < 10) {
      setError('Nomor HP terlalu pendek.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await authRepository.requestOtp({
        phone,
        role,
      });
      setError(null);
      router.push({
        pathname: '/auth/otp-verify',
        params: { phone: result.phone },
      });
    } catch (err) {
      setError(isApiError(err) ? err.message : 'Gagal mengirim OTP. Coba lagi ya.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Masuk ke NgeGig</Text>
        <Text style={styles.subtitle}>
          Kami akan kirim kode OTP ke nomor HP kamu untuk memverifikasi identitas.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.fieldLabel}>NOMOR HP</Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          placeholder="0812xxxxxxxx"
          placeholderTextColor={colors.textDisabled}
          keyboardType="phone-pad"
          autoCorrect={false}
          style={styles.input}
          maxLength={15}
        />
        <Text style={styles.caption}>
          Contoh: 081234567890 atau +6281234567890
        </Text>
      </View>

      <View style={styles.roleCard}>
        <Text style={styles.fieldLabel}>DAFTAR SEBAGAI</Text>
        <View style={styles.roleRow}>
          <PressableRole
            label="Pencari Kerja"
            value="pencari"
            selected={role === 'pencari'}
            onPress={() => setRole('pencari')}
          />
          <PressableRole
            label="Pemberi Kerja"
            value="pemberi_kerja"
            selected={role === 'pemberi_kerja'}
            onPress={() => setRole('pemberi_kerja')}
          />
        </View>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <PrimaryButton
        title="Kirim Kode OTP"
        loading={loading}
        disabled={!phone || loading}
        onPress={() => void handleRequest()}
      />

      <Text style={styles.caption}>
        Kode OTP contoh (mock): 123456. Berlaku 2 menit.
      </Text>
    </Screen>
  );
}

function PressableRole({
  label,
  value,
  selected,
  onPress,
}: {
  label: string;
  value: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.roleButton,
        selected ? styles.roleButtonSelected : styles.roleButtonUnselected,
      ]}>
      <Text style={[styles.roleText, selected ? styles.roleTextSelected : styles.roleTextUnselected]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.three,
  },
  header: {
    gap: 6,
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
  fieldLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    letterSpacing: 1,
    fontWeight: '700',
    marginBottom: 6,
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
    color: colors.textDisabled,
  },
  roleCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    gap: 10,
    marginTop: Spacing.two,
  },
  roleRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  roleButton: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  roleButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  roleButtonUnselected: {},
  roleText: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  roleTextSelected: {
    color: colors.onPrimary,
  },
  roleTextUnselected: {
    color: colors.textPrimary,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.danger,
    textAlign: 'center',
  },
});
