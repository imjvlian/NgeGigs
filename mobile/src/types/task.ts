/**
 * Tipe domain task NgeGig — mengikuti kontrak API di docs/api-contract.md.
 * Nilai `type` memakai kode backend (`AD_CPA`), label UI dipetakan di komponen.
 */

export type TaskType = 'LOWONGAN' | 'MICRO_GIG' | 'AD_CPA';

export type TaskAvailability = 'open' | 'full' | 'closed' | 'expired';

export interface TaskItem {
  id: string;
  type: TaskType;
  title: string;
  description: string;
  instructions?: string;
  advertiserName?: string;
  /** Reward/insentif dalam Rupiah (integer). */
  rewardAmount: number;
  currency: 'IDR';
  /**
   * Masa hold dana sebelum masuk saldo tersedia, dalam jam.
   * Wajib terisi untuk AD_CPA (24–72), opsional/null untuk LOWONGAN.
   */
  holdHours: number | null;
  /** Batas waktu review advertiser sebelum auto-approve, dalam jam. */
  reviewWindowHours?: number;
  /**
   * Total slot yang tersedia. `null` berarti tidak terbatas (LOWONGAN).
   * Diisi untuk MICRO_GIG dan AD_CPA.
   */
  totalSlots: number | null;
  claimedCount: number;
  requiresProof: boolean;
  availability: TaskAvailability;
  /**
   * Batas waktu lamaran (LOWONGAN). Format ISO string.
   */
  applicationDeadline?: string;
  /**
   * Keterampilan yang dibutuhkan, untuk pencocokan dengan CV (LOWONGAN).
   */
  skills?: string[];
  /**
   * Task sponsored (dibayar advertiser untuk prioritas di feed).
   * `true` = task ini dipromosikan, tampil di atas dengan badge PRIORITAS.
   */
  isSponsored?: boolean;
  createdAt: string;
  expiresAt?: string;
}

export interface TaskListFilter {
  type?: TaskType;
  query?: string;
  /** Reward minimum dalam Rupiah. */
  minReward?: number;
  /** Durasi hold pasti (jam), mis. 24 | 48 | 72. */
  holdHours?: number | null;
  availability?: TaskAvailability | 'all';
}

export type ClaimStatus = 'claimed' | 'applied';

export interface ClaimResult {
  claimId: string;
  taskId: string;
  status: ClaimStatus;
  claimedAt: string;
}

export type SubmissionStatus =
  | 'claimed'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'in_hold'
  | 'settled'
  | 'rejected'
  | 'applied';

export interface Submission {
  id: string;
  taskId: string;
  status: SubmissionStatus;
  proofObjectKey?: string;
  proofUrl?: string;
  proofFileSizeBytes?: number;
  note?: string;
  createdAt: string;
  submittedAt?: string;
}

export interface SubmitProofInput {
  proofObjectKey: string;
  proofUrl?: string;
  proofFileSizeBytes?: number;
  note?: string;
}

export interface PresignUploadInput {
  taskId: string;
  contentType: string;
  fileSizeBytes: number;
  fileName?: string;
}

export interface PresignUploadResult {
  uploadUrl: string;
  objectKey: string;
  expiresAt: string;
}

export interface CreateCampaignInput {
  type: Exclude<TaskType, 'LOWONGAN'>;
  title: string;
  description: string;
  instructions?: string;
  rewardAmount: number;
  totalSlots: number;
  holdHours: number;
  requiresProof: boolean;
  /**
   * Jika true, task ini dipromosikan (sponsored) dan tampil di atas feed
   * dengan badge PRIORITAS. Pemberi kerja bayar untuk prioritas ini.
   */
  isSponsored?: boolean;
}
