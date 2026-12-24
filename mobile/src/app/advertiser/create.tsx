import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { repository } from '@/api';
import { isApiError } from '@/api/errors';
import { PrimaryButton, Screen, SecondaryButton } from '@/components';
import { Spacing } from '@/constants/theme';
import { colors, typography } from '@/theme';
import type { CreateCampaignInput } from '@/types';

/**
 * Halaman pembuatan kampanye untuk pemberi kerja (advertiser).
 * Tipe yang tersedia: Micro-Gig dan Cuan Cepet.
 * Setelah dipublikasikan, kampanye langsung muncul di feed tab terkait.
 */
export default function AdvertiserCreateScreen() {
  const [campaignType, setCampaignType] = useState<'MICRO_GIG' | 'AD_CPA'>('MICRO_GIG');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [rewardAmount, setRewardAmount] = useState('');
  const [totalSlots, setTotalSlots] = useState('');
  const [holdHours, setHoldHours] = useState('24');
  const [requiresProof, setRequiresProof] = useState(true);
  const [isSponsored, setIsSponsored] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const campaignTypeLabel = campaignType === 'MICRO_GIG' ? 'Micro-Gig' : 'Cuan Cepet';

  const handlePublish = async () => {
    if (!title.trim()) {
      setError('Judul kampanye wajib diisi.');
      return;
    }
    if (!description.trim()) {
      setError('Deskripsi wajib diisi.');
      return;
    }
    const reward = parseFloat(rewardAmount.replace(/[^0-9,]/g, '').replace(',', '.'));
    if (!reward || reward <= 0) {
      setError('Bayaran harus lebih dari 0.');
      return;
    }
    const slots = parseInt(totalSlots.replace(/\D/g, ''), 10);
    if (!slots || slots <= 0) {
      setError('Jumlah slot harus lebih dari 0.');
      return;
    }
    const hold = parseInt(holdHours.replace(/\D/g, ''), 10);
    if (!hold || hold <= 0) {
      setError('Masa tunggu harus lebih dari 0 jam.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const input: CreateCampaignInput = {
        type: campaignType,
        title: title.trim(),
        description: description.trim(),
        instructions: instructions.trim() || undefined,
        rewardAmount: Math.round(reward),
        totalSlots: slots,
        holdHours: hold,
        requiresProof,
        isSponsored,
      };
      await repository.createCampaign(input);
      router.replace('/(tabs)');
    } catch (err) {
      setError(isApiError(err) ? err.message : 'Gagal mempublikasikan kampanye. Coba lagi ya.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Kembali"
        onPress={() => router.back()}
        style={({ pressed }) => [styles.backButton, pressed ? styles.pressed : null]}>
        <Text style={styles.backText}>‹ Kembali</Text>
      </Pressable>

      <Text style={styles.title}>Buat Kampanye {campaignTypeLabel}</Text>
      <Text style={styles.subtitle}>
        Kampanye akan muncul di feed {campaignTypeLabel} setelah dipublikasikan.
      </Text>

      <View style={styles.typeRow}>
        <PressableRole
          label="Micro-Gig"
          value="MICRO_GIG"
          selected={campaignType === 'MICRO_GIG'}
          onPress={() => setCampaignType('MICRO_GIG')}
        />
        <PressableRole
          label="Cuan Cepet"
          value="AD_CPA"
          selected={campaignType === 'AD_CPA'}
          onPress={() => setCampaignType('AD_CPA')}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.fieldLabel}>JUDUL KAMPANYE</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Contoh: Rating & Review Aplikasi di Play Store"
          placeholderTextColor={colors.textDisabled}
          style={styles.input}
          autoCorrect={false}
        />

        <Text style={styles.fieldLabel}>DESKRIPSI</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Jelaskan tugas yang harus dikerjakan pencari kerja."
          placeholderTextColor={colors.textDisabled}
          style={[styles.input, styles.inputMultiline]}
          multiline
          textAlignVertical="top"
          numberOfLines={3}
        />

        <Text style={styles.fieldLabel}>CARA PENGERJAAN</Text>
        <TextInput
          value={instructions}
          onChangeText={setInstructions}
          placeholder="Contoh: Selesaikan semua pertanyaan, kirim foto halaman selesai."
          placeholderTextColor={colors.textDisabled}
          style={[styles.input, styles.inputMultiline]}
          multiline
          textAlignVertical="top"
          numberOfLines={3}
        />

        <View style={styles.fieldRow}>
          <View style={styles.fieldCol}>
            <Text style={styles.fieldLabel}>BAYARAN (Rp)</Text>
            <TextInput
              value={rewardAmount}
              onChangeText={setRewardAmount}
              placeholder="0"
              placeholderTextColor={colors.textDisabled}
              keyboardType="numeric"
              style={styles.input}
              maxLength={12}
            />
          </View>
          <View style={styles.fieldCol}>
            <Text style={styles.fieldLabel}>JUMLAH SLOT</Text>
            <TextInput
              value={totalSlots}
              onChangeText={setTotalSlots}
              placeholder="0"
              placeholderTextColor={colors.textDisabled}
              keyboardType="numeric"
              style={styles.input}
              maxLength={6}
            />
          </View>
        </View>

        <View style={styles.fieldRow}>
          <View style={styles.fieldCol}>
            <Text style={styles.fieldLabel}>MASA TUNGGU (jam)</Text>
            <TextInput
              value={holdHours}
              onChangeText={setHoldHours}
              placeholder="24"
              placeholderTextColor={colors.textDisabled}
              keyboardType="numeric"
              style={styles.input}
              maxLength={3}
            />
            <Text style={styles.caption}>
              Dana cair setelah masa tunggu selesai (CPA).
            </Text>
          </View>
          <View style={styles.fieldCol}>
            <Text style={styles.fieldLabel}>WAJIB FOTO BUKTI</Text>
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: requiresProof }}
              onPress={() => setRequiresProof(!requiresProof)}
              style={[
                styles.toggle,
                requiresProof ? styles.toggleOn : styles.toggleOff,
              ]}>
              <Text style={[styles.toggleText, requiresProof ? styles.toggleTextOn : styles.toggleTextOff]}>
                {requiresProof ? 'Ya' : 'Tidak'}
              </Text>
            </Pressable>
          </View>
          <View style={styles.fieldCol}>
            <Text style={styles.fieldLabel}>PRIORITASKAN TASK</Text>
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: isSponsored }}
              onPress={() => setIsSponsored(!isSponsored)}
              style={[
                styles.toggle,
                isSponsored ? styles.toggleOn : styles.toggleOff,
              ]}>
              <Text style={[styles.toggleText, isSponsored ? styles.toggleTextOn : styles.toggleTextOff]}>
                {isSponsored ? 'Ya' : 'Tidak'}
              </Text>
            </Pressable>
            <Text style={styles.caption}>
              Bayar untuk tampil di atas feed dengan badge PRIORITAS.
            </Text>
          </View>
        </View>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <PrimaryButton
        title="Publikasikan Kampanye"
        loading={loading}
        disabled={loading}
        onPress={() => void handlePublish()}
      />
      <SecondaryButton title="Batal" onPress={() => router.back()} />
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
  typeRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  roleButton: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 10,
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
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    gap: 12,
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
  inputMultiline: {
    minHeight: 80,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  fieldCol: {
    flex: 1,
  },
  caption: {
    ...typography.caption,
    color: colors.textDisabled,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  toggleOn: {
    borderColor: colors.primary,
  },
  toggleOff: {},
  toggleText: {
    ...typography.bodySmall,
    fontWeight: '700',
  },
  toggleTextOn: {
    color: colors.primary,
  },
  toggleTextOff: {
    color: colors.textSecondary,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.danger,
    textAlign: 'center',
  },
});
