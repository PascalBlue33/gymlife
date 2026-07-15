import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card, GymScreen, LineChart, PageHeader, SectionTitle, StorageNotice, gymStyles, palette } from '@/components/gym-ui';
import { useProfile } from '@/contexts/profile-context';
import { useCurrentDate } from '@/hooks/use-current-date';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { parseDecimal } from '@/lib/validation';
import { migrateWorkoutHistory, WORKOUT_HISTORY_KEY, type WorkoutRecord } from '@/lib/workout-history';
import { migrateWeightHistory, WEIGHT_HISTORY_KEY, type WeightEntry } from '@/lib/weight-history';

type Period = '7 Tage' | '30 Tage' | '1 Jahr';

type ExercisePoint = {
  completedAt: string;
  bestWeight: number;
  volume: number;
  reps: number;
};

export default function StatsScreen() {
  const { profile } = useProfile();
  const now = useCurrentDate();
  const [period, setPeriod] = useState<Period>('30 Tage');
  const [requestedExerciseId, setRequestedExerciseId] = useState('');
  const [history, , historyHydrated, historyStorageError, retryHistoryWrite] = usePersistentState<WorkoutRecord[]>(WORKOUT_HISTORY_KEY, [], migrateWorkoutHistory);
  const [weightHistory, , weightHistoryHydrated, weightStorageError, retryWeightWrite] = usePersistentState<WeightEntry[]>(WEIGHT_HISTORY_KEY, [], migrateWeightHistory);
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - (period === '7 Tage' ? 7 : period === '30 Tage' ? 30 : 365));
  const records = history
    .filter((record) => {
      const timestamp = Date.parse(record.completedAt);
      return timestamp >= cutoff.getTime() && timestamp <= now.getTime();
    })
    .sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt));
  const volume = records.reduce((sum, record) => sum + record.volume, 0);
  const currentWeight = parseDecimal(profile.currentWeight);
  const periodWeightHistory = weightHistory
    .filter((entry) => {
      const timestamp = Date.parse(entry.recordedAt);
      return timestamp >= cutoff.getTime() && timestamp <= now.getTime();
    })
    .slice(-12);
  const weightValues = periodWeightHistory.length
    ? periodWeightHistory.map((entry) => entry.weight)
    : currentWeight === null ? [] : [currentWeight];
  const weightChange = weightValues.length > 1 ? weightValues.at(-1)! - weightValues[0] : null;
  const workoutVolumeValues = records.slice(-10).map((record) => record.volume);
  const hydrated = historyHydrated && weightHistoryHydrated;
  const storageError = historyStorageError ?? weightStorageError;
  const retryStorageWrite = () => {
    if (historyStorageError) retryHistoryWrite();
    if (weightStorageError) retryWeightWrite();
  };

  const exerciseOptions = getExerciseOptions(records);
  const selectedExerciseId = exerciseOptions.some((exercise) => exercise.id === requestedExerciseId)
    ? requestedExerciseId
    : exerciseOptions[0]?.id;
  const selectedExercise = exerciseOptions.find((exercise) => exercise.id === selectedExerciseId);
  const exercisePoints = selectedExerciseId ? getExercisePoints(records, selectedExerciseId) : [];
  const firstExercisePoint = exercisePoints[0];
  const latestExercisePoint = exercisePoints.at(-1);
  const bestWeightValues = exercisePoints.map((point) => point.bestWeight);
  const exerciseVolumeValues = exercisePoints.map((point) => point.volume);
  const bestWeightChange = firstExercisePoint && latestExercisePoint && exercisePoints.length > 1
    ? latestExercisePoint.bestWeight - firstExercisePoint.bestWeight
    : null;
  const personalBest = selectedExerciseId ? getPersonalBest(history, selectedExerciseId) : null;
  const exerciseReps = exercisePoints.reduce((sum, point) => sum + point.reps, 0);
  const exerciseVolume = exercisePoints.reduce((sum, point) => sum + point.volume, 0);

  return (
    <GymScreen>
      <PageHeader title="Statistics" subtitle="Deine Entwicklung bei Übungen, Volumen und Körpergewicht." />
      <StorageNotice message={storageError} onRetry={retryStorageWrite} />

      <View style={styles.period}>
        {(['7 Tage', '30 Tage', '1 Jahr'] as const).map((item) => (
          <Pressable key={item} onPress={() => setPeriod(item)} style={[styles.periodItem, period === item && styles.periodActive]}>
            <Text style={[styles.periodText, period === item && styles.periodActiveText]}>{item}</Text>
          </Pressable>
        ))}
      </View>

      {!hydrated ? <Card><Text style={gymStyles.muted}>Daten werden geladen …</Text></Card> : null}

      {hydrated && !records.length ? (
        <Card>
          <View style={styles.empty}>
            <MaterialIcons name="bar-chart" size={28} color={palette.muted} />
            <Text style={styles.emptyTitle}>Noch keine Statistiken</Text>
            <Text style={styles.emptyText}>Nach deinem ersten abgeschlossenen Workout erscheinen hier automatisch deine Fortschrittsdaten.</Text>
          </View>
        </Card>
      ) : null}

      {hydrated && records.length ? <>
        <SectionTitle title="Übungsfortschritt" />
        {exerciseOptions.length ? <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.exerciseSelector}>
            {exerciseOptions.map((exercise) => (
              <Pressable
                key={exercise.id}
                onPress={() => setRequestedExerciseId(exercise.id)}
                style={[styles.exerciseOption, exercise.id === selectedExerciseId && styles.exerciseOptionActive]}>
                <Text style={[styles.exerciseOptionText, exercise.id === selectedExerciseId && styles.exerciseOptionTextActive]}>{exercise.name}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.performanceMetrics}>
            <PerformanceMetric label="AKTUELL" value={latestExercisePoint ? `${formatWeight(latestExercisePoint.bestWeight)} kg` : '–'} />
            <PerformanceMetric label="VERÄNDERUNG" value={formatWeightChange(bestWeightChange)} accent={bestWeightChange !== null && bestWeightChange > 0} />
            <PerformanceMetric label="BESTWERT" value={personalBest === null ? '–' : `${formatWeight(personalBest)} kg`} />
            <PerformanceMetric label="WIEDERHOLUNGEN" value={formatVolume(exerciseReps)} />
          </View>

          <Card style={styles.performanceCard}>
            <View style={gymStyles.between}>
              <View><Text style={gymStyles.label}>Bestgewicht · {selectedExercise?.name}</Text><Text style={styles.performanceValue}>{latestExercisePoint ? `${formatWeight(latestExercisePoint.bestWeight)} kg` : '–'}</Text></View>
              {bestWeightChange !== null ? <View style={[styles.changeBadge, bestWeightChange > 0 && styles.changeBadgePositive]}><Text style={[styles.changeText, bestWeightChange > 0 && styles.changeTextPositive]}>{formatWeightChange(bestWeightChange)}</Text></View> : null}
            </View>
            <LineChart values={bestWeightValues} />
            <ChartDateLabels points={exercisePoints} />
          </Card>

          <Card style={styles.performanceCard}>
            <View style={gymStyles.between}>
              <View><Text style={gymStyles.label}>Übungsvolumen · {selectedExercise?.name}</Text><Text style={styles.performanceValue}>{formatVolume(exerciseVolume)} kg</Text></View>
              <Text style={styles.chartHint}>IM ZEITRAUM</Text>
            </View>
            <LineChart values={exerciseVolumeValues} color={palette.blue} />
            <ChartDateLabels points={exercisePoints} />
          </Card>
        </> : (
          <Card>
            <View style={styles.detailEmpty}>
              <MaterialIcons name="query-stats" size={24} color={palette.muted} />
              <View style={{ flex: 1 }}><Text style={styles.detailEmptyTitle}>Noch keine Übungsdaten</Text><Text style={gymStyles.muted}>Ältere Workouts bleiben im Gesamtvolumen erhalten. Nach dem nächsten Training erscheinen hier Gewicht und Volumen pro Übung.</Text></View>
            </View>
          </Card>
        )}

        <SectionTitle title="Trainingsvolumen" />
        <Card>
          <View style={gymStyles.between}><Text style={gymStyles.label}>Bewegtes Gewicht</Text><Text style={styles.chartValue}>{formatVolume(volume)} kg</Text></View>
          <LineChart values={workoutVolumeValues} />
          <View style={styles.chartLabels}><Text style={gymStyles.muted}>{formatDateShort(records[Math.max(0, records.length - 10)].completedAt)}</Text><Text style={gymStyles.muted}>{formatDateShort(records.at(-1)!.completedAt)}</Text></View>
        </Card>

      </> : null}

      {hydrated ? <>
        <SectionTitle title="Körperentwicklung" />
        <Card>
          <View style={gymStyles.between}>
            <View><Text style={gymStyles.label}>{profile.goal}</Text><Text style={[gymStyles.value, { marginTop: 5 }]}>{weightChange === null ? '–' : `${weightChange > 0 ? '+' : ''}${weightChange.toFixed(1)} kg`}</Text></View>
            <Text style={styles.chartHint}>IM ZEITRAUM</Text>
          </View>
          {weightValues.length ? <LineChart values={weightValues} color={palette.blue} target={parseDecimal(profile.targetWeight) ?? undefined} /> : null}
          <View style={styles.chartLabels}>
            <Text style={gymStyles.muted}>{periodWeightHistory[0] ? formatDateShort(periodWeightHistory[0].recordedAt) : 'Aktuell'}</Text>
            <Text style={gymStyles.muted}>{periodWeightHistory.at(-1) ? formatDateShort(periodWeightHistory.at(-1)!.recordedAt) : 'Heute'}</Text>
          </View>
        </Card>
      </> : null}
    </GymScreen>
  );
}

