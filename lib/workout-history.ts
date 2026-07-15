import { STORAGE_KEYS } from '@/lib/storage-keys';

type WorkoutSetRecord = {
  weightKg: number;
  reps: number;
};

export type WorkoutExerciseRecord = {
  exerciseId: string;
  name: string;
  sets: WorkoutSetRecord[];
};

export type WorkoutRecord = {
  completedAt: string;
  durationSeconds: number;
  setCount: number;
  volume: number;
  focus?: string;
  exercises: WorkoutExerciseRecord[];
};

export const WORKOUT_HISTORY_KEY = STORAGE_KEYS.workoutHistory;

export function summarizeWorkoutExercises(exercises: readonly WorkoutExerciseRecord[]) {
  const sets = exercises.flatMap((exercise) => exercise.sets);

  return {
    setCount: sets.length,
    volume: roundToTwoDecimals(sets.reduce((sum, set) => sum + set.weightKg * set.reps, 0)),
  };
}

export function migrateWorkoutHistory(stored: unknown): WorkoutRecord[] {
  if (!Array.isArray(stored)) return [];

  return stored.flatMap((item): WorkoutRecord[] => {
    if (!isObject(item)) return [];

    const completedAt = normalizeDate(item.completedAt);
    if (!completedAt) return [];

    const exercises = migrateExercises(item.exercises, Date.parse(completedAt));
    const detailSummary = summarizeWorkoutExercises(exercises);
    const hasSetDetails = detailSummary.setCount > 0;

    return [{
      completedAt,
      durationSeconds: safeInteger(item.durationSeconds),
      setCount: hasSetDetails ? detailSummary.setCount : safeInteger(item.setCount),
      volume: hasSetDetails ? detailSummary.volume : safeNumber(item.volume),
      focus: normalizeText(item.focus, 60),
      exercises,
    }];
  });
}

function migrateExercises(stored: unknown, workoutId: number): WorkoutExerciseRecord[] {
  if (!Array.isArray(stored)) return [];

  return stored.flatMap((item, exerciseIndex): WorkoutExerciseRecord[] => {
    if (!isObject(item)) return [];

    const name = normalizeText(item.name, 80);
    if (!name) return [];

    const sets = migrateSets(item.sets);
    if (!sets.length) return [];

    const storedId = normalizeText(item.exerciseId ?? item.id, 100);
    return [{
      exerciseId: storedId ?? createLegacyExerciseId(name, workoutId, exerciseIndex),
      name,
      sets,
    }];
  });
}

function migrateSets(stored: unknown): WorkoutSetRecord[] {
  if (!Array.isArray(stored)) return [];

  return stored.flatMap((item): WorkoutSetRecord[] => {
    if (!isObject(item)) return [];

    const weightKg = parseStoredNumber(item.weightKg ?? item.kg);
    const reps = parseStoredNumber(item.reps);
    if (weightKg === null || weightKg < 0 || weightKg > 2000) return [];
    if (reps === null || !Number.isInteger(reps) || reps < 1 || reps > 999) return [];

    return [{
      weightKg: roundToTwoDecimals(weightKg),
      reps,
    }];
  });
}

function createLegacyExerciseId(name: string, workoutId: number, exerciseIndex: number) {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('de-CH')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);

  return slug ? `legacy-${slug}` : `legacy-${workoutId}-${exerciseIndex + 1}`;
}

function normalizeDate(value: unknown) {
  if (typeof value !== 'string') return null;
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : new Date(timestamp).toISOString();
}

function normalizeText(value: unknown, maxLength: number) {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim().slice(0, maxLength);
  return normalized || undefined;
}

function parseStoredNumber(value: unknown) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  const parsed = Number(value.trim().replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}

function safeNumber(value: unknown, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function safeInteger(value: unknown, fallback = 0) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

function roundToTwoDecimals(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
