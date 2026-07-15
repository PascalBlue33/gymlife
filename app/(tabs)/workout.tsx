import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card, GymScreen, PageHeader, Pill, PrimaryButton, SectionTitle, StorageNotice, gymStyles, palette } from '@/components/gym-ui';
import { useProfile } from '@/contexts/profile-context';
import { useCurrentDate } from '@/hooks/use-current-date';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { STORAGE_KEYS } from '@/lib/storage-keys';
import {
  getNextTraining,
  getTodaySchedule,
  REST_DAY,
  type TrainingPlan,
} from '@/lib/training-plan';
import { normalizeDecimal, parseDecimal } from '@/lib/validation';
import {
  migrateWorkoutHistory,
  summarizeWorkoutExercises,
  WORKOUT_HISTORY_KEY,
  type WorkoutExerciseRecord,
  type WorkoutRecord,
} from '@/lib/workout-history';

type SetDraft = {
  kg: string;
  reps: string;
  done: boolean;
};

type ExerciseDraft = {
  exerciseId: string;
  name: string;
  sets: SetDraft[];
};

type WorkoutDrafts = Record<string, ExerciseDraft[]>;

const emptySet = (): SetDraft => ({ kg: '', reps: '', done: false });

function migrateWorkoutDrafts(stored: unknown): WorkoutDrafts {
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};

  return Object.entries(stored as Record<string, unknown>).reduce((drafts, [focus, rawExercises]) => {
    if (!focus.trim() || !Array.isArray(rawExercises)) return drafts;
    drafts[focus.slice(0, 40)] = rawExercises.flatMap((rawExercise): ExerciseDraft[] => {
      if (!rawExercise || typeof rawExercise !== 'object') return [];
      const exercise = rawExercise as Partial<ExerciseDraft>;
      if (typeof exercise.exerciseId !== 'string' || typeof exercise.name !== 'string' || !exercise.name.trim()) return [];
      const sets = Array.isArray(exercise.sets)
        ? exercise.sets.slice(0, 20).flatMap((rawSet): SetDraft[] => {
            if (!rawSet || typeof rawSet !== 'object') return [];
            const set = rawSet as Partial<SetDraft>;
            const kg = typeof set.kg === 'string' ? set.kg.slice(0, 7) : '';
            const reps = typeof set.reps === 'string' ? set.reps.slice(0, 3) : '';
            return [{ kg, reps, done: Boolean(set.done) && isValidSet(kg, reps) }];
          })
        : [];
      return [{
        exerciseId: exercise.exerciseId.slice(0, 80),
        name: exercise.name.trim().slice(0, 60),
        sets,
      }];
    });
    return drafts;
  }, {} as WorkoutDrafts);
}

function reconcileDrafts(current: WorkoutDrafts, trainingPlan: TrainingPlan): WorkoutDrafts {
  const next = Object.entries(trainingPlan).reduce((drafts, [focus, plannedExercises]) => {
    const previousExercises = current[focus] ?? [];
    drafts[focus] = plannedExercises.map((plannedExercise) => {
      const previous = previousExercises.find((exercise) => exercise.exerciseId === plannedExercise.id);
      return {
        exerciseId: plannedExercise.id,
        name: plannedExercise.name,
        sets: Array.from({ length: plannedExercise.sets }, (_, index) => previous?.sets[index] ?? emptySet()),
      };
    });
    return drafts;
  }, {} as WorkoutDrafts);

  return JSON.stringify(next) === JSON.stringify(current) ? current : next;
}

function isValidSet(kg: string, reps: string) {
  const weight = parseDecimal(kg);
  const repetitions = Number(reps);
  return weight !== null
    && weight >= 0
    && weight <= 1000
    && /^\d{1,3}$/.test(reps)
    && repetitions >= 1
    && repetitions <= 999;
}

