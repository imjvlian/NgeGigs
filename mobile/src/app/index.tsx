import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { mockTasks } from '@/api/mock-data';
import { Badge, Chip, PrimaryButton, Screen, TaskCard } from '@/components';
import { colors, typography } from '@/theme';

/**
 * Placeholder Step 3: memamerkan komponen brand (Badge, Chip, TaskCard,
 * PrimaryButton) dengan data mock. Feed sungguhan menggantikan ini di Step 4.
 */
const CHIP_LABELS = ['Semua', 'Lowongan', 'Micro-Gig', 'Task Iklan'];

export default function HomeScreen() {
  const [selectedChip, setSelectedChip] = useState(0);

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <Text style={styles.brand}>NgeGig</Text>
      <Text style={styles.subtitle}>
        Step 3 — komponen UI brand. Feed interaktif menyusul di Step 4.
      </Text>

      <View style={styles.row}>
        <Badge label="Step 3" variant="primary" />
        <Badge label="Hold 48 jam" variant="warning" />
        <Badge label="Penuh" variant="danger" />
        <Badge label="Netral" variant="neutral" />
      </View>

      <View style={styles.row}>
        {CHIP_LABELS.map((label, index) => (
          <Chip
            key={label}
            label={label}
            selected={selectedChip === index}
            onPress={() => setSelectedChip(index)}
          />
        ))}
      </View>

      {mockTasks.slice(0, 3).map((task) => (
        <TaskCard key={task.id} task={task} onPress={() => undefined} />
      ))}

      <PrimaryButton title="Contoh CTA" onPress={() => undefined} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
  },
  brand: {
    ...typography.display,
    color: colors.primary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
