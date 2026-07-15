export const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'] as const;
type Weekday = (typeof WEEKDAYS)[number];

export const REST_DAY = 'Rest Day' as const;
export type SplitId = 'Ganzkörper' | 'Push / Pull / Legs' | 'Oberkörper / Unterkörper' | 'Arnold Split' | 'Bro Split';
export type TrainingSchedule = Record<Weekday, string>;
export type PlannedExercise = { id: string; name: string; sets: number };
export type TrainingPlan = Record<string, PlannedExercise[]>;

type SplitDefinition = {
  id: SplitId;
  description: string;
  focuses: string[];
  days: Partial<TrainingSchedule>;
};

export const SPLITS: SplitDefinition[] = [
  {
    id: 'Ganzkörper',
    description: '3 Einheiten · ideal für den Einstieg',
    focuses: ['Ganzkörper'],
    days: { Montag: 'Ganzkörper', Mittwoch: 'Ganzkörper', Freitag: 'Ganzkörper' },
  },
  {
    id: 'Push / Pull / Legs',
    description: '3–6 Einheiten · nach Bewegungsmuster',
    focuses: ['Push', 'Pull', 'Legs'],
    days: { Montag: 'Push', Mittwoch: 'Pull', Freitag: 'Legs' },
  },
  {
    id: 'Oberkörper / Unterkörper',
    description: '4 Einheiten · hohe Trainingsfrequenz',
    focuses: ['Oberkörper', 'Unterkörper'],
    days: { Montag: 'Oberkörper', Dienstag: 'Unterkörper', Donnerstag: 'Oberkörper', Freitag: 'Unterkörper' },
  },
  {
    id: 'Arnold Split',
    description: '6 Einheiten · für Fortgeschrittene',
    focuses: ['Brust & Rücken', 'Schultern & Arme', 'Beine'],
    days: {
      Montag: 'Brust & Rücken',
      Dienstag: 'Schultern & Arme',
      Mittwoch: 'Beine',
      Donnerstag: 'Brust & Rücken',
      Freitag: 'Schultern & Arme',
      Samstag: 'Beine',
    },
  },
  {
    id: 'Bro Split',
    description: '5 Einheiten · eine Muskelgruppe pro Tag',
    focuses: ['Brust', 'Rücken', 'Schultern', 'Beine', 'Arme'],
    days: { Montag: 'Brust', Dienstag: 'Rücken', Mittwoch: 'Schultern', Donnerstag: 'Beine', Freitag: 'Arme' },
  },
];

const START_EXERCISES: Record<string, { name: string; sets: number }[]> = {
  Ganzkörper: [
    { name: 'Kniebeugen', sets: 3 },
    { name: 'Bankdrücken', sets: 3 },
    { name: 'Rudern', sets: 3 },
    { name: 'Schulterdrücken', sets: 3 },
  ],
  Push: [
    { name: 'Bankdrücken', sets: 3 },
    { name: 'Schrägbankdrücken', sets: 3 },
    { name: 'Schulterdrücken', sets: 3 },
    { name: 'Trizepsdrücken', sets: 3 },
  ],
  Pull: [
    { name: 'Klimmzüge', sets: 3 },
    { name: 'Langhantelrudern', sets: 3 },
    { name: 'Latzug', sets: 3 },
    { name: 'Bizepscurls', sets: 3 },
  ],
  Legs: [
    { name: 'Kniebeugen', sets: 4 },
    { name: 'Rumänisches Kreuzheben', sets: 3 },
    { name: 'Beinpresse', sets: 3 },
    { name: 'Wadenheben', sets: 3 },
  ],
  Oberkörper: [
    { name: 'Bankdrücken', sets: 3 },
    { name: 'Rudern', sets: 3 },
    { name: 'Schulterdrücken', sets: 3 },
    { name: 'Latzug', sets: 3 },
  ],
  Unterkörper: [
    { name: 'Kniebeugen', sets: 4 },
    { name: 'Rumänisches Kreuzheben', sets: 3 },
    { name: 'Beinpresse', sets: 3 },
    { name: 'Wadenheben', sets: 3 },
  ],
  'Brust & Rücken': [
    { name: 'Bankdrücken', sets: 4 },
    { name: 'Klimmzüge', sets: 3 },
    { name: 'Schrägbankdrücken', sets: 3 },
    { name: 'Rudern', sets: 3 },
  ],
  'Schultern & Arme': [
    { name: 'Schulterdrücken', sets: 3 },
    { name: 'Seitheben', sets: 3 },
    { name: 'Bizepscurls', sets: 3 },
    { name: 'Trizepsdrücken', sets: 3 },
  ],
  Beine: [
    { name: 'Kniebeugen', sets: 4 },
    { name: 'Rumänisches Kreuzheben', sets: 3 },
    { name: 'Beinpresse', sets: 3 },
    { name: 'Beinbeuger', sets: 3 },
  ],
  Brust: [
    { name: 'Bankdrücken', sets: 4 },
    { name: 'Schrägbankdrücken', sets: 3 },
    { name: 'Brustpresse', sets: 3 },
    { name: 'Butterfly', sets: 3 },
  ],
  Rücken: [
    { name: 'Klimmzüge', sets: 3 },
    { name: 'Langhantelrudern', sets: 4 },
    { name: 'Latzug', sets: 3 },
    { name: 'Kabelrudern', sets: 3 },
  ],
  Schultern: [
    { name: 'Schulterdrücken', sets: 4 },
    { name: 'Seitheben', sets: 3 },
    { name: 'Reverse Flys', sets: 3 },
    { name: 'Face Pulls', sets: 3 },
  ],
  Arme: [
    { name: 'Bizepscurls', sets: 3 },
    { name: 'Hammercurls', sets: 3 },
    { name: 'Trizepsdrücken', sets: 3 },
    { name: 'French Press', sets: 3 },
  ],
};

