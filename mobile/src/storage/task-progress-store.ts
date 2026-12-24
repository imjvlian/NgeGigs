import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ClaimStatus, SubmissionStatus } from '@/types';

/**
 * Progress lokal per task: claim, draft bukti, dan submission terakhir.
 * Bertahan melewati restart app sehingga related/mock flow tidak hilang
 * saat koneksi putus di tengah jalan. Modul native AsyncStorage
 * (web memakai localStorage).
 */

export interface ClaimRecord {
  claimId: string;
  taskId: string;
  status: ClaimStatus;
  claimedAt: string;
}

export interface ProofDraft {
  taskId: string;
  /** URI file hasil kompres yang sudah dipersist di document directory. */
  localUri: string;
  fileSizeBytes: number;
  width: number;
  height: number;
  note?: string;
  updatedAt: string;
}

/** Lamaran kerja untuk Lowongan — terpisah dari bukti pengerjaan Gig/Cuan Cepet. */
export interface ApplicationRecord {
  taskId: string;
  name: string;
  phone: string;
  experience?: string;
  cvFileName?: string;
  appliedAt: string;
  status: 'terkirim';
}

export interface SubmissionRecord {
  submissionId: string;
  taskId: string;
  status: SubmissionStatus;
  proofObjectKey: string;
  submittedAt: string;
}

function sanitizeId(taskId: string): string {
  return taskId.replace(/[^A-Za-z0-9_-]/g, '-');
}

const claimKey = (taskId: string) => `ngegig.claim.${sanitizeId(taskId)}`;
const draftKey = (taskId: string) => `ngegig.draft.${sanitizeId(taskId)}`;
const submissionKey = (taskId: string) => `ngegig.submission.${sanitizeId(taskId)}`;
const applicationKey = (taskId: string) => `ngegig.application.${sanitizeId(taskId)}`;

async function getJSON<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function setJSON(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

async function listByPrefix<T>(prefix: string): Promise<T[]> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(prefix));
    if (keys.length === 0) return [];
    const pairs = await AsyncStorage.multiGet(keys);
    return pairs
      .map(([, value]) => {
        if (!value) return null;
        try {
          return JSON.parse(value) as T;
        } catch {
          return null;
        }
      })
      .filter((item): item is T => item !== null);
  } catch {
    return [];
  }
}

export const taskProgressStore = {
  getClaim: (taskId: string) => getJSON<ClaimRecord>(claimKey(taskId)),
  saveClaim: (record: ClaimRecord) => setJSON(claimKey(record.taskId), record),
  listClaims: () => listByPrefix<ClaimRecord>('ngegig.claim.'),
  getApplication: (taskId: string) => getJSON<ApplicationRecord>(applicationKey(taskId)),
  saveApplication: (record: ApplicationRecord) =>
    setJSON(applicationKey(record.taskId), record),
  listApplications: () => listByPrefix<ApplicationRecord>('ngegig.application.'),

  getDraft: (taskId: string) => getJSON<ProofDraft>(draftKey(taskId)),
  saveDraft: (draft: ProofDraft) => setJSON(draftKey(draft.taskId), draft),
  clearDraft: (taskId: string) => AsyncStorage.removeItem(draftKey(taskId)),

  getSubmission: (taskId: string) => getJSON<SubmissionRecord>(submissionKey(taskId)),
  listSubmissions: () => listByPrefix<SubmissionRecord>('ngegig.submission.'),
  saveSubmission: (record: SubmissionRecord) =>
    setJSON(submissionKey(record.taskId), record),
};
