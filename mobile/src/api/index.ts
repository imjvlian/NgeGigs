import { apiConfig } from './config';
import { HttpAuthRepository } from './http-auth-repository';
import { HttpRepository } from './http-repository';
import { MockAuthRepository } from './mock-auth-repository';
import { MockRepository } from './mock-repository';
import type { AuthRepository } from './auth-repository';
import type { NgeGigRepository } from './repository';

export * from './auth-repository';
export * from './client';
export * from './config';
export * from './errors';
export * from './http-auth-repository';
export * from './http-repository';
export * from './mock-auth-repository';
export * from './mock-repository';
export * from './repository';

export const mockRepository = new MockRepository();
export const httpRepository = new HttpRepository();
export const mockAuthRepository = new MockAuthRepository();
export const httpAuthRepository = new HttpAuthRepository();

/** Repository aktif: mock-first sampai `EXPO_PUBLIC_USE_MOCK=false`. */
export const repository: NgeGigRepository = apiConfig.useMock
  ? mockRepository
  : httpRepository;

/** Auth repository aktif: mock-first sampai `EXPO_PUBLIC_USE_MOCK=false`. */
export const authRepository: AuthRepository = apiConfig.useMock
  ? mockAuthRepository
  : httpAuthRepository;
