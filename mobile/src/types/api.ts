/**
 * Envelope respons API (disepakati di docs/api-contract.md):
 * sukses  -> { success: true,  data: T }
 * gagal   -> { success: false, error: { code, message } }
 */

export type ApiEnvelope<T> =
  | { success: true; data: T }
  | { success: false; error: ApiErrorBody };

export interface ApiErrorBody {
  code: string;
  message: string;
}
