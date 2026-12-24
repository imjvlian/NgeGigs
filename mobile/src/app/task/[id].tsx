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
import { cvStore, type CvFile } from '@/storage/cv-store';
import {
  taskProgressStore,
  type ApplicationRecord,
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
  const [applicationRecord, setApplicationRecord] = useState<ApplicationRecord | null>(null);
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [applicantName, setApplicantName] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantExperience, setApplicantExperience] = useState('');
  const [applyError, setApplyError] = useState<string | null>(null);
  const [cvFile, setCvFile] = useState<CvFile | null>(null);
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
        setError(isApiError(err) ? err.message : 'Belum bisa dimuat. Coba lagi ya.');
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
        setError(isApiError(err) ? err.message : 'Belum bisa dimuat. Coba lagi ya.');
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
      taskProgressStore.getApplication(id),
      cvStore.getFile(),
    ])
      .then(([claim, savedDraft, submission, application, savedCvFile]) => {
        if (cancelled) return;
        setClaimRecord(claim);
        setDraft(savedDraft);
        setSubmissionRecord(submission);
        setApplicationRecord(application);
        setCvFile(savedCvFile);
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
                current.claimedCount + 1 >= (current.totalSlots ?? 0)
                  ? 'full'
                  : current.availability,
            }
          : current,
      );
    } catch (err) {
      setClaimError(isApiError(err) ? err.message : 'Belum berhasil. Coba lagi ya.');
    } finally {
      setClaiming(false);
    }
  }, [task, claiming]);

  /**
   * Kirim lamaran Lowongan — berbeda dari Gig/Cuan Cepet:
   * tanpa foto bukti dan tanpa masa tunggu, cukup data pelamar.
   * CV digital menyusul di fitur CV.
   */
  const handleSubmitApplication = useCallback(async () => {
    if (!task || claiming) return;
    if (applicantName.trim().length < 3) {
      setApplyError('Isi nama lengkap dulu ya.');
      return;
    }
    if (applicantPhone.replace(/\D/g, '').length < 9) {
      setApplyError('Nomor WhatsApp belum benar.');
      return;
    }

    const key = claimKeyRef.current ?? createIdempotencyKey();
    claimKeyRef.current = key;
    setClaiming(true);
    setApplyError(null);
    try {
      const result = await repository.claimTask(task.id, { idempotencyKey: key });
      const claim: ClaimRecord = {
        claimId: result.claimId,
        taskId: result.taskId,
        status: result.status,
        claimedAt: result.claimedAt,
      };
      const application: ApplicationRecord = {
        taskId: task.id,
        name: applicantName.trim(),
        phone: applicantPhone.trim(),
        experience: applicantExperience.trim() || undefined,
        cvFileName: cvFile?.fileName,
        appliedAt: result.claimedAt,
        status: 'terkirim',
      };
      await taskProgressStore.saveClaim(claim);
      await taskProgressStore.saveApplication(application);
      setClaimRecord(claim);
      setApplicationRecord(application);
      setShowApplyForm(false);
      setTask((current) =>
        current
          ? {
              ...current,
              // LOWONGAN tidak punya batas slot — claimedCount dan availability tidak berubah.
              claimedCount: current.claimedCount,
              availability: current.availability,
            }
          : current,
      );
    } catch (err) {
      setApplyError(isApiError(err) ? err.message : 'Belum berhasil. Coba lagi ya.');
    } finally {
      setClaiming(false);
    }
  }, [task, claiming, applicantName, applicantPhone, applicantExperience, cvFile]);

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
          <Text style={styles.stateText}>Pekerjaan ini mungkin sudah ditutup.</Text>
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
            <Text style={styles.cardCaption}>BAYARAN</Text>
            <Text style={styles.reward}>{formatIDR(task.rewardAmount)}</Text>
          </View>

          <View style={styles.infoCard}>
            {isLowongan ? (
              <>
                <InfoRow label="Tipe pekerjaan" value="Lowongan kerja" />
                <InfoRow label="Cara masuk" value="Kirim lamaran dulu" />
                <InfoRow
                  label="Tanggal tutup lamaran"
                  value={
                    task.applicationDeadline
                      ? formatDateID(task.applicationDeadline)
                      : 'Tidak ditetapkan'
                  }
                />
              </>
            ) : (
              <>
                <InfoRow label="Masa tunggu" value={formatHoldHours(task.holdHours)} />
                <InfoRow
                  label="Slot tersisa"
                  value={
                    task.totalSlots === null
                      ? 'Tanpa batas'
                      : `${remainingSlots(task)} dari ${task.totalSlots}`
                  }
                />
                <InfoRow
                  label="Bukti foto"
                  value={task.requiresProof ? 'Wajib kirim foto' : 'Tidak wajib'}
                />
              </>
            )}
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
                Tinggal menunggu dicek • {formatDateID(submissionRecord.submittedAt)}
              </Text>
            </View>
          ) : claimRecord && isLowongan ? (
            <View style={styles.successCard}>
              <Text style={styles.successTitle}>Lamaran terkirim</Text>
              <Text style={styles.successText}>
                {applicationRecord
                  ? `Lamaran atas nama ${applicationRecord.name} sudah terkirim • `
                  : 'Nanti kamu dihubungi kalau lolos • '}
                {formatDateID(claimRecord.claimedAt)}
              </Text>
            </View>
          ) : claimRecord ? (
            <View style={styles.proofCard}>
              <Text style={styles.sectionTitle}>Bukti Pengerjaan</Text>
              <Text style={styles.body}>
                Kamu sudah ambil tugas ini. Foto hasilnya, lalu kirim di sini. Foto akan
                diperkecil otomatis.
              </Text>

              {draft ? (
                <>
                  <Image source={{ uri: draft.localUri }} style={styles.proofPreview} />
                  <Text style={styles.caption}>
                    {formatFileSize(draft.fileSizeBytes)} • {draft.width}×{draft.height} •
                    sudah tersimpan
                  </Text>
                  <TextInput
                    value={note}
                    onChangeText={setNote}
                    onBlur={() => void persistDraftNote()}
                    placeholder="Pesan tambahan (boleh kosong)"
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
              <PrimaryButton title={isLowongan ? 'Sudah Penuh' : 'Slot Habis'} disabled />
              <Text style={styles.note}>Pekerjaan ini sudah penuh atau ditutup.</Text>
            </>
          ) : isLowongan && showApplyForm ? (
            <View style={styles.proofCard}>
              <Text style={styles.sectionTitle}>Kirim Lamaran</Text>
              <Text style={styles.body}>
                Pemberi kerja akan membaca lamaranmu. Isi data di bawah ini.
              </Text>
              {cvFile ? (
                <Text style={styles.cvAttached}>
                  CV terpasang akan ikut terkirim: {cvFile.fileName}
                </Text>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/cv')}
                  style={({ pressed }) => (pressed ? styles.pressed : null)}>
                  <Text style={styles.cvLink}>Belum ada CV. Buat dulu di CV / Resume ›</Text>
                </Pressable>
              )}
              <Text style={styles.formLabel}>NAMA LENGKAP</Text>
              <TextInput
                value={applicantName}
                onChangeText={setApplicantName}
                placeholder="Nama lengkap kamu"
                placeholderTextColor={colors.textDisabled}
                style={styles.formInput}
                autoCorrect={false}
              />
              <Text style={styles.formLabel}>NOMOR WHATSAPP</Text>
              <TextInput
                value={applicantPhone}
                onChangeText={setApplicantPhone}
                placeholder="08xx xxxx xxxx"
                placeholderTextColor={colors.textDisabled}
                style={styles.formInput}
                keyboardType="phone-pad"
                autoCorrect={false}
              />
              <Text style={styles.formLabel}>PENGALAMAN SINGKAT</Text>
              <TextInput
                value={applicantExperience}
                onChangeText={setApplicantExperience}
                placeholder="Contoh: pernah jadi barista 1 tahun"
                placeholderTextColor={colors.textDisabled}
                style={styles.noteInput}
                multiline
                textAlignVertical="top"
              />
              <PrimaryButton
                title="Kirim Lamaran"
                loading={claiming}
                onPress={() => void handleSubmitApplication()}
              />
              <SecondaryButton
                title="Batal"
                onPress={() => {
                  setShowApplyForm(false);
                  setApplyError(null);
                }}
              />
              {applyError ? <Text style={styles.errorText}>{applyError}</Text> : null}
              <Text style={styles.caption}>
                CV digital dan chat dengan pemberi kerja menyusul di fitur berikutnya.
              </Text>
            </View>
          ) : (
            <>
              <PrimaryButton
                title={isLowongan ? 'Lamar Pekerjaan' : 'Ambil Tugas Ini'}
                loading={claiming}
                onPress={() => {
                  if (isLowongan) {
                    cvStore
                      .getFile()
                      .then((file) => setCvFile(file))
                      .catch(() => undefined);
                    setShowApplyForm(true);
                  } else void handleClaim();
                }}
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
  cvAttached: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  cvLink: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  formLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    letterSpacing: 1,
    marginTop: 4,
  },
  formInput: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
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
