import * as Crypto from 'expo-crypto';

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

import { ApiError } from './errors';
import { mockTasks, mockTransactions, mockWallet, mockWithdrawals } from './mock-data';
import type { ClaimOptions, NgeGigRepository, WithdrawOptions } from './repository';

const MOCK_LATENCY_MS = 250;
const MAX_MOCK_UPLOAD_BYTES = 10 * 1024 * 1024;

function delay(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, MOCK_LATENCY_MS);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new ApiError(0, 'ABORTED', 'Permintaan dibatalkan.'));
      },
      { once: true },
    );
  });
}

/**
 * Repository in-memory untuk mock-first. Perilaku bisnis kunci ditiru:
 * claim mengurangi slot & dedupe via Idempotency-Key, submit mengubah status,
 * withdraw memvalidasi minimum & saldo. State reset saat app restart.
 */
export class MockRepository implements NgeGigRepository {
  private tasks: TaskItem[] = mockTasks.map((task) => ({ ...task }));
  private wallet: WalletSummary = { ...mockWallet };
  private withdrawals: Withdrawal[] = mockWithdrawals.map((item) => ({ ...item }));
  private transactions: WalletTransaction[] = mockTransactions.map((item) => ({ ...item }));
  private submissions: Submission[] = [];
  private readonly claimsByIdempotencyKey = new Map<string, ClaimResult>();
  private readonly withdrawalsByIdempotencyKey = new Map<string, Withdrawal>();

  async listTasks(filter: TaskListFilter = {}, signal?: AbortSignal): Promise<TaskItem[]> {
    await delay(signal);
    const query = filter.query?.trim().toLowerCase();
    return this.tasks
      .filter((task) => {
        if (filter.type && task.type !== filter.type) return false;
        if (query && !`${task.title} ${task.description}`.toLowerCase().includes(query)) {
          return false;
        }
        if (filter.minReward !== undefined && task.rewardAmount < filter.minReward) return false;
        if (
          filter.holdHours !== undefined &&
          filter.holdHours !== null &&
          task.holdHours !== filter.holdHours
        ) {
          return false;
        }
        if (
          filter.availability &&
          filter.availability !== 'all' &&
          task.availability !== filter.availability
        ) {
          return false;
        }
        return true;
      })
      .map((task) => ({ ...task }));
  }

  async getTask(id: string, signal?: AbortSignal): Promise<TaskItem | null> {
    await delay(signal);
    const task = this.tasks.find((item) => item.id === id);
    return task ? { ...task } : null;
  }

  async claimTask(taskId: string, options: ClaimOptions = {}): Promise<ClaimResult> {
    await delay(options.signal);
    const key = options.idempotencyKey;
    if (key) {
      const existing = this.claimsByIdempotencyKey.get(key);
      if (existing) return { ...existing };
    }

    const task = this.tasks.find((item) => item.id === taskId);
    if (!task) throw new ApiError(404, 'TASK_NOT_FOUND', 'Pekerjaan tidak ditemukan.');
    if (task.availability !== 'open') {
      throw new ApiError(409, 'TASK_NOT_AVAILABLE', 'Slot sudah penuh atau ditutup.');
    }

    // LOWONGAN tidak punya batas slot — klaim tidak mengurangi kuota.
    if (task.type !== 'LOWONGAN' && task.totalSlots !== null) {
      task.claimedCount += 1;
      if (task.claimedCount >= task.totalSlots) task.availability = 'full';
    }

    const result: ClaimResult = {
      claimId: `mock-claim-${Crypto.randomUUID()}`,
      taskId: task.id,
      status: task.type === 'LOWONGAN' ? 'applied' : 'claimed',
      claimedAt: new Date().toISOString(),
    };
    if (key) this.claimsByIdempotencyKey.set(key, result);
    return { ...result };
  }

  async presignUpload(input: PresignUploadInput): Promise<PresignUploadResult> {
    await delay();
    if (input.fileSizeBytes > MAX_MOCK_UPLOAD_BYTES) {
      throw new ApiError(422, 'FILE_TOO_LARGE', 'Foto terlalu besar.');
    }
    const objectKey = `proofs/${input.taskId}/${Crypto.randomUUID()}.jpg`;
    return {
      uploadUrl: `https://mock-storage.ngegig.local/${objectKey}?signature=mock`,
      objectKey,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    };
  }

