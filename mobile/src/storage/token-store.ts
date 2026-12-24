import { deleteSecureItem, getSecureItem, setSecureItem } from './secure-store';

const ACCESS_TOKEN_KEY = 'ngegig.access_token';
const REFRESH_TOKEN_KEY = 'ngegig.refresh_token';

/**
 * Penyimpanan token auth. Belum ada layar login di MVP mock-first —
 * interceptor membaca dari sini dan kosong = tanpa header Authorization.
 */
export const tokenStore = {
  getAccessToken: () => getSecureItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => getSecureItem(REFRESH_TOKEN_KEY),

  async setAccessToken(token: string | null): Promise<void> {
    if (token) await setSecureItem(ACCESS_TOKEN_KEY, token);
    else await deleteSecureItem(ACCESS_TOKEN_KEY);
  },

  async setRefreshToken(token: string | null): Promise<void> {
    if (token) await setSecureItem(REFRESH_TOKEN_KEY, token);
    else await deleteSecureItem(REFRESH_TOKEN_KEY);
  },

  async setTokens(accessToken: string, refreshToken?: string): Promise<void> {
    await setSecureItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) await setSecureItem(REFRESH_TOKEN_KEY, refreshToken);
  },

  async clearTokens(): Promise<void> {
    await deleteSecureItem(ACCESS_TOKEN_KEY);
    await deleteSecureItem(REFRESH_TOKEN_KEY);
  },
};
