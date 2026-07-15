import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Card, CircleButton, GymScreen, PageHeader, Pill, ProgressBar, SectionTitle, StorageNotice, gymStyles, palette } from '@/components/gym-ui';
import { useProfile } from '@/contexts/profile-context';
import { useCurrentDate } from '@/hooks/use-current-date';
import { usePersistentState } from '@/hooks/use-persistent-state';
import {
  getNextTraining,
  getTodaySchedule,
  REST_DAY,
  WEEKDAYS,
  type TrainingSchedule,
} from '@/lib/training-plan';
import { migrateWorkoutHistory, WORKOUT_HISTORY_KEY, type WorkoutRecord } from '@/lib/workout-history';

export default function HomeScreen() {
  const router = useRouter();
  const { profile } = useProfile();
  const now = useCurrentDate();
  const [history, , historyHydrated, historyStorageError, retryHistoryWrite] = usePersistentState<WorkoutRecord[]>(
    WORKOUT_HISTORY_KEY,
    [],
    migrateWorkoutHistory,
  );
  const today = getTodaySchedule(profile.schedule, now);
  const todayExercises = today.focus === REST_DAY ? [] : profile.trainingPlan[today.focus] ?? [];
  const todaySetCount = todayExercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  const nextTrainingDay = getNextTraining(profile.schedule, now);
  const nextTrainingExercises = nextTrainingDay ? profile.trainingPlan[nextTrainingDay.focus] ?? [] : [];
  const nextTraining = nextTrainingDay ? {
    ...nextTrainingDay,
    label: nextTrainingDay.offset === 1 ? 'Morgen' : nextTrainingDay.day,
    exerciseCount: nextTrainingExercises.length,
    setCount: nextTrainingExercises.reduce((sum, exercise) => sum + exercise.sets, 0),
  } : null;
  const startOfWeek = getStartOfWeek(now);
  const weeklyRecords = history.filter((record) => {
    const timestamp = Date.parse(record.completedAt);
    return timestamp >= startOfWeek.getTime() && timestamp <= now.getTime();
  });
  const weekDays = getWeekOverview(profile.schedule, weeklyRecords, startOfWeek, now);
  const plannedTrainingDays = weekDays.filter((item) => item.training).length;
  const completedTrainingDays = weekDays.filter((item) => item.training && item.completed).length;
  const weeklyProgress = plannedTrainingDays ? (completedTrainingDays / plannedTrainingDays) * 100 : 0;
  const weeklySets = weeklyRecords.reduce((sum, record) => sum + record.setCount, 0);
  const weeklyVolume = weeklyRecords.reduce((sum, record) => sum + record.volume, 0);
  const latestWorkout = history
    .filter((record) => Date.parse(record.completedAt) <= now.getTime())
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))[0];

  return (
    <GymScreen>
      <PageHeader
        title={'Hallo' + (profile.name ? ', ' + profile.name : '') + '!'}
        action={<CircleButton icon="person-outline" accessibilityLabel="Profil öffnen" onPress={() => router.push('/profile')} />}
      />
      <StorageNotice message={historyStorageError} onRetry={retryHistoryWrite} />

      <Card style={[styles.todayCard, today.focus === REST_DAY ? styles.todayCardRest : {}]}>
        <View style={gymStyles.between}>
          <Text style={styles.kicker}>HEUTE · {today.day.toUpperCase()}</Text>
          <Pill color={today.focus === REST_DAY ? palette.muted : palette.accent}>
            {today.focus === REST_DAY ? 'REGENERATION' : 'TRAINING'}
          </Pill>
        </View>
        <Text style={styles.todayTitle}>{today.focus}</Text>

        {today.focus === REST_DAY ? (
          <>
            <Text style={styles.todayCopy}>Heute steht Erholung auf deinem Plan.</Text>
            {nextTraining ? (
              <View style={styles.nextTraining}>
                <View style={styles.nextIcon}><MaterialIcons name="fitness-center" size={18} color={palette.accent} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nextLabel}>NÄCHSTE EINHEIT · {nextTraining.label.toUpperCase()}</Text>
                  <Text style={styles.nextTitle}>{nextTraining.focus}</Text>
                  <Text style={styles.nextMeta}>{nextTraining.exerciseCount} Übungen · {nextTraining.setCount} Sätze</Text>
                </View>
              </View>
            ) : null}
          </>
        ) : (
          <>
            <Text style={styles.todayCopy}>{todayExercises.length} Übungen · {todaySetCount} Sätze</Text>
            <View style={styles.exerciseList}>
              {todayExercises.slice(0, 4).map((exercise, index) => (
                <View key={exercise.id} style={[styles.exerciseRow, index > 0 && styles.exerciseBorder]}>
                  <View style={styles.exerciseNumber}><Text style={styles.exerciseNumberText}>{index + 1}</Text></View>
                  <Text style={styles.exerciseName} numberOfLines={1}>{exercise.name}</Text>
                  <Text style={styles.exerciseSets}>{exercise.sets} {exercise.sets === 1 ? 'Satz' : 'Sätze'}</Text>
                </View>
              ))}
              {!todayExercises.length ? <Text style={styles.noExercises}>Für diese Einheit sind noch keine Übungen geplant.</Text> : null}
              {todayExercises.length > 4 ? <Text style={styles.moreExercises}>+ {todayExercises.length - 4} weitere Übungen</Text> : null}
            </View>
          </>
        )}
      </Card>

      <SectionTitle title="Deine Woche" />
      <Card style={styles.weekCard}>
        <View style={gymStyles.between}>
          <Text style={styles.weekLabel}>PLANFORTSCHRITT</Text>
          <Text style={styles.weekProgress}>{completedTrainingDays} / {plannedTrainingDays} Trainingstage</Text>
        </View>
        <View style={styles.progressSpacing}><ProgressBar value={weeklyProgress} /></View>

        <View style={styles.weekDays}>
          {weekDays.map((item) => (
            <View key={item.day} style={styles.weekDay}>
              <Text style={[styles.weekDayName, item.today && styles.weekDayNameToday]}>{item.day.slice(0, 2).toUpperCase()}</Text>
              <View style={[
                styles.weekDayCircle,
                item.training && styles.weekDayTraining,
                item.completed && styles.weekDayCompleted,
                item.today && styles.weekDayToday,
              ]}>
                <MaterialIcons
                  name={item.completed ? 'check' : item.training ? 'fitness-center' : 'bedtime'}
                  size={item.training ? 14 : 13}
                  color={item.completed ? '#FFFFFF' : item.training ? palette.text : palette.muted}
                />
              </View>
              <Text style={[styles.weekFocus, item.today && styles.weekFocusToday]} numberOfLines={1}>{shortFocus(item.focus)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.weekMetrics}>
          <WeekMetric value={String(weeklyRecords.length)} label="WORKOUTS" />
          <WeekMetric value={String(weeklySets)} label="SÄTZE" />
          <WeekMetric value={formatCompactVolume(weeklyVolume) + ' kg'} label="VOLUMEN" last />
        </View>
      </Card>

      {historyHydrated && latestWorkout ? (
        <>
          <SectionTitle title="Letzte Einheit" />
          <Card style={styles.latestCard}>
            <View style={styles.latestHeader}>
              <View style={styles.latestIcon}><MaterialIcons name="bolt" size={21} color={palette.accent} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.latestTitle}>{latestWorkout.focus ?? 'Workout'}</Text>
                <Text style={gymStyles.muted}>{formatRelativeDate(latestWorkout.completedAt, now)}</Text>
              </View>
            </View>
            {latestWorkout.exercises.length ? (
              <Text style={styles.latestExercises} numberOfLines={2}>
                {latestWorkout.exercises.map((exercise) => exercise.name).join(' · ')}
              </Text>
            ) : null}
            <View style={styles.latestMetrics}>
              <LatestMetric value={formatDuration(latestWorkout.durationSeconds)} label="DAUER" />
              <LatestMetric value={String(latestWorkout.setCount)} label="SÄTZE" />
              <LatestMetric value={formatCompactVolume(latestWorkout.volume) + ' kg'} label="VOLUMEN" />
            </View>
          </Card>
        </>
      ) : null}
    </GymScreen>
  );
}