function PerformanceMetric({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return <Card style={styles.performanceMetric}><Text style={styles.performanceMetricLabel}>{label}</Text><Text style={[styles.performanceMetricValue, accent && styles.performanceMetricValueAccent]}>{value}</Text></Card>;
}

function ChartDateLabels({ points }: { points: ExercisePoint[] }) {
  if (!points.length) return null;
  return <View style={styles.chartLabels}><Text style={gymStyles.muted}>{formatDateShort(points[0].completedAt)}</Text><Text style={gymStyles.muted}>{formatDateShort(points.at(-1)!.completedAt)}</Text></View>;
}

function getExerciseOptions(records: WorkoutRecord[]) {
  const exercises = new Map<string, string>();
  records.forEach((record) => record.exercises.forEach((exercise) => exercises.set(exercise.exerciseId, exercise.name)));
  return [...exercises].map(([id, name]) => ({ id, name }));
}

function getExercisePoints(records: WorkoutRecord[], exerciseId: string): ExercisePoint[] {
  return records.flatMap((record): ExercisePoint[] => {
    const sets = record.exercises
      .filter((exercise) => exercise.exerciseId === exerciseId)
      .flatMap((exercise) => exercise.sets);
    if (!sets.length) return [];

    return [{
      completedAt: record.completedAt,
      bestWeight: Math.max(...sets.map((set) => set.weightKg)),
      volume: sets.reduce((sum, set) => sum + set.weightKg * set.reps, 0),
      reps: sets.reduce((sum, set) => sum + set.reps, 0),
    }];
  });
}

function getPersonalBest(records: WorkoutRecord[], exerciseId: string) {
  const weights = records.flatMap((record) => record.exercises
    .filter((exercise) => exercise.exerciseId === exerciseId)
    .flatMap((exercise) => exercise.sets.map((set) => set.weightKg)));
  return weights.length ? Math.max(...weights) : null;
}

function formatDateShort(value: string) {
  return new Intl.DateTimeFormat('de-CH', { day: '2-digit', month: 'short' }).format(new Date(value));
}

function formatWeight(value: number) {
  return value.toLocaleString('de-CH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function formatVolume(value: number) {
  return Math.round(value).toLocaleString('de-CH');
}

function formatWeightChange(value: number | null) {
  if (value === null) return '–';
  return `${value > 0 ? '+' : ''}${formatWeight(value)} kg`;
}

const styles = StyleSheet.create({
  period: { flexDirection: 'row', height: 44, backgroundColor: palette.surface, padding: 4, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: palette.line },
  periodItem: { flex: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  periodActive: { backgroundColor: palette.accent },
  periodText: { color: palette.muted, fontSize: 12, fontWeight: '700' },
  periodActiveText: { color: '#FFFFFF' },
  empty: { alignItems: 'center', paddingVertical: 18 },
  emptyTitle: { color: palette.text, fontSize: 17, fontWeight: '800', marginTop: 12 },
  emptyText: { color: palette.muted, textAlign: 'center', fontSize: 13, lineHeight: 19, marginTop: 7, maxWidth: 380 },
  exerciseSelector: { gap: 8, paddingRight: 18, paddingBottom: 12 },
  exerciseOption: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 11, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line },
  exerciseOptionActive: { backgroundColor: palette.accentSoft, borderColor: palette.accent },
  exerciseOptionText: { color: palette.muted, fontSize: 12, fontWeight: '800' },
  exerciseOptionTextActive: { color: palette.text },
  performanceMetrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  performanceMetric: { width: '48.5%', minHeight: 91, justifyContent: 'space-between' },
  performanceMetricLabel: { color: palette.muted, fontSize: 9, fontWeight: '900', letterSpacing: 0.9 },
  performanceMetricValue: { color: palette.text, fontSize: 19, fontWeight: '900', marginTop: 12 },
  performanceMetricValueAccent: { color: palette.accent },
  performanceCard: { marginBottom: 10 },
  performanceValue: { color: palette.text, fontSize: 22, fontWeight: '900', marginTop: 6 },
  changeBadge: { backgroundColor: palette.surfaceRaised, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 6 },
  changeBadgePositive: { backgroundColor: palette.accentSoft },
  changeText: { color: palette.muted, fontSize: 11, fontWeight: '800' },
  changeTextPositive: { color: palette.accent },
  chartHint: { color: palette.muted, fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  detailEmpty: { flexDirection: 'row', alignItems: 'flex-start', gap: 13 },
  detailEmptyTitle: { color: palette.text, fontSize: 15, fontWeight: '800', marginBottom: 5 },
  chartLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  chartValue: { color: palette.text, fontSize: 13, fontWeight: '800' },
});
