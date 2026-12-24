import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { repository } from '@/api';
import { Badge, Screen } from '@/components';
import { Spacing } from '@/constants/theme';
import { cvStore } from '@/storage/cv-store';
import {
  taskProgressStore,
  type ClaimRecord,
  type SubmissionRecord,
} from '@/storage/task-progress-store';
import { colors, typography } from '@/theme';
import type { TaskItem } from '@/types';
import { formatIDR, taskTypeLabel } from '@/utils/format';

interface ProfileTaskItem {
  taskId: string;
  task: TaskItem | null;
  claim: ClaimRecord | null;
  submission: SubmissionRecord | null;
}

const INFO_MENUS: { title: string; message: string }[] = [
  {
    title: 'Bantuan',
    message:
      'Pilih tugas, ambil tugasnya, kerjakan, lalu kirim foto buktinya. Uang masuk setelah dicek dan masa tunggu selesai. Ada kendala? Hubungi kami di bantuan@ngegig.id',
  },
  {
    title: 'Syarat & Ketentuan',
    message:
      'Kamu harus jujur saat mengerjakan tugas. Satu tugas hanya boleh diambil satu kali. Uang yang sudah cair tidak bisa ditarik lagi.',
  },
  {
    title: 'Kebijakan Privasi',
    message:
      'Foto bukti kamu hanya dipakai untuk memeriksa tugas. Data kamu tidak dijual ke pihak lain.',
  },
  {
    title: 'Tentang NgeGig',
    message:
      'NgeGig adalah tempat mencari kerja sampingan dan tugas berhadiah dengan pembayaran yang aman.',
  },
];

function progressLabel(item: ProfileTaskItem): string {
  if (item.submission) return 'Bukti sudah terkirim';
  if (item.claim?.status === 'applied') return 'Lamaran terkirim';
  return 'Sudah diambil';
}

