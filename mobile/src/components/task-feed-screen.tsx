import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { apiConfig, repository } from '@/api';
import { isApiError } from '@/api/errors';
import { Spacing } from '@/constants/theme';
import { colors, typography } from '@/theme';
import type { TaskItem, TaskType } from '@/types';

import { Badge } from './badge';
import { Chip } from './chip';
import { PrimaryButton, SecondaryButton } from './primary-button';
import { Screen } from './screen';
import { TaskCard } from './task-card';

type AvailabilityFilter = 'all' | 'open' | 'full';

const AVAILABILITY_OPTIONS: { label: string; value: AvailabilityFilter }[] = [
  { label: 'Semua', value: 'all' },
  { label: 'Tersedia', value: 'open' },
  { label: 'Penuh', value: 'full' },
];

const REWARD_OPTIONS: { label: string; value: number }[] = [
  { label: 'Reward berapa pun', value: 0 },
  { label: '≥ Rp10rb', value: 10_000 },
  { label: '≥ Rp25rb', value: 25_000 },
  { label: '≥ Rp50rb', value: 50_000 },
];

const HOLD_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'Hold berapa pun', value: null },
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
}

/**
 * Layar feed satu tab (Lowongan / Micro-Gig / Task Iklan).
 * Header, pencarian, filter, dan daftar dipasang di sini;
 * tiap route tab hanya memberi konfigurasi tipenya.
 */
export function TaskFeedScreen({
  taskType,
  title,
  subtitle,
  showRewardFilter = false,
  showHoldFilter = false,
}: TaskFeedScreenProps) {
  const [query, setQuery] = useState('');
  const [availability, setAvailability] = useState<AvailabilityFilter>('all');
  const [minReward, setMinReward] = useState(0);
  const [holdHours, setHoldHours] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);

  const [tasks, setTasks] = useState<TaskItem[]>([]);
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

  /** Dipakai tombol retry/refresh (event handler). */
  const load = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (mode === 'refresh') setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        setTasks(await repository.listTasks(buildFilter()));
      } catch (err) {
        setError(isApiError(err) ? err.message : 'Gagal memuat daftar task.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [buildFilter],
  );

  // Fetch saat filter berubah: state hanya diperbarui dari callback async
  // (hasil sebelumnya tetap tampil selama refetch, tanpa spinner berkedip).
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      repository
        .listTasks(buildFilter(), controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          setTasks(result);
          setError(null);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          setError(isApiError(err) ? err.message : 'Gagal memuat daftar task.');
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

  return (
    <Screen contentContainerStyle={styles.screenContent}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Text style={styles.eyebrow}>NGEGIG</Text>
          <Badge label={apiConfig.useMock ? 'DEMO' : 'LIVE'} variant="outline" />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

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
        <Text style={styles.count}>{tasks.length} task ditemukan</Text>
      ) : null}

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.stateText}>Memuat task…</Text>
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
          data={tasks}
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
              <Text style={styles.stateTitle}>Tidak ada hasil</Text>
              <Text style={styles.stateText}>
                Coba longgarkan kata kunci atau filter yang dipilih.
              </Text>
              <SecondaryButton title="Atur Ulang Filter" onPress={resetFilters} />
            </View>
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
    gap: Spacing.three,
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
