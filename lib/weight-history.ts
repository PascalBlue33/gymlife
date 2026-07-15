import { STORAGE_KEYS } from '@/lib/storage-keys';

export type WeightEntry = {
  recordedAt: string;
  weight: number;
};

export const WEIGHT_HISTORY_KEY = STORAGE_KEYS.weightHistory;

export function migrateWeightHistory(stored: unknown): WeightEntry[] {
  if (!Array.isArray(stored)) return [];
  return stored.flatMap((item): WeightEntry[] => {
    if (!item || typeof item !== 'object') return [];
    const entry = item as Partial<WeightEntry>;
    if (typeof entry.recordedAt !== 'string' || Number.isNaN(Date.parse(entry.recordedAt))) return [];
    if (typeof entry.weight !== 'number' || !Number.isFinite(entry.weight) || entry.weight < 30 || entry.weight > 350) return [];
    return [{ recordedAt: new Date(entry.recordedAt).toISOString(), weight: entry.weight }];
  }).sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));
}