/** Tab 5: Profil — ringkasan akun dan daftar tugas yang sudah diambil/dikirim. */
export default function ProfilScreen() {
  const [items, setItems] = useState<ProfileTaskItem[]>([]);
  const [claimedCount, setClaimedCount] = useState(0);
  const [submittedCount, setSubmittedCount] = useState(0);
  const [cvStatus, setCvStatus] = useState('Belum dibuat');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [claims, submissions, cvProfile, cvFile] = await Promise.all([
        taskProgressStore.listClaims(),
        taskProgressStore.listSubmissions(),
        cvStore.getProfile(),
        cvStore.getFile(),
      ]);
      setCvStatus(
        cvFile
          ? `File terpasang: ${cvFile.fileName}`
          : cvProfile
            ? 'Data CV sudah diisi'
            : 'Belum dibuat',
      );
      const submissionByTask = new Map(submissions.map((item) => [item.taskId, item]));
      const claimByTask = new Map(claims.map((item) => [item.taskId, item]));
      const ids = [...new Set([...claims.map((c) => c.taskId), ...submissions.map((s) => s.taskId)])];

      const tasks = await Promise.all(
        ids.map((id) => repository.getTask(id).catch(() => null)),
      );
      const taskById = new Map(ids.map((id, index) => [id, tasks[index]]));

      const merged: ProfileTaskItem[] = ids.map((taskId) => ({
        taskId,
        task: taskById.get(taskId) ?? null,
        claim: claimByTask.get(taskId) ?? null,
        submission: submissionByTask.get(taskId) ?? null,
      }));
      merged.sort((a, b) => {
        if (!!a.submission !== !!b.submission) return a.submission ? -1 : 1;
        const aDate = a.submission?.submittedAt ?? a.claim?.claimedAt ?? '';
        const bDate = b.submission?.submittedAt ?? b.claim?.claimedAt ?? '';
        return bDate.localeCompare(aDate);
      });

      setItems(merged);
      setClaimedCount(claims.length);
      setSubmittedCount(submissions.length);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const openTask = (taskId: string) => {
    router.push({ pathname: '/task/[id]', params: { id: taskId } });
  };

  return (
    <Screen scrollable>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>NGEGIG</Text>
        <Text style={styles.title}>Profil</Text>
        <Text style={styles.subtitle}>Akun dan aktivitas kamu.</Text>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>K</Text>
        </View>
        <View>
          <Text style={styles.name}>Kamu</Text>
          <Text style={styles.caption}>Anggota NgeGig</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="CV / Resume Saya"
        onPress={() => router.push('/cv')}
        style={({ pressed }) => [styles.cvCard, pressed ? styles.pressed : null]}>
        <View>
          <Text style={styles.name}>CV / Resume Saya</Text>
          <Text style={styles.caption}>{cvStatus}</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Buat Kampanye"
        onPress={() => router.push('/advertiser/create')}
        style={({ pressed }) => [styles.cvCard, pressed ? styles.pressed : null]}>
        <View>
          <Text style={styles.name}>Buat Kampanye</Text>
          <Text style={styles.caption}>Terbitkan Gig atau Cuan Cepet baru</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      <View style={styles.row}>
        <View style={[styles.statCard, styles.flexCard]}>
          <Text style={styles.statNumber}>{claimedCount}</Text>
          <Text style={styles.caption}>Tugas diambil</Text>
        </View>
        <View style={[styles.statCard, styles.flexCard]}>
          <Text style={styles.statNumber}>{submittedCount}</Text>
          <Text style={styles.caption}>Bukti terkirim</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Tugas Saya</Text>
      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.stateText}>Sedang dimuat…</Text>
        </View>
      ) : items.length === 0 ? (
        <Text style={styles.stateText}>
          Belum ada. Ambil tugas pertamamu di tab Lowongan, Gig, atau Cuan Cepet.
        </Text>
      ) : (
        items.map((item) => (
          <Pressable
            key={item.taskId}
            accessibilityRole="button"
            accessibilityLabel={item.task?.title ?? 'Pekerjaan'}
            onPress={() => openTask(item.taskId)}
            style={({ pressed }) => [styles.taskRow, pressed ? styles.pressed : null]}>
            <View style={styles.taskMain}>
              <View style={styles.row}>
                {item.task ? (
                  <Badge label={taskTypeLabel(item.task.type)} variant="neutral" />
                ) : null}
                <Badge
                  label={progressLabel(item)}
                  variant={item.submission ? 'primary' : 'outline'}
                />
              </View>
              <Text style={styles.taskTitle} numberOfLines={2}>
                {item.task?.title ?? 'Pekerjaan'}
              </Text>
              {item.task ? (
                <Text style={styles.reward}>{formatIDR(item.task.rewardAmount)}</Text>
              ) : null}
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))
      )}

      <Text style={styles.sectionTitle}>Lainnya</Text>
      {INFO_MENUS.map((menu) => (
        <Pressable
          key={menu.title}
          accessibilityRole="button"
          accessibilityLabel={menu.title}
          onPress={() => Alert.alert(menu.title, menu.message)}
          style={({ pressed }) => [styles.menuRow, pressed ? styles.pressed : null]}>
          <Text style={styles.menuText}>{menu.title}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 6,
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
  profileCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.title,
    color: colors.onPrimary,
    fontWeight: '800',
  },
  name: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
  },
  cvCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 16,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    gap: 2,
  },
  flexCard: {
    flex: 1,
  },
  statNumber: {
    ...typography.title,
    color: colors.primary,
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.textPrimary,
    marginTop: Spacing.two,
  },
  centerState: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: Spacing.four,
  },
  stateText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  taskRow: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  taskMain: {
    flex: 1,
    gap: 6,
  },
  taskTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  reward: {
    ...typography.bodySmall,
    fontWeight: '800',
    color: colors.primary,
  },
  chevron: {
    ...typography.title,
    color: colors.textDisabled,
  },
  menuRow: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: Spacing.three,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.75,
  },
});