  async submitProof(
    taskId: string,
    input: SubmitProofInput,
    options: ClaimOptions = {},
  ): Promise<Submission> {
    await delay(options.signal);
    const task = this.tasks.find((item) => item.id === taskId);
    if (!task) throw new ApiError(404, 'TASK_NOT_FOUND', 'Pekerjaan tidak ditemukan.');

    const now = new Date().toISOString();
    const submission: Submission = {
      id: `mock-sub-${Crypto.randomUUID()}`,
      taskId,
      status: task.type === 'LOWONGAN' ? 'applied' : 'under_review',
      proofObjectKey: input.proofObjectKey,
      proofUrl: input.proofUrl,
      proofFileSizeBytes: input.proofFileSizeBytes,
      note: input.note,
      createdAt: now,
      submittedAt: now,
    };
    this.submissions.unshift(submission);
    return { ...submission };
  }

  async createCampaign(input: CreateCampaignInput): Promise<TaskItem> {
    await delay();
    const task: TaskItem = {
      id: `campaign-${Crypto.randomUUID()}`,
      type: input.type,
      title: input.title,
      description: input.description,
      instructions: input.instructions,
      advertiserName: 'Kamu (Advertiser)',
      rewardAmount: input.rewardAmount,
      currency: 'IDR',
      holdHours: input.holdHours,
      requiresProof: input.requiresProof,
      totalSlots: input.totalSlots,
      claimedCount: 0,
      availability: 'open',
      isSponsored: input.isSponsored ?? false,
      createdAt: new Date().toISOString(),
    };
    this.tasks.unshift(task);
    // Mock escrow: total budget terikat di escrowLockedBalance.
    this.wallet = {
      ...this.wallet,
      escrowLockedBalance:
        this.wallet.escrowLockedBalance + input.rewardAmount * input.totalSlots,
    };
    return { ...task };
  }

  async getWallet(signal?: AbortSignal): Promise<WalletSummary> {
    await delay(signal);
    return { ...this.wallet };
  }

  async listWithdrawals(signal?: AbortSignal): Promise<Withdrawal[]> {
    await delay(signal);
    return this.withdrawals.map((item) => ({ ...item }));
  }

  async listTransactions(signal?: AbortSignal): Promise<WalletTransaction[]> {
    await delay(signal);
    return this.transactions.map((item) => ({ ...item }));
  }

  async requestWithdrawal(
    input: WithdrawRequestInput,
    options: WithdrawOptions = {},
  ): Promise<Withdrawal> {
    await delay(options.signal);
    const key = options.idempotencyKey;
    if (key) {
      const existing = this.withdrawalsByIdempotencyKey.get(key);
      if (existing) return { ...existing };
    }

    if (input.amount < this.wallet.minWithdrawAmount) {
      throw new ApiError(
        422,
        'MIN_WITHDRAW_AMOUNT',
        `Tarik paling sedikit Rp${this.wallet.minWithdrawAmount.toLocaleString('id-ID')}.`,
      );
    }
    if (input.amount > this.wallet.availableBalance) {
      throw new ApiError(422, 'INSUFFICIENT_BALANCE', 'Uang kamu kurang.');
    }

    const withdrawal: Withdrawal = {
      id: `mock-wd-${Crypto.randomUUID()}`,
      amount: input.amount,
      status: 'pending',
      destinationLabel: input.destinationLabel,
      createdAt: new Date().toISOString(),
    };
    this.withdrawals.unshift(withdrawal);
    this.wallet = {
      ...this.wallet,
      availableBalance: this.wallet.availableBalance - input.amount,
    };
    this.transactions.unshift({
      id: `mock-tx-${Crypto.randomUUID()}`,
      type: 'withdraw',
      amount: -input.amount,
      label: 'Penarikan diajukan',
      createdAt: withdrawal.createdAt,
    });
    if (key) this.withdrawalsByIdempotencyKey.set(key, withdrawal);
    return { ...withdrawal };
  }
}