export default function WorkoutScreen() {
  const router = useRouter();
  const { profile } = useProfile();
  const currentDate = useCurrentDate();
  const today = getTodaySchedule(profile.schedule, currentDate);
  const [drafts, setDrafts, draftsHydrated, draftStorageError, retryDraftWrite] = usePersistentState<WorkoutDrafts>(
    STORAGE_KEYS.workoutDraft,
    {},
    migrateWorkoutDrafts,
  );
  const [, setHistory, historyHydrated, historyStorageError, retryHistoryWrite] = usePersistentState<WorkoutRecord[]>(
    WORKOUT_HISTORY_KEY,
    [],
    migrateWorkoutHistory,
  );
  const [active, setActive] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!draftsHydrated || draftStorageError) return;
    setDrafts((current) => reconcileDrafts(current, profile.trainingPlan));
  }, [draftStorageError, draftsHydrated, profile.trainingPlan, setDrafts]);

  useEffect(() => {
    setActive(false);
    setElapsedSeconds(0);
  }, [today.focus]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setElapsedSeconds((seconds) => seconds + 1), 1000);
    return () => clearInterval(timer);
  }, [active]);

  const exercises = today.focus === REST_DAY ? [] : drafts[today.focus] ?? [];
  const allSets = exercises.flatMap((exercise) => exercise.sets);
  const totalSets = allSets.length;
  const completedSets = allSets.filter((set) => set.done && isValidSet(set.kg, set.reps)).length;
  const allSetsDone = totalSets > 0 && completedSets === totalSets;
  const elapsed = formatTimer(elapsedSeconds);
  const storageError = draftStorageError ?? historyStorageError;
  const retryStorageWrite = () => {
    if (draftStorageError) retryDraftWrite();
    if (historyStorageError) retryHistoryWrite();
  };
  const nextTraining = getNextTraining(profile.schedule, currentDate);

  const updateSetInput = (
    exerciseId: string,
    setIndex: number,
    key: 'kg' | 'reps',
    value: string,
  ) => {
    const validShape = key === 'kg' ? /^\d{0,4}([,.]\d{0,2})?$/.test(value) : /^\d{0,3}$/.test(value);
    const numeric = value ? Number(value.replace(',', '.')) : 0;
    const withinRange = key === 'kg' ? numeric <= 1000 : numeric <= 999;
    if (!validShape || !withinRange) return;

    setDrafts((current) => ({
      ...current,
      [today.focus]: (current[today.focus] ?? []).map((exercise) => exercise.exerciseId !== exerciseId
        ? exercise
        : {
            ...exercise,
            sets: exercise.sets.map((set, index) => index === setIndex
              ? { ...set, [key]: value, done: false }
              : set),
          }),
    }));
  };

  const normalizeWeight = (exerciseId: string, setIndex: number, value: string) => {
    if (!value) return;
    updateSetInput(exerciseId, setIndex, 'kg', normalizeDecimal(value));
  };

  const toggleSet = (exerciseId: string, setIndex: number) => {
    setDrafts((current) => ({
      ...current,
      [today.focus]: (current[today.focus] ?? []).map((exercise) => exercise.exerciseId !== exerciseId
        ? exercise
        : {
            ...exercise,
            sets: exercise.sets.map((set, index) => index === setIndex && isValidSet(set.kg, set.reps)
              ? { ...set, done: !set.done }
              : set),
          }),
    }));
  };

  const finishWorkout = () => {
    if (!allSetsDone || !draftsHydrated || !historyHydrated || storageError) return;

    const completedExercises: WorkoutExerciseRecord[] = exercises.flatMap((exercise) => {
      const sets = exercise.sets.flatMap((set) => {
        if (!set.done || !isValidSet(set.kg, set.reps)) return [];
        return [{
          weightKg: parseDecimal(set.kg) ?? 0,
          reps: Number(set.reps),
        }];
      });
      return sets.length
        ? [{
            exerciseId: exercise.exerciseId,
            name: exercise.name,
            sets,
          }]
        : [];
    });
    const { setCount, volume } = summarizeWorkoutExercises(completedExercises);

    setHistory((history) => [...history, {
      completedAt: new Date().toISOString(),
      durationSeconds: elapsedSeconds,
      setCount,
      volume,
      focus: today.focus,
      exercises: completedExercises,
    }]);
    setDrafts((current) => ({
      ...current,
      [today.focus]: (current[today.focus] ?? []).map((exercise) => ({
        ...exercise,
        sets: exercise.sets.map((set) => ({ ...set, done: false })),
      })),
    }));
    setActive(false);
    setElapsedSeconds(0);
    Alert.alert('Workout abgeschlossen', 'Gewicht, Wiederholungen und Volumen sind jetzt auf der Statistics-Seite sichtbar.');
  };

  return (
    <GymScreen>
      <PageHeader title="Training" subtitle={today.day + ' · ' + profile.split} />
      <StorageNotice message={storageError} onRetry={retryStorageWrite} />

      {today.focus === REST_DAY ? (
        <>
          <Card style={styles.restCard}>
            <View style={styles.restIcon}><MaterialIcons name="bedtime" size={28} color={palette.accent} /></View>
            <Pill>REGENERATION</Pill>
            <Text style={styles.restTitle}>Rest Day</Text>
            <Text style={styles.restCopy}>Heute steht kein Workout an. Erhole dich, damit du in der nächsten Einheit wieder Leistung bringen kannst.</Text>
          </Card>
          {nextTraining ? (
            <>
              <SectionTitle title="Nächste Einheit" />
              <Card style={styles.nextCard}>
                <View style={styles.nextIcon}><MaterialIcons name="fitness-center" size={19} color={palette.accent} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nextTitle}>{nextTraining.focus}</Text>
                  <Text style={gymStyles.muted}>{nextTraining.day}</Text>
                </View>
              </Card>
            </>
          ) : null}
        </>
      ) : (
        <>
          <Card style={styles.planCard}>
            <View style={gymStyles.between}>
              <View style={{ flex: 1 }}>
                <Pill>{active ? 'LIVE' : 'HEUTE'}</Pill>
                <Text style={styles.planTitle}>{today.focus}</Text>
              </View>
              <View style={styles.duration}>
                <MaterialIcons name="timer" size={18} color={palette.accent} />
                <Text style={styles.durationText}>{elapsed}</Text>
              </View>
            </View>
            <View style={styles.planMetrics}>
              <PlanMetric value={exercises.length} label={exercises.length === 1 ? 'ÜBUNG' : 'ÜBUNGEN'} />
              <PlanMetric value={totalSets} label="SÄTZE" />
              <PlanMetric value={completedSets} label="ERLEDIGT" />
            </View>
            <View style={styles.primaryAction}>
              <PrimaryButton
                title={allSetsDone
                  ? 'Workout abschließen'
                  : active
                    ? 'Workout pausieren'
                    : elapsedSeconds
                      ? 'Workout fortsetzen'
                      : 'Workout starten'}
                icon={allSetsDone ? 'check' : active ? 'pause' : 'play-arrow'}
                disabled={!draftsHydrated || !historyHydrated || Boolean(storageError) || !exercises.length}
                onPress={() => allSetsDone ? finishWorkout() : setActive(!active)}
              />
              {!exercises.length && draftsHydrated ? (
                <Text style={styles.startHint}>{'Für ' + today.focus + ' sind noch keine Übungen geplant.'}</Text>
              ) : null}
            </View>
          </Card>

          <SectionTitle
            title="Übungen heute"
            action={<Pressable onPress={() => router.push('/profile')}><Text style={styles.editPlan}>Plan bearbeiten</Text></Pressable>}
          />
          {!draftsHydrated ? (
            <Card><Text style={gymStyles.muted}>Trainingsplan wird geladen …</Text></Card>
          ) : null}
          {draftsHydrated && !exercises.length ? (
            <Card>
              <View style={styles.empty}>
                <MaterialIcons name="fitness-center" size={26} color={palette.muted} />
                <Text style={styles.emptyTitle}>Keine Übungen geplant</Text>
                <Text style={styles.emptyCopy}>{'Lege im Profil Übungen und Satzanzahl für ' + today.focus + ' fest.'}</Text>
                <View style={styles.emptyButton}><PrimaryButton title="Trainingsplan bearbeiten" icon="edit" onPress={() => router.push('/profile')} /></View>
              </View>
            </Card>
          ) : null}

          {exercises.map((exercise, exerciseIndex) => {
            const exerciseCompleted = exercise.sets.filter((set) => set.done && isValidSet(set.kg, set.reps)).length;
            return (
              <Card key={exercise.exerciseId} style={styles.exerciseCard}>
                <View style={gymStyles.between}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.exerciseNumber}>ÜBUNG {exerciseIndex + 1}</Text>
                    <Text style={styles.exerciseTitle}>{exercise.name}</Text>
                  </View>
                  <Text style={styles.exerciseProgress}>{exerciseCompleted}/{exercise.sets.length}</Text>
                </View>

                <View style={styles.tableHeader}>
                  <Text style={[styles.columnTitle, styles.setColumn]}>SATZ</Text>
                  <Text style={styles.columnTitle}>GEWICHT</Text>
                  <Text style={styles.columnTitle}>WIEDERH.</Text>
                  <View style={styles.checkSpace} />
                </View>
                {exercise.sets.map((set, setIndex) => {
                  const valid = isValidSet(set.kg, set.reps);
                  const partiallyFilled = Boolean(set.kg || set.reps) && !valid;
                  return (
                    <View key={setIndex} style={[styles.setRow, set.done && styles.setRowDone]}>
                      <View style={[styles.setNumber, styles.setColumn, set.done && styles.setNumberDone]}>
                        <Text style={[styles.setNumberText, set.done && styles.setNumberTextDone]}>{setIndex + 1}</Text>
                      </View>
                      <View style={[styles.inputWrap, partiallyFilled && styles.inputInvalid]}>
                        <TextInput
                          accessibilityLabel={exercise.name + ', Satz ' + (setIndex + 1) + ', Gewicht'}
                          value={set.kg}
                          onChangeText={(value) => updateSetInput(exercise.exerciseId, setIndex, 'kg', value)}
                          onBlur={() => normalizeWeight(exercise.exerciseId, setIndex, set.kg)}
                          keyboardType="decimal-pad"
                          style={styles.input}
                          placeholder="0"
                          placeholderTextColor={palette.muted}
                          selectTextOnFocus
                        />
                        <Text style={styles.inputUnit}>kg</Text>
                      </View>
                      <View style={[styles.inputWrap, partiallyFilled && styles.inputInvalid]}>
                        <TextInput
                          accessibilityLabel={exercise.name + ', Satz ' + (setIndex + 1) + ', Wiederholungen'}
                          value={set.reps}
                          onChangeText={(value) => updateSetInput(exercise.exerciseId, setIndex, 'reps', value)}
                          keyboardType="number-pad"
                          style={styles.input}
                          placeholder="0"
                          placeholderTextColor={palette.muted}
                          selectTextOnFocus
                        />
                        <Text style={styles.inputUnit}>Wdh.</Text>
                      </View>
                      <Pressable
                        accessibilityLabel={'Satz ' + (setIndex + 1) + (set.done ? ' als offen markieren' : ' abschließen')}
                        disabled={!valid}
                        onPress={() => toggleSet(exercise.exerciseId, setIndex)}
                        style={[styles.check, !valid && styles.checkDisabled, set.done && styles.checkDone]}>
                        {set.done ? <MaterialIcons name="check" size={18} color="#FFFFFF" /> : null}
                      </Pressable>
                    </View>
                  );
                })}
              </Card>
            );
          })}
        </>
      )}
    </GymScreen>
  );
}

