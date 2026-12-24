import * as Crypto from 'expo-crypto';

import { getDeviceFingerprint } from '@/storage/device-fingerprint';
import { tokenStore } from '@/storage/token-store';
import type { ApiEnvelope } from '@/types/api';

import { apiConfig } from './config';
import { ApiError } from './errors';

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  /**
   * Kunci idempotensi eksplisit dari caller. Untuk retry, caller WAJIB
   * memakai key yang sama agar server bisa dedupe.
   */
  idempotencyKey?: string;
  /** Jika true dan belum ada key, client membuat UUID baru per request. */
  idempotent?: boolean;
  authenticated?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 15_000;

/** Buat idempotency key baru (UUIDv4) — simpan untuk retry request yang sama. */
export function createIdempotencyKey(): string {
  return Crypto.randomUUID();
}

async function buildHeaders(options: ApiRequestOptions): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  };

  if (options.authenticated !== false) {
    const token = await tokenStore.getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const idempotencyKey =
    options.idempotencyKey ?? (options.idempotent ? createIdempotencyKey() : undefined);
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

  headers['X-Device-Fingerprint'] = await getDeviceFingerprint();

  return headers;
}

function parseEnvelope<T>(raw: string, status: number): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as ApiEnvelope<T>;
  } catch {
    throw new ApiError(status, 'PARSE_ERROR', 'Respons server tidak dapat dibaca.');
  }

  if (typeof parsed === 'object' && parsed !== null && 'success' in parsed) {
    const envelope = parsed as ApiEnvelope<T>;
    if (envelope.success) return envelope.data;
    throw new ApiError(
      status,
      envelope.error.code ?? 'API_ERROR',
      envelope.error.message ?? 'Permintaan gagal.',
    );
  }

  if (status >= 200 && status < 300) return parsed as T;
  throw new ApiError(status, 'API_ERROR', 'Permintaan gagal.');
}

/**
 * HTTP client utama. Path relatif terhadap `/api/v1`, mis. `/tasks`.
 * Selalu menyertakan `X-Device-Fingerprint`; token ditambahkan bila ada.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  const onCallerAbort = () => controller.abort();
  options.signal?.addEventListener('abort', onCallerAbort, { once: true });

  try {
    const response = await fetch(`${apiConfig.apiBaseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers: await buildHeaders(options),
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    const raw = await response.text();
    return parseEnvelope<T>(raw, response.status);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (timedOut) {
      throw new ApiError(0, 'TIMEOUT', 'Permintaan ke server melebihi batas waktu.');
    }
    if (options.signal?.aborted) throw error;
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Tidak dapat terhubung ke server. Periksa koneksi internet kamu.',
    );
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', onCallerAbort);
  }
}

/**
 * Upload binary langsung ke object storage (presigned URL, mis. Cloudflare R2).
 * Tanpa header auth/fingerprint — URL sudah ter-sign oleh server.
 */
export async function uploadToPresignedUrl(
  uploadUrl: string,
  contentType: string,
  body: Blob | ArrayBuffer | Uint8Array,
  signal?: AbortSignal,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: body as BodyInit,
      signal,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Upload gagal. Periksa koneksi internet kamu.');
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      'UPLOAD_FAILED',
      `Upload ke storage gagal (${response.status}).`,
    );
  }
}
