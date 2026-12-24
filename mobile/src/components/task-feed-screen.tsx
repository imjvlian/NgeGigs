import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { repository } from '@/api';
import { isApiError } from '@/api/errors';
import { Spacing } from '@/constants/theme';
import { colors, typography } from '@/theme';
import type { TaskItem, TaskType } from '@/types';
import { cvStore } from '@/storage/cv-store';
import { formatHoldHours, formatIDR, remainingSlots } from '@/utils/format';

import { Badge } from './badge';
import { Chip } from './chip';
import { PrimaryButton, SecondaryButton } from './primary-button';
import { Screen } from './screen';
import { AdBanner } from './ad-banner';
import { TaskCard } from './task-card';

type AvailabilityFilter = 'all' | 'open' | 'full';

const AVAILABILITY_OPTIONS: { label: string; value: AvailabilityFilter }[] = [
  { label: 'Semua', value: 'all' },
  { label: 'Tersedia', value: 'open' },
  { label: 'Penuh', value: 'full' },
];

const REWARD_OPTIONS: { label: string; value: number }[] = [
  { label: 'Bayaran berapa pun', value: 0 },
  { label: '≥ Rp10rb', value: 10_000 },
  { label: '≥ Rp25rb', value: 25_000 },
  { label: '≥ Rp50rb', value: 50_000 },
];

const HOLD_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'Tunggu berapa lama pun', value: null },
  { label: '24 jam', value: 24 },
  { label: '48 jam', value: 48 },
  { label: '72 jam', value: 72 },
];

export interface TaskFeedScreenProps {
  taskType: TaskType;
  title: string;
  subtitle: string;
  showRewardFilter?: boolean;
  showHoldFilter?: boolean;
  /**
   * Tampilkan task featured di atas daftar.
   * Untuk Lowongan: task paling cocok dengan CV pengguna.
   * Untuk Gig / Cuan Cepet: task bayaran tertinggi.
   */
  showFeatured?: boolean;
}

/**
 * Layar feed satu tab (Lowongan / Gig / Cuan Cepet).
 * Header, pencarian, filter, dan daftar dipasang di sini;
 * tiap route tab hanya memberi konfigurasi tipenya.
 */
