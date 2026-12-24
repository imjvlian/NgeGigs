import mongoose from 'mongoose';

import { env } from './env';

export type DbStatus = 'connected' | 'disconnected';

export function getDbStatus(): DbStatus {
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}

/**
 * Koneksi MongoDB bersifat non-fatal saat scaffold/developement:
 * server tetap menyala (endpoint /health melaporkan status DB)
 * agar bisa jalan tanpa Docker. Di production kegagalan koneksi
 * akan terlihat dari status "disconnected" pada health check.
 */
export async function connectDatabase(): Promise<boolean> {
  try {
    await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
    // eslint-disable-next-line no-console
    console.log(`MongoDB connected: ${mongoose.connection.name}`);
    return true;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn(
      'MongoDB tidak terhubung (jalankan `docker compose up -d`). Server tetap berjalan untuk health check.',
      error instanceof Error ? error.message : error,
    );
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
