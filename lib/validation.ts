import type { Profile } from '@/contexts/profile-context';
import { REST_DAY } from '@/lib/training-plan';

type ProfileErrors = Partial<Record<'name' | 'schedule' | 'trainingPlan' | 'currentWeight' | 'targetWeight', string>>;

export function parseDecimal(value: string) {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

export function normalizeDecimal(value: string) {
  const number = parseDecimal(value);
  return number === null ? value.trim() : String(number).replace('.', ',');
}

export function validateProfile(profile: Profile): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = profile.name.trim();
  if (name.length < 2) errors.name = 'Bitte gib mindestens 2 Zeichen ein.';
  else if (name.length > 40) errors.name = 'Der Name darf höchstens 40 Zeichen lang sein.';

  const currentWeight = parseDecimal(profile.currentWeight);
  if (currentWeight === null) errors.currentWeight = 'Bitte gib eine gültige Zahl ein.';
  else if (currentWeight < 30 || currentWeight > 350) errors.currentWeight = 'Das Gewicht muss zwischen 30 und 350 kg liegen.';

  const targetWeight = parseDecimal(profile.targetWeight);
  const startWeight = parseDecimal(profile.initialWeight) ?? currentWeight;
  if (targetWeight === null) errors.targetWeight = 'Bitte gib eine gültige Zahl ein.';
  else if (targetWeight < 30 || targetWeight > 350) errors.targetWeight = 'Das Ziel muss zwischen 30 und 350 kg liegen.';
  else if (startWeight !== null && profile.goal === 'Zunehmen' && targetWeight <= startWeight) errors.targetWeight = 'Zum Zunehmen muss dein Zielgewicht über dem Startgewicht liegen.';
  else if (startWeight !== null && profile.goal === 'Abnehmen' && targetWeight >= startWeight) errors.targetWeight = 'Zum Abnehmen muss dein Zielgewicht unter dem Startgewicht liegen.';

  const scheduledFocuses = [...new Set(Object.values(profile.schedule).filter((focus) => focus !== REST_DAY))];
  if (!scheduledFocuses.length) errors.schedule = 'Plane mindestens einen Trainingstag pro Woche.';

  for (const focus of scheduledFocuses) {
    const exercises = profile.trainingPlan?.[focus];
    if (!Array.isArray(exercises) || !exercises.length) {
      errors.trainingPlan = `Füge für ${focus} mindestens eine Übung hinzu.`;
      break;
    }
    const invalidExercise = exercises.some((exercise) => {
      const name = exercise.name.trim();
      return name.length < 2 || name.length > 60 || !Number.isInteger(exercise.sets) || exercise.sets < 1 || exercise.sets > 20;
    });
    if (invalidExercise) {
      errors.trainingPlan = `Prüfe Namen und Satzanzahl in der Einheit ${focus}.`;
      break;
    }
    const normalizedNames = exercises.map((exercise) => exercise.name.trim().toLocaleLowerCase('de-CH'));
    if (new Set(normalizedNames).size !== normalizedNames.length) {
      errors.trainingPlan = `Jede Übung in ${focus} darf nur einmal vorkommen.`;
      break;
    }
  }

  return errors;
}

export function normalizeProfile(profile: Profile): Profile {
  const currentWeight = normalizeDecimal(profile.currentWeight);
  const initialWeight = parseDecimal(profile.initialWeight);
  return {
    ...profile,
    name: profile.name.trim(),
    trainingPlan: Object.fromEntries(
      Object.entries(profile.trainingPlan).map(([focus, exercises]) => [
        focus,
        exercises.map((exercise) => ({ ...exercise, name: exercise.name.trim() })),
      ]),
    ),
    currentWeight,
    targetWeight: normalizeDecimal(profile.targetWeight),
    initialWeight: initialWeight !== null && initialWeight >= 30 && initialWeight <= 350
      ? normalizeDecimal(profile.initialWeight)
      : currentWeight,
  };
}
