import type {
  OtpRequestInput,
  OtpRequestResult,
  OtpVerifyInput,
  OtpVerifyResult,
} from '@/types';

import { apiRequest } from './client';
import type { AuthRepository } from './auth-repository';

/** Implementasi auth repository terhadap backend eksternal via BASE_URL. */
export class HttpAuthRepository implements AuthRepository {
  requestOtp(input: OtpRequestInput): Promise<OtpRequestResult> {
    return apiRequest<OtpRequestResult>('/auth/otp/request', {
      method: 'POST',
      body: input,
    });
  }

  verifyOtp(input: OtpVerifyInput): Promise<OtpVerifyResult> {
    return apiRequest<OtpVerifyResult>('/auth/otp/verify', {
      method: 'POST',
      body: input,
    });
  }

  logout(): void {
    // Logout di sisi klien: token dihapus dari SecureStore oleh auth store.
    // Backend dapat diinformasikan melalui POST /auth/logout jika diperlukan.
  }
}
