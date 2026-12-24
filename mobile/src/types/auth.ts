/**
 * Tipe domain autentikasi NgeGig.
 * Autentikasi pakai nomor HP + OTP. Tidak ada sandi di MVP.
 */

export type UserRole = 'pencari' | 'pemberi_kerja';

export interface User {
  id: string;
  phone: string;
  role: UserRole;
  name?: string;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface OtpRequestInput {
  phone: string;
  role?: UserRole;
}

export interface OtpRequestResult {
  phone: string;
  maskedPhone: string;
  expiresInSeconds: number;
}

export interface OtpVerifyInput {
  phone: string;
  code: string;
}

export interface OtpVerifyResult {
  user: User;
  tokens: AuthTokens;
}

export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
}
