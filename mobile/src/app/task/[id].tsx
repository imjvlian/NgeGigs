import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { repository } from '@/api';
import { isApiError } from '@/api/errors';
import { Badge, PrimaryButton, Screen } from '@/components';
import { Spacing } from '@/constants/theme';
import { colors, typography } from '@/theme';
import type { TaskItem } from '@/types';
import {
  availabilityLabel,
  formatHoldHours,
  formatIDR,
  remainingSlots,
  taskTypeLabel,
} from '@/utils/format';

/**
 * Detail task. Claim & submit bukti diimplementasikan di Step 5 —
 * layar ini menampilkan informasi lengkap + CTA nonaktif untuk sekarang.
 */
export default function TaskDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [task, setTask] = useState<TaskItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const result = await repository.getTask(id, signal);
        if (signal?.aborted) return;
        if (!result) setNotFound(true);
        setTask(result);
      } catch (err) {
        if (signal?.aborted) return;
        setError(isApiError(err) ? err.message : 'Gagal memuat detail task.');
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [id],
  );

  // Fetch awal: state diperbarui dari callback async saja.
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    repository
      .getTask(id, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        if (!result) setNotFound(true);
        setTask(result);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(isApiError(err) ? err.message : 'Gagal memuat detail task.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Kembali"
        onPress={() => router.back()}
        style={({ pressed }) => [styles.backButton, pressed ? styles.pressed : null]}>
        <Text style={styles.backText}>‹ Kembali</Text>
      </Pressable>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.stateText}>Memuat detail…</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Text style={styles.stateTitle}>Gagal memuat</Text>
          <Text style={styles.stateText}>{error}</Text>
          <PrimaryButton title="Coba Lagi" onPress={() => void load()} />
        </View>
      ) : notFound || !task ? (
        <View style={styles.centerState}>
          <Text style={styles.stateTitle}>Task tidak ditemukan</Text>
          <Text style={styles.stateText}>Task mungkin sudah ditutup atau dihapus.</Text>
        </View>
      ) : (
        <>
          <View style={styles.topRow}>
            <Badge label={taskTypeLabel(task.type)} variant="primary" />
            <Badge
              label={availabilityLabel(task.availability)}
              variant={task.availability === 'open' ? 'neutral' : 'danger'}
            />
          </View>

          <Text style={styles.title}>{task.title}</Text>
          {task.advertiserName ? (
            <Text style={styles.advertiser}>{task.advertiserName}</Text>
          ) : null}

          <View style={styles.rewardCard}>
            <Text style={styles.cardCaption}>REWARD</Text>
            <Text style={styles.reward}>{formatIDR(task.rewardAmount)}</Text>
          </View>

          <View style={styles.infoCard}>
            <InfoRow label="Masa hold" value={formatHoldHours(task.holdHours)} />
            <InfoRow
              label="Slot tersisa"
              value={`${remainingSlots(task)} dari ${task.totalSlots}`}
            />
            <InfoRow
              label="Bukti pengerjaan"
              value={task.requiresProof ? 'Screenshot wajib' : 'Tidak wajib'}
            />
          </View>

          <Text style={styles.sectionTitle}>Deskripsi</Text>
          <Text style={styles.body}>{task.description}</Text>

          {task.instructions ? (
            <>
              <Text style={styles.sectionTitle}>Cara Pengerjaan</Text>
              <Text style={styles.body}>{task.instructions}</Text>
            </>
          ) : null}

          <PrimaryButton
            title={task.type === 'LOWONGAN' ? 'Lamar Pekerjaan' : 'Klaim Task'}
            disabled
          />
          <Text style={styles.note}>
            Pendaftaran, klaim, dan pengiriman bukti dibuka di Step 5.
          </Text>
        </>
      )}
    </Screen>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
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
  centerState: {
    flex: 1,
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...typography.display,
    fontSize: 26,
    lineHeight: 34,
    color: colors.textPrimary,
  },
  advertiser: {
    ...typography.caption,
    color: colors.textSecondary,
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  rewardCard: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 16,
    padding: Spacing.four,
    gap: 4,
  },
  reward: {
    ...typography.display,
    color: colors.primary,
  },
  cardCaption: {
    ...typography.caption,
    color: colors.textSecondary,
    letterSpacing: 1,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    gap: 12,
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
  sectionTitle: {
    ...typography.heading,
    color: colors.textPrimary,
    marginTop: Spacing.one,
  },
  body: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  note: {
    ...typography.caption,
    color: colors.textDisabled,
    textAlign: 'center',
  },
});
