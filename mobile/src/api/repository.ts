import type {
  ClaimResult,
  CreateCampaignInput,
  PresignUploadInput,
  PresignUploadResult,
  Submission,
  SubmitProofInput,
  TaskItem,
  TaskListFilter,
  WalletSummary,
  WalletTransaction,
  Withdrawal,
  WithdrawRequestInput,
} from '@/types';

export interface ClaimOptions {
  /** Key yang sama wajib dipakai ulang saat retry agar tidak double-claim. */
  idempotencyKey?: string;
  signal?: AbortSignal;
}

export interface WithdrawOptions {
  idempotencyKey?: string;
  signal?: AbortSignal;
}

/**
 * Kontrak data yang dipakai UI. Implementasi mock (in-memory) dan HTTP
 * (backend eksternal) harus memenuhi interface ini secara identik.
 */
export interface NgeGigRepository {
  listTasks(filter?: TaskListFilter, signal?: AbortSignal): Promise<TaskItem[]>;
  getTask(id: string, signal?: AbortSignal): Promise<TaskItem | null>;
  claimTask(taskId: string, options?: ClaimOptions): Promise<ClaimResult>;
  presignUpload(input: PresignUploadInput): Promise<PresignUploadResult>;
  submitProof(
    taskId: string,
    input: SubmitProofInput,
    options?: ClaimOptions,
  ): Promise<Submission>;
  createCampaign(input: CreateCampaignInput): Promise<TaskItem>;
  getWallet(signal?: AbortSignal): Promise<WalletSummary>;
  listWithdrawals(signal?: AbortSignal): Promise<Withdrawal[]>;
  listTransactions(signal?: AbortSignal): Promise<WalletTransaction[]>;
  requestWithdrawal(
    input: WithdrawRequestInput,
    options?: WithdrawOptions,
  ): Promise<Withdrawal>;
}
