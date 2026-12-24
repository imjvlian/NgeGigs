import { File, Paths } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { apiConfig } from '@/api/config';
import { ApiError } from '@/api/errors';

/**
 * Alur bukti pengerjaan: pilih foto (kamera/galeri) -> kompres on-device
 * sampai <= 300 KB -> persist ke document directory agar draft awet ->
 * upload PUT ke presigned URL (R2).
 */

export const PROOF_MAX_BYTES = 300 * 1024;

export interface PreparedProof {
  localUri: string;
  fileSizeBytes: number;
  width: number;
  height: number;
}

export type ProofSource = 'camera' | 'gallery';

const WIDTH_STEPS = [1280, 900, 640];
const QUALITY_STEPS = [0.8, 0.6, 0.45, 0.3];

async function compressUntilTarget(
  sourceUri: string,
  sourceWidth: number,
): Promise<PreparedProof> {
  let smallest: PreparedProof | null = null;

  for (const width of WIDTH_STEPS) {
    const actions =
      sourceWidth > width ? [{ resize: { width } }] : [];
    for (const compress of QUALITY_STEPS) {
      const result = await ImageManipulator.manipulateAsync(sourceUri, actions, {
        compress,
        format: ImageManipulator.SaveFormat.JPEG,
      });
      const prepared: PreparedProof = {
        localUri: result.uri,
        fileSizeBytes: new File(result.uri).size,
        width: result.width,
        height: result.height,
      };
      if (!smallest || prepared.fileSizeBytes < smallest.fileSizeBytes) {
        smallest = prepared;
      }
      if (prepared.fileSizeBytes <= PROOF_MAX_BYTES) return prepared;
    }
    // Coba lebar berikutnya hanya jika kualitas terendah belum cukup kecil.
    if (smallest && smallest.fileSizeBytes <= PROOF_MAX_BYTES) break;
  }

  // Fallback: hasil terkecil yang sempat dibuat (seharusnya <= 300 KB).
  return smallest as PreparedProof;
}

function sanitizeId(taskId: string): string {
  return taskId.replace(/[^A-Za-z0-9_-]/g, '-');
}

/** Salin file kompres ke document directory agar tidak hilang saat cache dibersihkan. */
async function persistProofFile(taskId: string, sourceUri: string): Promise<string> {
  try {
    const draftsDir = Paths.document.createDirectory('drafts');
    const destination = new File(draftsDir, `${sanitizeId(taskId)}.jpg`);
    if (destination.exists) destination.delete();
    await new File(sourceUri).copy(destination);
    return destination.uri;
  } catch {
    return sourceUri;
  }
}

/**
 * Ambil bukti dari kamera/galeri, kompres, dan persist.
 * Mengembalikan null jika pengguna membatalkan picker.
 * Melempar Error dengan pesan Bahasa Indonesia untuk kegagalan izin/kompresi.
 */
export async function pickProofImage(
  taskId: string,
  source: ProofSource,
): Promise<PreparedProof | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error(
      source === 'camera'
        ? 'Izin kamera ditolak. Aktifkan izin kamera untuk mengambil bukti.'
        : 'Izin galeri ditolak. Aktifkan izin galeri untuk memilih bukti.',
    );
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 1,
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;

  const compressed = await compressUntilTarget(asset.uri, asset.width);
  const persistedUri = await persistProofFile(taskId, compressed.localUri);
  return { ...compressed, localUri: persistedUri };
}

/**
 * Upload file bukti ke presigned URL. Pada mode mock, upload disimulasikan
 * (URL mock tidak reachable) — ikuti perilaku repository mock-first.
 */
export async function uploadProofFile(localUri: string, uploadUrl: string): Promise<void> {
  if (apiConfig.useMock) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return;
  }

  const file = new File(localUri);
  const result = await file.upload(uploadUrl, {
    httpMethod: 'PUT',
    headers: { 'Content-Type': 'image/jpeg' },
  });
  if (result.status < 200 || result.status >= 300) {
    throw new ApiError(
      result.status,
      'UPLOAD_FAILED',
      `Upload bukti gagal (${result.status}). Coba lagi ya.`,
    );
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}
