import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { createIdempotencyKey, repository } from '@/api';
import { isApiError } from '@/api/errors';
import { Badge, PrimaryButton, Screen, SecondaryButton } from '@/components';
import { Spacing } from '@/constants/theme';
import {
  formatFileSize,
  pickProofImage,
  uploadProofFile,
  type ProofSource,
} from '@/services/proof-service';
import {
  taskProgressStore,
  type ClaimRecord,
  type ProofDraft,
  type SubmissionRecord,
} from '@/storage/task-progress-store';
import { colors, typography } from '@/theme';
import type { TaskItem } from '@/types';
import {
  availabilityLabel,
  formatDateID,
  formatHoldHours,
  formatIDR,
  remainingSlots,
  taskTypeLabel,
} from '@/utils/format';

/**
 * Detail task: info lengkap, claim/apply dengan idempotency,
 * dan untuk Gig/Cuan Cepet — submit bukti (kamera/galeri -> kompres
 * <=300 KB -> presign -> upload -> submit). Progress tersimpan lokal
 * (AsyncStorage) sehingga bisa di-resume saat dibuka lagi.
 */
export default function TaskDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  const [task, setTask] = useState<TaskItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [progressLoaded, setProgressLoaded] = useState(false);
  const [claimRecord, setClaimRecord] = useState<ClaimRecord | null>(null);
  const [draft, setDraft] = useState<ProofDraft | null>(null);
  const [submissionRecord, setSubmissionRecord] = useState<SubmissionRecord | null>(null);

  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const claimKeyRef = useRef<string | null>(null);

  const [picking, setPicking] = useState<ProofSource | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const submitKeyRef = useRef<string | null>(null);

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

  // Muat progress lokal (claim/draft/submission) sekali per task.
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    Promise.all([
      taskProgressStore.getClaim(id),
      taskProgressStore.getDraft(id),
      taskProgressStore.getSubmission(id),
    ])
      .then(([claim, savedDraft, submission]) => {
        if (cancelled) return;
        setClaimRecord(claim);
        setDraft(savedDraft);
        setSubmissionRecord(submission);
        if (savedDraft?.note) setNote(savedDraft.note);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setProgressLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleClaim = useCallback(async () => {
    if (!task || claiming) return;
    const key = claimKeyRef.current ?? createIdempotencyKey();
    claimKeyRef.current = key;
    setClaiming(true);
    setClaimError(null);
    try {
      const result = await repository.claimTask(task.id, { idempotencyKey: key });
      const record: ClaimRecord = {
        claimId: result.claimId,
        taskId: result.taskId,
        status: result.status,
        claimedAt: result.claimedAt,
      };
      await taskProgressStore.saveClaim(record);
      setClaimRecord(record);
      setTask((current) =>
        current
          ? {
              ...current,
              claimedCount: current.claimedCount + 1,
              availability:
                current.claimedCount + 1 >= current.totalSlots ? 'full' : current.availability,
            }
          : current,
      );
    } catch (err) {
      setClaimError(isApiError(err) ? err.message : 'Gagal mengklaim task. Coba lagi ya.');
    } finally {
      setClaiming(false);
    }
  }, [task, claiming]);

  const handlePick = useCallback(
    async (source: ProofSource) => {
      if (!task || picking) return;
      setPicking(source);
      setProofError(null);
      try {
        const prepared = await pickProofImage(task.id, source);
        if (!prepared) return;
        const nextDraft: ProofDraft = {
          taskId: task.id,
          localUri: prepared.localUri,
          fileSizeBytes: prepared.fileSizeBytes,
          width: prepared.width,
          height: prepared.height,
          note: note.trim() || undefined,
          updatedAt: new Date().toISOString(),
        };
        await taskProgressStore.saveDraft(nextDraft);
        setDraft(nextDraft);
      } catch (err) {
        setProofError(err instanceof Error ? err.message : 'Gagal mengambil foto bukti.');
      } finally {
        setPicking(null);
      }
    },
    [task, picking, note],
  );

  const persistDraftNote = useCallback(async () => {
    if (!draft) return;
    const updated: ProofDraft = {
      ...draft,
      note: note.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    setDraft(updated);
    await taskProgressStore.saveDraft(updated);
  }, [draft, note]);

  const handleSubmitProof = useCallback(async () => {
    if (!task || !draft || submitting) return;
    const key = submitKeyRef.current ?? createIdempotencyKey();
    submitKeyRef.current = key;
    setSubmitting(true);
    setProofError(null);
    try {
      const presign = await repository.presignUpload({
        taskId: task.id,
        contentType: 'image/jpeg',
        fileSizeBytes: draft.fileSizeBytes,
        fileName: `proof-${task.id}.jpg`,
      });
      await uploadProofFile(draft.localUri, presign.uploadUrl);
      const submission = await repository.submitProof(
        task.id,
        {
          proofObjectKey: presign.objectKey,
          proofFileSizeBytes: draft.fileSizeBytes,
          note: note.trim() || undefined,
        },
        { idempotencyKey: key },
      );
      const record: SubmissionRecord = {
        submissionId: submission.id,
        taskId: submission.taskId,
        status: submission.status,
        proofObjectKey: submission.proofObjectKey ?? presign.objectKey,
        submittedAt: submission.submittedAt ?? submission.createdAt,
      };
      await taskProgressStore.saveSubmission(record);
      await taskProgressStore.clearDraft(task.id);
      submitKeyRef.current = null;
      setSubmissionRecord(record);
      setDraft(null);
    } catch (err) {
      setProofError(isApiError(err) ? err.message : 'Gagal mengirim bukti. Coba lagi ya.');
    } finally {
      setSubmitting(false);
    }
  }, [task, draft, submitting, note]);

  const isLowongan = task?.type === 'LOWONGAN';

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

          {!progressLoaded ? (
            <ActivityIndicator color={colors.primary} />
          ) : submissionRecord ? (
            <View style={styles.successCard}>
              <Text style={styles.successTitle}>Bukti sudah terkirim</Text>
              <Text style={styles.successText}>
                Menunggu review advertiser • {formatDateID(submissionRecord.submittedAt)}
              </Text>
            </View>
          ) : claimRecord && isLowongan ? (
            <View style={styles.successCard}>
              <Text style={styles.successTitle}>Lamaran terkirim</Text>
              <Text style={styles.successText}>
                Advertiser akan menghubungimu bila lolos seleksi •{' '}
                {formatDateID(claimRecord.claimedAt)}
              </Text>
            </View>
          ) : claimRecord ? (
            <View style={styles.proofCard}>
              <Text style={styles.sectionTitle}>Bukti Pengerjaan</Text>
              <Text style={styles.body}>
                Task sudah kamu klaim. Ambil screenshot hasilnya, lalu kirim sebagai bukti
                pengerjaan. Ukuran otomatis dikompres hingga 300 KB.
              </Text>

              {draft ? (
                <>
                  <Image source={{ uri: draft.localUri }} style={styles.proofPreview} />
                  <Text style={styles.caption}>
                    {formatFileSize(draft.fileSizeBytes)} • {draft.width}×{draft.height} •
                    tersimpan sebagai draft
                  </Text>
                  <TextInput
                    value={note}
                    onChangeText={setNote}
                    onBlur={() => void persistDraftNote()}
                    placeholder="Catatan untuk advertiser (opsional)"
                    placeholderTextColor={colors.textDisabled}
                    style={styles.noteInput}
                    multiline
                    textAlignVertical="top"
                  />
                  <PrimaryButton
                    title="Kirim Bukti"
                    loading={submitting}
                    onPress={() => void handleSubmitProof()}
                  />
                  <View style={styles.row}>
                    <SecondaryButton
                      title="Kamera"
                      loading={picking === 'camera'}
                      onPress={() => void handlePick('camera')}
                      style={styles.flexButton}
                    />
                    <SecondaryButton
                      title="Galeri"
                      loading={picking === 'gallery'}
                      onPress={() => void handlePick('gallery')}
                      style={styles.flexButton}
                    />
                  </View>
                </>
              ) : (
                <>
                  <SecondaryButton
                    title="Ambil Foto (Kamera)"
                    loading={picking === 'camera'}
                    onPress={() => void handlePick('camera')}
                  />
                  <SecondaryButton
                    title="Pilih dari Galeri"
                    loading={picking === 'gallery'}
                    onPress={() => void handlePick('gallery')}
                  />
                </>
              )}

              {proofError ? <Text style={styles.errorText}>{proofError}</Text> : null}
            </View>
          ) : task.availability !== 'open' ? (
            <>
              <PrimaryButton title="Slot Habis" disabled />
              <Text style={styles.note}>Task ini sudah penuh atau ditutup.</Text>
            </>
          ) : (
            <>
              <PrimaryButton
                title={isLowongan ? 'Lamar Pekerjaan' : 'Klaim Task'}
                loading={claiming}
                onPress={() => void handleClaim()}
              />
              {claimError ? <Text style={styles.errorText}>{claimError}</Text> : null}
            </>
          )}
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
  errorText: {
    ...typography.bodySmall,
    color: colors.danger,
    textAlign: 'center',
  },
  successCard: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 16,
    padding: Spacing.four,
    gap: 6,
  },
  successTitle: {
    ...typography.heading,
    color: colors.primary,
  },
  successText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  proofCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    gap: 12,
  },
  proofPreview: {
    width: '100%',
    height: 210,
    borderRadius: 12,
    backgroundColor: colors.surfaceRaised,
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  noteInput: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    minHeight: 64,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flexButton: {
    flex: 1,
  },
});