export function TaskFeedScreen({
  taskType,
  title,
  subtitle,
  showRewardFilter = false,
  showHoldFilter = false,
  showFeatured = false,
}: TaskFeedScreenProps) {
  const [query, setQuery] = useState('');
  const [availability, setAvailability] = useState<AvailabilityFilter>('all');
  const [minReward, setMinReward] = useState(0);
  const [holdHours, setHoldHours] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [cvSkills, setCvSkills] = useState<string[]>([]);

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [featuredTask, setFeaturedTask] = useState<TaskItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buildFilter = useCallback(
    () => ({
      type: taskType,
      query: query.trim() || undefined,
      minReward: minReward > 0 ? minReward : undefined,
      holdHours: showHoldFilter ? holdHours : undefined,
      availability,
    }),
    [taskType, query, minReward, holdHours, availability, showHoldFilter],
  );

  /** Hitung jumlah keterampilan yang cocok antara task dan CV pengguna. */
  function matchScore(taskSkills: string[] | undefined, userSkills: string[]): number {
    if (!taskSkills?.length || !userSkills.length) return 0;
    const lowerUser = userSkills.map((s) => s.toLowerCase());
    return taskSkills.filter((s) => lowerUser.includes(s.toLowerCase())).length;
  }

  /** Task yang paling cocok dengan CV pengguna (LOWONGAN), atau bayaran tertinggi sebagai fallback. */
  const fetchFeaturedTask = useCallback(
    async (signal?: AbortSignal): Promise<TaskItem | null> => {
      const open = await repository.listTasks({ type: taskType, availability: 'open' }, signal);

      if (taskType === 'LOWONGAN' && cvSkills.length > 0) {
        const scored = open
          .map((task) => ({ task, score: matchScore(task.skills, cvSkills) }))
          .filter((item) => item.score > 0);
        if (scored.length > 0) {
          scored.sort(
            (a, b) => b.score - a.score || (b.task.rewardAmount - a.task.rewardAmount),
          );
          return scored[0].task;
        }
      }

      const paid = open.filter((task) => task.rewardAmount > 0);
      paid.sort((a, b) => b.rewardAmount - a.rewardAmount);
      return paid[0] ?? null;
    },
    [taskType, cvSkills],
  );

  // Muat keterampilan dari CV untuk pencocokan featured (hanya Lowongan).
  useEffect(() => {
    if (!showFeatured || taskType !== 'LOWONGAN') return;
    cvStore
      .getProfile()
      .then((profile) => {
        const skills = (profile?.skills ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        setCvSkills(skills);
      })
      .catch(() => undefined);
  }, [showFeatured, taskType]);

  /** Dipakai tombol retry/refresh (event handler). */
  const load = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (mode === 'refresh') setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        setTasks(await repository.listTasks(buildFilter()));
        if (showFeatured) {
          try {
            setFeaturedTask(await fetchFeaturedTask());
          } catch {
            // Featured gagal dimuat tidak menghalangi daftar utama.
          }
        }
      } catch (err) {
        setError(isApiError(err) ? err.message : 'Belum bisa dimuat. Coba lagi ya.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [buildFilter, showFeatured, fetchFeaturedTask],
  );

  useEffect(() => {
    if (!showFeatured) return;
    const controller = new AbortController();
    fetchFeaturedTask(controller.signal)
      .then((task) => {
        if (!controller.signal.aborted) setFeaturedTask(task);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [showFeatured, fetchFeaturedTask]);

  // Fetch saat filter berubah: state hanya diperbarui dari callback async
  // (hasil sebelumnya tetap tampil selama refetch, tanpa spinner berkedip).
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      repository
        .listTasks(buildFilter(), controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          // Task sponsored (prioritas) tampil di atas, lalu task biasa.
          const sorted = [...result].sort((a, b) => {
            if (a.isSponsored === b.isSponsored) return 0;
            return a.isSponsored ? -1 : 1;
          });
          setTasks(sorted);
          setError(null);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          setError(isApiError(err) ? err.message : 'Belum bisa dimuat. Coba lagi ya.');
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [buildFilter]);

  const resetFilters = () => {
    setQuery('');
    setAvailability('all');
    setMinReward(0);
    setHoldHours(null);
  };

  const openTask = (task: TaskItem) => {
    router.push({ pathname: '/task/[id]', params: { id: task.id } });
  };

  // Task featured hanya tampil di slot atas, tidak dobel di daftar bawah.
  const visibleTasks =
    showFeatured && featuredTask
      ? tasks.filter((task) => task.id !== featuredTask.id)
      : tasks;

  return (
    <Screen contentContainerStyle={styles.screenContent}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Text style={styles.eyebrow}>NGEGIG</Text>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      {showFeatured && featuredTask ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Bayaran tertinggi: ${featuredTask.title}, ${formatIDR(featuredTask.rewardAmount)}`}
          onPress={() => openTask(featuredTask)}
          style={({ pressed }) => [styles.heroCard, pressed ? styles.heroPressed : null]}>
          <View style={styles.heroTopRow}>
            <Badge label="COCOK DENGAN CV KAMU" variant="primary" />
            {remainingSlots(featuredTask) !== null ? (
              <Badge label={`${remainingSlots(featuredTask)} slot lagi`} variant="warning" />
            ) : null}
          </View>
          <Text style={styles.heroTitle} numberOfLines={2}>
            {featuredTask.title}
          </Text>
          {featuredTask.advertiserName ? (
            <Text style={styles.heroAdvertiser} numberOfLines={1}>
              {featuredTask.advertiserName}
              {featuredTask.holdHours !== null
                ? ` • ${formatHoldHours(featuredTask.holdHours)}`
                : ''}
            </Text>
          ) : null}
          <View style={styles.heroBottomRow}>
            <Text style={styles.heroReward}>{formatIDR(featuredTask.rewardAmount)}</Text>
            <Text style={styles.heroCta}>Lihat detail ›</Text>
          </View>
        </Pressable>
      ) : null}

      <View style={[styles.searchBox, focused ? styles.searchBoxFocused : null]}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={`Cari ${title.toLowerCase()}…`}
          placeholderTextColor={colors.textDisabled}
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
        />
      </View>

      <View style={styles.filterSection}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}>
        {AVAILABILITY_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={availability === option.value}
            onPress={() => setAvailability(option.value)}
          />
        ))}
        {showRewardFilter
          ? REWARD_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={minReward === option.value}
                onPress={() => setMinReward(option.value)}
              />
            ))
          : null}
        {showHoldFilter
          ? HOLD_OPTIONS.map((option) => (
              <Chip
                key={option.label}
                label={option.label}
                selected={holdHours === option.value}
                onPress={() => setHoldHours(option.value)}
              />
            ))
          : null}
      </ScrollView>

      {!loading ? (
        <Text style={styles.count}>{visibleTasks.length} ditemukan</Text>
      ) : null}
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.stateText}>Sedang dimuat…</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Text style={styles.stateTitle}>Gagal memuat</Text>
          <Text style={styles.stateText}>{error}</Text>
          <PrimaryButton title="Coba Lagi" onPress={() => void load()} />
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={visibleTasks}
          keyExtractor={(task) => task.id}
          renderItem={({ item }) => <TaskCard task={item} onPress={openTask} />}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load('refresh')}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Text style={styles.stateTitle}>Tidak ada yang cocok</Text>
              <Text style={styles.stateText}>
                Coba kata lain, atau ubah pilihan di atas.
              </Text>
              <SecondaryButton title="Hapus Pilihan" onPress={resetFilters} />
            </View>
          }
        />
      )}
      <AdBanner />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
    gap: Spacing.two,
  },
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
  heroCard: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 20,
    padding: Spacing.four,
    gap: 10,
  },
  heroPressed: {
    opacity: 0.8,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  heroAdvertiser: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  heroBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  heroReward: {
    ...typography.display,
    fontSize: 28,
    lineHeight: 34,
    color: colors.primary,
  },
  heroCta: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.primary,
  },
  searchBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  searchBoxFocused: {
    borderColor: colors.primary,
  },
  searchInput: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    paddingVertical: 12,
  },
  filterSection: {
    gap: 6,
  },
  filterRow: {
    gap: 8,
    paddingRight: Spacing.three,
  },
  count: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: Spacing.four,
  },
  separator: {
    height: 12,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: Spacing.two,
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
});
