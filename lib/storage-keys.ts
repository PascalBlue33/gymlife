export const STORAGE_KEYS = {
  profile: 'gymlife.profile.v1',
  workoutDraft: 'gymlife.workout-draft.v1',
  workoutHistory: 'gymlife.workout-history.v2',
  weightHistory: 'gymlife.weight-history.v1',
} as const;

const RETIRED_STORAGE_KEYS = ['gymlife.exercises.v1', 'gymlife.todos.v1'] as const;

export const ALL_STORAGE_KEYS = [...Object.values(STORAGE_KEYS), ...RETIRED_STORAGE_KEYS];
