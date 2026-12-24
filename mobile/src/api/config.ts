/**
 * Konfigurasi API. `BASE_URL` di brief dipetakan ke EXPO_PUBLIC_API_URL
 * karena hanya variabel berprefix `EXPO_PUBLIC_` yang terekspos ke client.
 * Referensi harus dot-notation statis agar di-inline oleh Expo/Metro.
 */

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000').replace(
  /\/+$/,
  '');

/** Mock-first: default true sampai backend eksternal siap (Step 9). */
const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK !== 'false';

export const apiConfig = {
  baseUrl: BASE_URL,
  /** Semua endpoint bisnis berada di bawah prefix /api/v1. */
  apiBaseUrl: `${BASE_URL}/api/v1`,
  useMock: USE_MOCK,
} as const;
