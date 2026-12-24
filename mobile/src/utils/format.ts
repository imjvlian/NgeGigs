import type { TaskAvailability, TaskItem, TaskType } from '@/types';

/** Format Rupiah integer dengan pemisah ribuan ".": 15000 -> "Rp15.000". */
export function formatIDR(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  const grouped = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${amount < 0 ? '-' : ''}Rp${grouped}`;
}

export function formatHoldHours(holdHours: number | null): string {
  if (holdHours === null) return 'Tanpa hold';
  return `Hold ${holdHours} jam`;
}

export function remainingSlots(task: Pick<TaskItem, 'totalSlots' | 'claimedCount'>): number {
  return Math.max(task.totalSlots - task.claimedCount, 0);
}

export function taskTypeLabel(type: TaskType): string {
  switch (type) {
    case 'LOWONGAN':
      return 'Lowongan';
    case 'MICRO_GIG':
      return 'Micro-Gig';
    case 'AD_CPA':
      return 'Task Iklan';
  }
}

export function availabilityLabel(availability: TaskAvailability): string {
  switch (availability) {
    case 'open':
      return 'Tersedia';
    case 'full':
      return 'Penuh';
    case 'closed':
      return 'Ditutup';
    case 'expired':
      return 'Berakhir';
  }
}
