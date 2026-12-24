import * as SecureStore from 'expo-secure-store';

/**
 * Wrapper SecureStore dengan fallback in-memory.
 * SecureStore hanya tersedia di Android/iOS/tvOS — di web (dev/preview)
 * nilai disimpan di memori sesi saja agar UI tetap bisa jalan.
 */

const memoryFallback = new Map<string, string>();
let availability: boolean | null = null;

async function isSecureStoreAvailable(): Promise<boolean> {
  if (availability !== null) return availability;
  try {
    availability = await SecureStore.isAvailableAsync();
  } catch {
    availability = false;
  }
  return availability;
}

export async function getSecureItem(key: string): Promise<string | null> {
  if (await isSecureStoreAvailable()) {
    return SecureStore.getItemAsync(key);
  }
  return memoryFallback.get(key) ?? null;
}

export async function setSecureItem(key: string, value: string): Promise<void> {
  if (await isSecureStoreAvailable()) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  memoryFallback.set(key, value);
}

export async function deleteSecureItem(key: string): Promise<void> {
  if (await isSecureStoreAvailable()) {
    await SecureStore.deleteItemAsync(key);
    return;
  }
  memoryFallback.delete(key);
}