function WeekMetric({ value, label, last = false }: { value: string; label: string; last?: boolean }) {
  return (
    <View style={[styles.weekMetric, last ? styles.weekMetricLast : null]}>
      <Text style={styles.weekMetricValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function LatestMetric({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.latestMetric}>
      <Text style={styles.latestMetricValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function getStartOfWeek(date: Date) {
  const start = new Date(date);
  const day = start.getDay() || 7;
  start.setDate(start.getDate() - day + 1);
  start.setHours(0, 0, 0, 0);
  return start;
}

function getWeekOverview(schedule: TrainingSchedule, records: WorkoutRecord[], start: Date, today: Date) {
  return WEEKDAYS.map((day, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const focus = schedule[day];
    return {
      day,
      focus,
      training: focus !== REST_DAY,
      completed: records.some((record) => isSameLocalDay(new Date(record.completedAt), date)),
      today: isSameLocalDay(date, today),
    };
  });
}

function isSameLocalDay(first: Date, second: Date) {
  return first.getFullYear() === second.getFullYear()
    && first.getMonth() === second.getMonth()
    && first.getDate() === second.getDate();
}

function shortFocus(focus: string) {
  const labels: Record<string, string> = {
    [REST_DAY]: 'REST',
    Ganzkörper: 'GK',
    Oberkörper: 'OK',
    Unterkörper: 'UK',
    'Brust & Rücken': 'B/R',
    'Schultern & Arme': 'S/A',
    Schultern: 'SCH',
    Rücken: 'RÜ',
  };
  return labels[focus] ?? focus.slice(0, 4).toUpperCase();
}

function formatDuration(seconds: number) {
  if (seconds < 60) return seconds + ' s';
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? minutes + ' min' : Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min';
}

function formatCompactVolume(value: number) {
  if (value >= 1_000_000) return (value / 1_000_000).toLocaleString('de-CH', { maximumFractionDigits: 1 }) + 'M';
  if (value >= 1_000) return (value / 1_000).toLocaleString('de-CH', { maximumFractionDigits: 1 }) + 'k';
  return Math.round(value).toLocaleString('de-CH');
}

function formatRelativeDate(value: string, today: Date) {
  const date = new Date(value);
  if (isSameLocalDay(date, today)) return 'Heute';
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (isSameLocalDay(date, yesterday)) return 'Gestern';
  return new Intl.DateTimeFormat('de-CH', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

const styles = StyleSheet.create({
  todayCard: { backgroundColor: palette.surface, borderLeftWidth: 3, borderLeftColor: palette.accent },
  todayCardRest: { borderLeftColor: palette.muted },
  kicker: { color: palette.muted, fontSize: 10, fontWeight: '900', letterSpacing: 1.3 },
  todayTitle: { color: palette.text, fontSize: 29, lineHeight: 34, fontWeight: '900', letterSpacing: -1, marginTop: 20 },
  todayCopy: { color: palette.muted, fontSize: 13, marginTop: 5 },
  exerciseList: { marginTop: 18, borderTopWidth: 1, borderTopColor: palette.line },
  exerciseRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 },
  exerciseBorder: { borderTopWidth: 1, borderTopColor: palette.line },
  exerciseNumber: { width: 25, height: 25, borderRadius: 8, backgroundColor: palette.accentSoft, alignItems: 'center', justifyContent: 'center' },
  exerciseNumberText: { color: palette.accent, fontSize: 10, fontWeight: '900' },
  exerciseName: { flex: 1, color: palette.text, fontSize: 13, fontWeight: '700' },
  exerciseSets: { color: palette.muted, fontSize: 11, fontWeight: '700' },
  noExercises: { color: palette.muted, fontSize: 12, lineHeight: 18, paddingVertical: 16 },
  moreExercises: { color: palette.accent, fontSize: 11, fontWeight: '800', paddingTop: 11, borderTopWidth: 1, borderTopColor: palette.line },
  nextTraining: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, paddingTop: 18, borderTopWidth: 1, borderTopColor: palette.line },
  nextIcon: { width: 42, height: 42, borderRadius: 11, backgroundColor: palette.accentSoft, alignItems: 'center', justifyContent: 'center' },
  nextLabel: { color: palette.accent, fontSize: 8, fontWeight: '900', letterSpacing: 0.8, marginBottom: 4 },
  nextTitle: { color: palette.text, fontSize: 15, fontWeight: '800' },
  nextMeta: { color: palette.muted, fontSize: 10, marginTop: 3 },
  weekCard: { paddingHorizontal: 14 },
  weekLabel: { color: palette.muted, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  weekProgress: { color: palette.text, fontSize: 11, fontWeight: '800' },
  progressSpacing: { marginTop: 11 },
  weekDays: { flexDirection: 'row', marginTop: 19 },
  weekDay: { flex: 1, alignItems: 'center' },
  weekDayName: { color: palette.muted, fontSize: 8, fontWeight: '900', letterSpacing: 0.5, marginBottom: 7 },
  weekDayNameToday: { color: palette.accent },
  weekDayCircle: { width: 30, height: 30, borderRadius: 10, backgroundColor: palette.background, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center' },
  weekDayTraining: { backgroundColor: palette.surfaceRaised },
  weekDayCompleted: { backgroundColor: palette.accent, borderColor: palette.accent },
  weekDayToday: { borderColor: palette.accent, borderWidth: 2 },
  weekFocus: { color: palette.muted, fontSize: 7, fontWeight: '800', marginTop: 6, maxWidth: '100%' },
  weekFocusToday: { color: palette.text },
  weekMetrics: { flexDirection: 'row', marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: palette.line },
  weekMetric: { flex: 1, alignItems: 'center', borderRightWidth: 1, borderRightColor: palette.line, paddingHorizontal: 4 },
  weekMetricLast: { borderRightWidth: 0 },
  weekMetricValue: { color: palette.text, fontSize: 19, fontWeight: '900', letterSpacing: -0.5, maxWidth: '100%' },
  metricLabel: { color: palette.muted, fontSize: 8, fontWeight: '900', letterSpacing: 0.8, marginTop: 4 },
  latestCard: { paddingVertical: 16 },
  latestHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  latestIcon: { width: 42, height: 42, borderRadius: 11, backgroundColor: palette.accentSoft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.dangerLine },
  latestTitle: { color: palette.text, fontSize: 16, fontWeight: '900', marginBottom: 3 },
  latestExercises: { color: palette.muted, fontSize: 11, lineHeight: 17, marginTop: 13 },
  latestMetrics: { flexDirection: 'row', marginTop: 16, paddingTop: 15, borderTopWidth: 1, borderTopColor: palette.line },
  latestMetric: { flex: 1, paddingRight: 8 },
  latestMetricValue: { color: palette.text, fontSize: 17, fontWeight: '900', maxWidth: '100%' },
});