export function getSplit(split: SplitId) {
  return SPLITS.find((item) => item.id === split) ?? SPLITS[1];
}

export function isSplitId(value: unknown): value is SplitId {
  return SPLITS.some((item) => item.id === value);
}

export function createDefaultTrainingPlan(split: SplitId): TrainingPlan {
  return getSplit(split).focuses.reduce((plan, focus) => {
    const exercises = START_EXERCISES[focus] ?? [];
    plan[focus] = exercises.map((exercise, index) => ({
      id: createExerciseId(focus, exercise.name, index),
      name: exercise.name,
      sets: exercise.sets,
    }));
    return plan;
  }, {} as TrainingPlan);
}

export function normalizeTrainingPlan(value: unknown, split: SplitId): TrainingPlan {
  const defaults = createDefaultTrainingPlan(split);
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;

  const raw = value as Record<string, unknown>;
  const usedIds = new Set<string>();
  return getSplit(split).focuses.reduce((plan, focus) => {
    if (!Array.isArray(raw[focus])) {
      plan[focus] = defaults[focus].map((exercise) => {
        const baseId = exercise.id;
        let id = baseId;
        let suffix = 2;
        while (usedIds.has(id)) id = `${baseId}-${suffix++}`;
        usedIds.add(id);
        return id === exercise.id ? exercise : { ...exercise, id };
      });
      return plan;
    }

    plan[focus] = raw[focus].flatMap((item, index): PlannedExercise[] => {
      if (!item || typeof item !== 'object') return [];
      const exercise = item as Partial<PlannedExercise>;
      if (typeof exercise.name !== 'string') return [];
      const name = exercise.name.trim().slice(0, 60);
      if (!name) return [];

      const baseId = typeof exercise.id === 'string' && exercise.id.trim()
        ? exercise.id.trim().slice(0, 100)
        : createExerciseId(focus, name, index);
      let id = baseId;
      let suffix = 2;
      while (usedIds.has(id)) id = `${baseId}-${suffix++}`;
      usedIds.add(id);

      const sets = typeof exercise.sets === 'number' && Number.isInteger(exercise.sets)
        ? Math.min(20, Math.max(1, exercise.sets))
        : 3;
      return [{ id, name, sets }];
    }).slice(0, 20);
    return plan;
  }, {} as TrainingPlan);
}

function createExerciseId(focus: string, name: string, index: number) {
  const slug = `${focus}-${name}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${slug || 'exercise'}-${index + 1}`;
}

export function createDefaultSchedule(split: SplitId): TrainingSchedule {
  const defaults = getSplit(split).days;
  return WEEKDAYS.reduce((schedule, day) => {
    schedule[day] = defaults[day] ?? REST_DAY;
    return schedule;
  }, {} as TrainingSchedule);
}

export function normalizeSchedule(value: unknown, split: SplitId): TrainingSchedule {
  const fallback = createDefaultSchedule(split);
  if (!value || typeof value !== 'object') return fallback;
  const raw = value as Partial<Record<Weekday, unknown>>;
  const allowed = new Set([REST_DAY, ...getSplit(split).focuses]);
  return WEEKDAYS.reduce((schedule, day) => {
    schedule[day] = typeof raw[day] === 'string' && allowed.has(raw[day]) ? raw[day] : fallback[day];
    return schedule;
  }, {} as TrainingSchedule);
}

export function cycleScheduleDay(schedule: TrainingSchedule, split: SplitId, day: Weekday): TrainingSchedule {
  const options = [REST_DAY, ...getSplit(split).focuses];
  const currentIndex = options.indexOf(schedule[day]);
  const next = options[(currentIndex + 1) % options.length];
  return { ...schedule, [day]: next };
}

export function getTodaySchedule(schedule: TrainingSchedule, date = new Date()) {
  const day = WEEKDAYS[(date.getDay() + 6) % 7];
  return { day, focus: schedule[day] };
}

export function getNextTraining(schedule: TrainingSchedule, date = new Date()) {
  const todayIndex = (date.getDay() + 6) % 7;
  for (let offset = 1; offset <= 7; offset += 1) {
    const day = WEEKDAYS[(todayIndex + offset) % 7];
    const focus = schedule[day];
    if (focus !== REST_DAY) return { day, focus, offset };
  }
  return null;
}
