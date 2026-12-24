import * as Crypto from 'expo-crypto';

import { getSecureItem, setSecureItem } from './secure-store';

const FINGERPRINT_KEY = 'ngegig.device_fingerprint';

let cached: Promise<string> | null = null;

/**
 * Fingerprint device persisten: UUID acak yang dibuat sekali lalu disimpan
 * di SecureStore. Dikirim sebagai header `X-Device-Fingerprint` untuk
 * dedupe claim & mitigasi abuse (satu device tidak claim berkali-kali).
 */
export function getDeviceFingerprint(): Promise<string> {
  if (!cached) {
    cached = (async () => {
      const existing = await getSecureItem(FINGERPRINT_KEY);
      if (existing) return existing;
      const created = Crypto.randomUUID();
      await setSecureItem(FINGERPRINT_KEY, created);
      return created;
    })();
  }
  return cached;
}
