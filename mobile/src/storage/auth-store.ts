import {
  deleteSecureItem,
  getSecureItem,
  setSecureItem,
} from './secure-store';

import type { AuthTokens, User } from '@/types';

const USER_KEY = 'ngegig.auth.user';
const TOKENS_KEY = 'ngegig.auth.tokens';

/**
 * Penyimpanan sesi auth: user dan tokens (access + refresh).
 * Tersimpan di SecureStore (Android/iOS) dengan fallback in-memory (web).
 */
export const authStore = {
  async getUser(): Promise<User | null> {
    const raw = await getSecureItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  },

  async getTokens(): Promise<AuthTokens | null> {
    const raw = await getSecureItem(TOKENS_KEY);
    return raw ? (JSON.parse(raw) as AuthTokens) : null;
  },

  async getAccessToken(): Promise<string | null> {
    const tokens = await this.getTokens();
    return tokens?.accessToken ?? null;
  },

  async setSession(user: User, tokens: AuthTokens): Promise<void> {
    await setSecureItem(USER_KEY, JSON.stringify(user));
    await setSecureItem(TOKENS_KEY, JSON.stringify(tokens));
  },

  async clearSession(): Promise<void> {
    await deleteSecureItem(USER_KEY);
    await deleteSecureItem(TOKENS_KEY);
  },
};
