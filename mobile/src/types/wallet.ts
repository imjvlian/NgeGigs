/** Tipe domain wallet & payout — mengikuti docs/api-contract.md. */

export interface WalletSummary {
  currency: 'IDR';
  /** Saldo yang bisa ditarik sekarang. */
  availableBalance: number;
  /** Dana CPA yang masih dalam masa hold/review (24–72 jam). */
  pendingHoldBalance: number;
  /** Dana advertiser yang terikat escrow untuk task aktif. */
  escrowLockedBalance: number;
  /** Penarikan minimum dalam Rupiah. */
  minWithdrawAmount: number;
}

export type WithdrawalStatus = 'pending' | 'processing' | 'settled' | 'failed';

export interface Withdrawal {
  id: string;
  amount: number;
  status: WithdrawalStatus;
  destinationLabel?: string;
  createdAt: string;
  settledAt?: string;
}

export type WalletTransactionType =
  | 'topup'
  | 'escrow_lock'
  | 'escrow_release'
  | 'hold_release'
  | 'withdraw'
  | 'refund';

export interface WalletTransaction {
  id: string;
  type: WalletTransactionType;
  /** Positif = dana masuk, negatif = dana keluar. */
  amount: number;
  label: string;
  createdAt: string;
}

export interface WithdrawRequestInput {
  amount: number;
  destinationLabel?: string;
}
