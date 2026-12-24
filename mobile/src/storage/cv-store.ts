import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';

/**
 * CV / Resume pengguna: data isian formulir + file PDF yang diunggah.
 * Tersimpan lokal dulu (HP ini). Saat backend asli tersambung,
 * file dan data ini yang akan dikirim bersama lamaran kerja.
 */

export interface CvProfile {
  fullName: string;
  title?: string;
  phone?: string;
  email?: string;
  summary?: string;
  experience?: string;
  education?: string;
  skills?: string;
  updatedAt: string;
}

export interface CvFile {
  fileName: string;
  fileSizeBytes: number;
  /** URI file salinan di folder cv/ dalam document directory. */
  localUri: string;
  uploadedAt: string;
}

const PROFILE_KEY = 'ngegig.cv.profile';
const FILE_KEY = 'ngegig.cv.file';

async function getJSON<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export const cvStore = {
  getProfile: () => getJSON<CvProfile>(PROFILE_KEY),
  async saveProfile(profile: CvProfile): Promise<void> {
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  },

  getFile: () => getJSON<CvFile>(FILE_KEY),

  /** Salin PDF pilihan pengguna ke folder cv/ agar tidak hilang dari cache. */
  async saveFile(input: {
    fileName: string;
    fileSizeBytes: number;
    sourceUri: string;
  }): Promise<CvFile> {
    let localUri = input.sourceUri;
    try {
      const cvDir = Paths.document.createDirectory('cv');
      const destination = new File(cvDir, 'cv.pdf');
      if (destination.exists) destination.delete();
      await new File(input.sourceUri).copy(destination);
      localUri = destination.uri;
    } catch {
      // Gagal menyalin: tetap pakai URI asli dari picker.
    }

    const record: CvFile = {
      fileName: input.fileName,
      fileSizeBytes: input.fileSizeBytes,
      localUri,
      uploadedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(FILE_KEY, JSON.stringify(record));
    return record;
  },

  async clearFile(): Promise<void> {
    const existing = await getJSON<CvFile>(FILE_KEY);
    if (existing) {
      try {
        const file = new File(existing.localUri);
        if (file.exists) file.delete();
      } catch {
        // File mungkin sudah tidak ada — metadata tetap dihapus.
      }
    }
    await AsyncStorage.removeItem(FILE_KEY);
  },
};
