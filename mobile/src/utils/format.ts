import type { TaskAvailability, TaskItem, TaskType } from '@/types';

/** Format Rupiah integer dengan pemisah ribuan ".": 15000 -> "Rp15.000". */
export function formatIDR(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  const grouped = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${amount < 0 ? '-' : ''}Rp${grouped}`;
}

export function formatHoldHours(holdHours: number | null): string {
  if (holdHours === null) return 'Tanpa masa tunggu';
  return `Tunggu ${holdHours} jam`;
}

/** Sisa slot. `null` berarti tidak terbatas (LOWONGAN). */
export function remainingSlots(task: Pick<TaskItem, 'totalSlots' | 'claimedCount'>): number | null {
  if (task.totalSlots === null) return null;
  return Math.max(task.totalSlots - task.claimedCount, 0);
}

export function taskTypeLabel(type: TaskType): string {
  switch (type) {
    case 'LOWONGAN':
      return 'Lowongan';
    case 'MICRO_GIG':
      return 'Gig';
    case 'AD_CPA':
      return 'Cuan Cepet';
  }
}

const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

/** ISO string -> tanggal Indonesia ringkas: "22 Des 2026". */
export function formatDateID(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.getDate()} ${MONTHS_ID[date.getMonth()]} ${date.getFullYear()}`;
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
