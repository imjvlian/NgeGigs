import type {
  ClaimResult,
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

import { apiRequest } from './client';
import type { ClaimOptions, NgeGigRepository, WithdrawOptions } from './repository';

function buildTaskQuery(filter: TaskListFilter): string {
  const params = new URLSearchParams();
  if (filter.type) params.set('type', filter.type);
  if (filter.query) params.set('q', filter.query);
  if (filter.minReward !== undefined) params.set('minReward', String(filter.minReward));
  if (filter.holdHours !== undefined && filter.holdHours !== null) {
    params.set('holdHours', String(filter.holdHours));
  }
  if (filter.availability && filter.availability !== 'all') {
    params.set('status', filter.availability);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

/** Implementasi repository terhadap backend eksternal via BASE_URL (`/api/v1`). */
export class HttpRepository implements NgeGigRepository {
  listTasks(filter: TaskListFilter = {}, signal?: AbortSignal): Promise<TaskItem[]> {
    return apiRequest<TaskItem[]>(`/tasks${buildTaskQuery(filter)}`, { signal });
  }

  getTask(id: string, signal?: AbortSignal): Promise<TaskItem | null> {
    return apiRequest<TaskItem | null>(`/tasks/${encodeURIComponent(id)}`, { signal });
  }

  claimTask(taskId: string, options: ClaimOptions = {}): Promise<ClaimResult> {
    return apiRequest<ClaimResult>(`/tasks/${encodeURIComponent(taskId)}/claim`, {
      method: 'POST',
      body: {},
      idempotent: true,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
    });
  }

  presignUpload(input: PresignUploadInput): Promise<PresignUploadResult> {
    return apiRequest<PresignUploadResult>('/uploads/presign', {
      method: 'POST',
      body: input,
    });
  }

  submitProof(
    taskId: string,
    input: SubmitProofInput,
    options: ClaimOptions = {},
  ): Promise<Submission> {
    return apiRequest<Submission>(`/tasks/${encodeURIComponent(taskId)}/submit`, {
      method: 'POST',
      body: input,
      idempotent: true,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
    });
  }

  createCampaign(input: Parameters<NgeGigRepository['createCampaign']>[0]) {
    return apiRequest<TaskItem>('/tasks', { method: 'POST', body: input });
  }

  getWallet(signal?: AbortSignal): Promise<WalletSummary> {
    return apiRequest<WalletSummary>('/wallet', { signal });
  }

  listWithdrawals(signal?: AbortSignal): Promise<Withdrawal[]> {
    return apiRequest<Withdrawal[]>('/wallet/withdrawals', { signal });
  }

  listTransactions(signal?: AbortSignal): Promise<WalletTransaction[]> {
    return apiRequest<WalletTransaction[]>('/wallet/transactions', { signal });
  }

  requestWithdrawal(
    input: WithdrawRequestInput,
    options: WithdrawOptions = {},
  ): Promise<Withdrawal> {
    return apiRequest<Withdrawal>('/wallet/withdraw', {
      method: 'POST',
      body: input,
      idempotent: true,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
    });
  }
}
