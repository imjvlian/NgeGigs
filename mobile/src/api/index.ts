import { apiConfig } from './config';
import { HttpRepository } from './http-repository';
import { MockRepository } from './mock-repository';
import type { NgeGigRepository } from './repository';

export * from './client';
export * from './config';
export * from './errors';
export * from './http-repository';
export * from './mock-repository';
export * from './repository';

export const mockRepository = new MockRepository();
export const httpRepository = new HttpRepository();

/** Repository aktif: mock-first sampai `EXPO_PUBLIC_USE_MOCK=false`. */
export const repository: NgeGigRepository = apiConfig.useMock
  ? mockRepository
  : httpRepository;
