import * as Crypto from 'expo-crypto';

import type {
  OtpRequestInput,
  OtpRequestResult,
  OtpVerifyInput,
  OtpVerifyResult,
  User,
  UserRole,
} from '@/types';

import { ApiError } from './errors';
import type { AuthRepository } from './auth-repository';

const MOCK_LATENCY_MS = 600;

/**
 * Repository auth mock-first. Simulasi permintaan dan verifikasi OTP tanpa
 * backend. Kode OTP yang valid di mock adalah `123456` untuk setiap nomor HP.
 * State (user, tokens) disimpan di memori dan hilang saat app restart.
 */
export class MockAuthRepository implements AuthRepository {
  private tokens: { accessToken: string; refreshToken: string } | null = null;
  private currentUser: User | null = null;

  private delay(signal?: AbortSignal): Promise<void> {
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

  private maskPhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 4) return phone;
    const visible = digits.slice(-4);
    return '*'.repeat(digits.length - 4) + visible;
  }

  async requestOtp(input: OtpRequestInput): Promise<OtpRequestResult> {
    await this.delay();
    // Validasi sederhana: nomor HP Indonesia diawali 08 atau +628
    const digits = input.phone.replace(/\D/g, '');
    if (!digits.startsWith('08') && !digits.startsWith('628')) {
      throw new ApiError(
        422,
        'INVALID_PHONE',
        'Nomor HP Indonesia harus diawali 08 atau +628.',
      );
    }
    return {
      phone: input.phone,
      maskedPhone: this.maskPhone(input.phone),
      expiresInSeconds: 120,
    };
  }

  async verifyOtp(input: OtpVerifyInput): Promise<OtpVerifyResult> {
    await this.delay();
    // Kode OTP mock selalu 123456
    if (input.code !== '123456') {
      throw new ApiError(401, 'INVALID_OTP', 'Kode OTP salah. Coba lagi ya.');
    }

    const digits = input.phone.replace(/\D/g, '');
    const normalizedPhone = digits.startsWith('628') ? `0${digits.slice(2)}` : digits;

    const role: UserRole = 'pencari';
    const user: User = {
      id: `user-${Crypto.randomUUID()}`,
      phone: normalizedPhone,
      role,
      name: undefined,
      createdAt: new Date().toISOString(),
    };

    const tokens: { accessToken: string; refreshToken: string } = {
      accessToken: `mock-access-${Crypto.randomUUID()}`,
      refreshToken: `mock-refresh-${Crypto.randomUUID()}`,
    };

    this.currentUser = user;
    this.tokens = tokens;

    return {
      user,
      tokens,
    };
  }

  logout(): void {
    this.currentUser = null;
    this.tokens = null;
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  getTokens(): { accessToken: string; refreshToken: string } | null {
    return this.tokens;
  }
}