function PlanMetric({ value, label }: { value: number; label: string }) {
  return (
    <View>
      <Text style={styles.planMetricValue}>{value}</Text>
      <Text style={styles.planMetricLabel}>{label}</Text>
    </View>
  );
}

function formatTimer(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  const minuteText = String(minutes).padStart(2, '0');
  const secondText = String(remainingSeconds).padStart(2, '0');
  return hours ? String(hours).padStart(2, '0') + ':' + minuteText + ':' + secondText : minuteText + ':' + secondText;
}

const styles = StyleSheet.create({
  planCard: { backgroundColor: palette.surface, borderLeftWidth: 3, borderLeftColor: palette.accent },
  planTitle: { color: palette.text, fontSize: 27, lineHeight: 32, fontWeight: '900', letterSpacing: -0.9, marginTop: 10 },
  duration: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: palette.accentSoft, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 12 },
  durationText: { color: palette.accent, fontWeight: '900', fontSize: 12, fontVariant: ['tabular-nums'] },
  planMetrics: { flexDirection: 'row', gap: 34, marginTop: 22, paddingTop: 16, borderTopWidth: 1, borderTopColor: palette.line },
  planMetricValue: { color: palette.text, fontSize: 21, fontWeight: '900' },
  planMetricLabel: { color: palette.muted, fontSize: 8, fontWeight: '900', letterSpacing: 0.9, marginTop: 3 },
  primaryAction: { marginTop: 18 },
  startHint: { color: palette.muted, fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 8 },
  editPlan: { color: palette.accent, fontSize: 12, fontWeight: '800' },
  exerciseCard: { marginBottom: 12, paddingHorizontal: 14 },
  exerciseNumber: { color: palette.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.1, marginBottom: 5 },
  exerciseTitle: { color: palette.text, fontSize: 18, fontWeight: '900', letterSpacing: -0.35 },
  exerciseProgress: { color: palette.muted, fontSize: 12, fontWeight: '800', backgroundColor: palette.surfaceRaised, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 9 },
  tableHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 7, gap: 8 },
  columnTitle: { flex: 1, textAlign: 'center', color: palette.muted, fontSize: 8, fontWeight: '900', letterSpacing: 0.7 },
  setColumn: { width: 34, flex: 0 },
  checkSpace: { width: 38 },
  setRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 8, borderRadius: 11 },
  setRowDone: { backgroundColor: palette.accentSoft },
  setNumber: { height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  setNumberDone: { backgroundColor: palette.accent },
  setNumberText: { color: palette.muted, fontWeight: '900', fontSize: 12 },
  setNumberTextDone: { color: '#FFFFFF' },
  inputWrap: { flex: 1, height: 44, borderRadius: 10, backgroundColor: palette.surfaceRaised, borderWidth: 1, borderColor: palette.line, flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  inputInvalid: { borderColor: palette.danger },
  input: { flex: 1, height: '100%', color: palette.text, textAlign: 'center', fontWeight: '900', fontSize: 14, paddingHorizontal: 4 },
  inputUnit: { color: palette.muted, fontSize: 8, fontWeight: '800' },
  check: { width: 38, height: 38, borderRadius: 10, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: palette.accent, borderColor: palette.accent },
  checkDisabled: { opacity: 0.35 },
  empty: { alignItems: 'center', paddingVertical: 18 },
  emptyTitle: { color: palette.text, fontSize: 16, fontWeight: '800', marginTop: 10 },
  emptyCopy: { color: palette.muted, textAlign: 'center', fontSize: 12, lineHeight: 18, marginTop: 6 },
  emptyButton: { width: '100%', marginTop: 16 },
  restCard: { alignItems: 'flex-start', borderLeftWidth: 3, borderLeftColor: palette.accent, paddingVertical: 24 },
  restIcon: { width: 52, height: 52, borderRadius: 15, backgroundColor: palette.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  restTitle: { color: palette.text, fontSize: 30, fontWeight: '900', letterSpacing: -1, marginTop: 13 },
  restCopy: { color: palette.muted, fontSize: 14, lineHeight: 21, marginTop: 8, maxWidth: 470 },
  nextCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nextIcon: { width: 42, height: 42, borderRadius: 11, backgroundColor: palette.accentSoft, alignItems: 'center', justifyContent: 'center' },
  nextTitle: { color: palette.text, fontSize: 15, fontWeight: '800', marginBottom: 3 },
});
