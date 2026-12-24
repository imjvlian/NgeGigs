import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '@/theme';
import type { TaskItem, TaskType } from '@/types';
import { availabilityLabel, formatHoldHours, formatIDR, remainingSlots, taskTypeLabel } from '@/utils/format';

import { Badge, type BadgeVariant } from './badge';

const typeBadgeVariant: Record<TaskType, BadgeVariant> = {
  LOWONGAN: 'neutral',
  MICRO_GIG: 'outline',
  AD_CPA: 'primary',
};

export interface TaskCardProps {
  task: TaskItem;
  onPress?: (task: TaskItem) => void;
}

export function TaskCard({ task, onPress }: TaskCardProps) {
  const remaining = remainingSlots(task);
  const isUnlimited = remaining === null;
  const isFull = task.availability !== 'open';
  const lowStock = !isFull && !isUnlimited && remaining !== null && remaining <= 10;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${task.title}, ${taskTypeLabel(task.type)}, reward ${formatIDR(task.rewardAmount)}`}
      disabled={!onPress}
      onPress={() => onPress?.(task)}
      style={({ pressed }) => [styles.card, pressed && onPress ? styles.pressed : null]}>
      <View style={styles.topRow}>
        <Badge label={taskTypeLabel(task.type)} variant={typeBadgeVariant[task.type]} />
        {task.isSponsored ? (
          <Badge label="PRIORITAS" variant="primary" />
        ) : null}
        {isFull && !isUnlimited ? (
          <Badge label={availabilityLabel(task.availability)} variant="danger" />
        ) : null}
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {task.title}
      </Text>

      {task.advertiserName ? (
        <Text style={styles.advertiser} numberOfLines={1}>
          {task.advertiserName}
        </Text>
      ) : null}

      <Text style={styles.description} numberOfLines={2}>
        {task.description}
      </Text>

      <View style={styles.metaRow}>
        <Text style={styles.reward}>{formatIDR(task.rewardAmount)}</Text>
        {task.holdHours !== null ? <Badge label={formatHoldHours(task.holdHours)} variant="neutral" /> : null}
        {task.requiresProof ? <Badge label="Perlu bukti foto" variant="outline" /> : null}
      </View>

      {!isUnlimited && (
        <Text style={[styles.slots, lowStock ? styles.slotsWarning : null]}>
          {isFull ? availabilityLabel(task.availability) : `${remaining} slot lagi`}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  pressed: {
    opacity: 0.75,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  advertiser: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  reward: {
    ...typography.body,
    fontWeight: '800',
    color: colors.primary,
  },
  slots: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  slotsWarning: {
    color: colors.warning,
  },
});
