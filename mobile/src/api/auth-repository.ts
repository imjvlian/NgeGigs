import type {
  OtpRequestInput,
  OtpRequestResult,
  OtpVerifyInput,
  OtpVerifyResult,
} from '@/types';

/**
 * Kontrak autentikasi OTP.
 * Implementasi mock (tanpa backend) dan HTTP (backend asli) harus memenuhi
 * interface ini secara identik.
 */
export interface AuthRepository {
  requestOtp(input: OtpRequestInput): Promise<OtpRequestResult>;
  verifyOtp(input: OtpVerifyInput): Promise<OtpVerifyResult>;
  logout(): void;
}
