import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { clearPersistentData } from '@/hooks/use-persistent-state';
import { ALL_STORAGE_KEYS, STORAGE_KEYS } from '@/lib/storage-keys';
import {
  createDefaultSchedule,
  createDefaultTrainingPlan,
  isSplitId,
  normalizeSchedule,
  normalizeTrainingPlan,
  type SplitId,
  type TrainingPlan,
  type TrainingSchedule,
} from '@/lib/training-plan';
import { normalizeProfile, validateProfile } from '@/lib/validation';

type WeightGoal = 'Zunehmen' | 'Abnehmen';

export type Profile = {
  name: string;
  goal: WeightGoal;
  split: SplitId;
  schedule: TrainingSchedule;
  trainingPlan: TrainingPlan;
  currentWeight: string;
  initialWeight: string;
  targetWeight: string;
};

const defaultProfile: Profile = {
  name: '',
  goal: 'Zunehmen',
  split: 'Push / Pull / Legs',
  schedule: createDefaultSchedule('Push / Pull / Legs'),
  trainingPlan: createDefaultTrainingPlan('Push / Pull / Legs'),
  currentWeight: '',
  initialWeight: '',
  targetWeight: '',
};

type ProfileContextValue = {
  profile: Profile;
  hydrated: boolean;
  loadError: string | null;
  onboardingComplete: boolean;
  saveProfile: (profile: Profile, completeOnboarding?: boolean) => Promise<void>;
  deleteAllData: () => Promise<void>;
  retryProfileLoad: () => Promise<void>;
};

const STORAGE_KEY = STORAGE_KEYS.profile;
const STORAGE_VERSION = 5;
const ProfileContext = createContext<ProfileContextValue | null>(null);
let profileOperationQueue: Promise<void> = Promise.resolve();

function runProfileOperation(operation: () => Promise<void>) {
  const nextOperation = profileOperationQueue.catch(() => undefined).then(operation);
  profileOperationQueue = nextOperation;
  return nextOperation;
}

function migrateStoredProfile(value: string) {
  const parsed = JSON.parse(value) as unknown;
  if (!parsed || typeof parsed !== 'object') return null;
  const envelope = parsed as { version?: unknown; data?: unknown; profile?: unknown; onboardingComplete?: unknown };
  const payload = envelope.data && typeof envelope.data === 'object' ? envelope.data as { profile?: unknown; onboardingComplete?: unknown } : envelope;
  const payloadRecord = payload as Record<string, unknown>;
  const raw = payload.profile && typeof payload.profile === 'object' && !Array.isArray(payload.profile)
    ? payload.profile as Record<string, unknown>
    : ['name', 'goal', 'split', 'currentWeight', 'targetWeight'].some((key) => key in payloadRecord)
      ? payloadRecord
      : null;
  if (!raw) return null;
  const split = isSplitId(raw.split) ? raw.split : defaultProfile.split;
  const currentWeight = typeof raw.currentWeight === 'string' ? raw.currentWeight : '';
  const targetWeight = typeof raw.targetWeight === 'string' ? raw.targetWeight : '';
  const profile: Profile = normalizeProfile({
    ...defaultProfile,
    name: typeof raw.name === 'string' ? raw.name : '',
    goal: migrateGoal(raw.goal, currentWeight, targetWeight),
    split,
    schedule: normalizeSchedule(raw.schedule, split),
    trainingPlan: normalizeTrainingPlan(raw.trainingPlan, split),
    currentWeight,
    initialWeight: typeof raw.initialWeight === 'string' ? raw.initialWeight : '',
    targetWeight,
  });
  return {
    profile,
    onboardingComplete: Boolean(payload.onboardingComplete) && Object.keys(validateProfile(profile)).length === 0,
    shouldPersistMigration: envelope.version !== STORAGE_VERSION,
  };
}

function migrateGoal(value: unknown, currentWeight: string, targetWeight: string): WeightGoal {
  if (value === 'Abnehmen' || value === 'Gewicht reduzieren') return 'Abnehmen';
  if (value === 'Zunehmen' || value === 'Muskeln aufbauen') return 'Zunehmen';
  const current = Number(currentWeight.replace(',', '.'));
  const target = Number(targetWeight.replace(',', '.'));
  return Number.isFinite(current) && Number.isFinite(target) && target < current ? 'Abnehmen' : 'Zunehmen';
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState(defaultProfile);
  const [hydrated, setHydrated] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [onboardingComplete, setOnboardingComplete] = useState(false);

  const retryProfileLoad = useCallback(async () => {
    setHydrated(false);
    setLoadError(null);
    try {
      const value = await AsyncStorage.getItem(STORAGE_KEY);
      if (value) {
        const saved = migrateStoredProfile(value);
        if (!saved) throw new Error('Invalid stored profile');
        setProfile(saved.profile);
        setOnboardingComplete(saved.onboardingComplete);
        if (saved.shouldPersistMigration) {
          void runProfileOperation(() => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
            version: STORAGE_VERSION,
            data: { profile: saved.profile, onboardingComplete: saved.onboardingComplete },
          }))).catch(() => undefined);
        }
      }
    } catch {
      setLoadError('Dein Profil konnte nicht geladen werden. Deine gespeicherten Daten wurden nicht verändert.');
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    void retryProfileLoad();
  }, [retryProfileLoad]);

  const saveProfile = useCallback(async (nextProfile: Profile, completeOnboarding = onboardingComplete) => {
    const normalized = normalizeProfile({
      ...nextProfile,
      schedule: normalizeSchedule(nextProfile.schedule, nextProfile.split),
      trainingPlan: normalizeTrainingPlan(nextProfile.trainingPlan, nextProfile.split),
    });
    if (Object.keys(validateProfile(normalized)).length) throw new Error('Ungültige Profildaten');
    await runProfileOperation(() => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, data: { profile: normalized, onboardingComplete: completeOnboarding } })));
    setProfile(normalized);
    setOnboardingComplete(completeOnboarding);
  }, [onboardingComplete]);

  const deleteAllData = useCallback(async () => {
    await runProfileOperation(() => clearPersistentData(ALL_STORAGE_KEYS));
    setProfile({
      ...defaultProfile,
      schedule: { ...defaultProfile.schedule },
      trainingPlan: cloneTrainingPlan(defaultProfile.trainingPlan),
    });
    setOnboardingComplete(false);
  }, []);

  const value = useMemo(
    () => ({ profile, hydrated, loadError, onboardingComplete, saveProfile, deleteAllData, retryProfileLoad }),
    [profile, hydrated, loadError, onboardingComplete, saveProfile, deleteAllData, retryProfileLoad],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

function cloneTrainingPlan(plan: TrainingPlan): TrainingPlan {
  return Object.fromEntries(
    Object.entries(plan).map(([focus, exercises]) => [focus, exercises.map((exercise) => ({ ...exercise }))]),
  );
}

export function useProfile() {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('useProfile must be used inside ProfileProvider');
  return value;
}
