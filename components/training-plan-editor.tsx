import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { palette } from '@/components/gym-ui';
import {
  getSplit,
  WEEKDAYS,
  type PlannedExercise,
  type SplitId,
  type TrainingPlan,
  type TrainingSchedule,
} from '@/lib/training-plan';

type TrainingPlanEditorProps = {
  split: SplitId;
  schedule: TrainingSchedule;
  value: TrainingPlan;
  onChange: (plan: TrainingPlan) => void;
};

export function TrainingPlanEditor({ split, schedule, value, onChange }: TrainingPlanEditorProps) {
  const [newNames, setNewNames] = useState<Record<string, string>>({});

  const updateExercises = (focus: string, exercises: PlannedExercise[]) => {
    onChange({ ...value, [focus]: exercises });
  };

  const addExercise = (focus: string) => {
    const name = (newNames[focus] ?? '').trim();
    const exercises = value[focus] ?? [];
    if (name.length < 2 || exercises.length >= 20) return;
    updateExercises(focus, [...exercises, { id: createExerciseId(focus, value), name, sets: 3 }]);
    setNewNames((current) => ({ ...current, [focus]: '' }));
  };

  return (
    <View style={styles.units}>
      {getSplit(split).focuses.map((focus) => {
        const exercises = value[focus] ?? [];
        const plannedDays = WEEKDAYS.filter((day) => schedule[day] === focus);
        const newName = newNames[focus] ?? '';
        return (
          <View key={focus} style={styles.unitCard}>
            <View style={styles.unitHeader}>
              <View style={styles.unitIcon}><MaterialIcons name="fitness-center" size={18} color={palette.accent} /></View>
              <View style={styles.unitHeading}>
                <Text style={styles.unitTitle}>{focus}</Text>
                <Text style={styles.unitDays} numberOfLines={1}>
                  {plannedDays.length ? plannedDays.join(' · ') : 'Aktuell nicht eingeplant'}
                </Text>
              </View>
              <Text style={styles.exerciseCount}>{exercises.length} {exercises.length === 1 ? 'ÜBUNG' : 'ÜBUNGEN'}</Text>
            </View>

            <View style={styles.exerciseList}>
              {exercises.map((exercise, index) => (
                <View key={exercise.id} style={[styles.exerciseRow, index > 0 && styles.exerciseBorder]}>
                  <TextInput
                    accessibilityLabel={`Name der Übung ${index + 1} in ${focus}`}
                    value={exercise.name}
                    onChangeText={(name) => updateExercises(focus, exercises.map((item) => item.id === exercise.id ? { ...item, name } : item))}
                    maxLength={60}
                    placeholder="Übungsname"
                    placeholderTextColor={palette.muted}
                    style={styles.nameInput}
                  />
                  <View style={styles.setControl}>
                    <Pressable
                      accessibilityLabel={`Weniger Sätze für ${exercise.name}`}
                      disabled={exercise.sets <= 1}
                      onPress={() => updateSets(focus, exercise, -1, value, updateExercises)}
                      style={[styles.setButton, exercise.sets <= 1 && styles.disabled]}>
                      <MaterialIcons name="remove" size={16} color={palette.text} />
                    </Pressable>
                    <View style={styles.setValue}>
                      <Text style={styles.setNumber}>{exercise.sets}</Text>
                      <Text style={styles.setLabel}>SÄTZE</Text>
                    </View>
                    <Pressable
                      accessibilityLabel={`Mehr Sätze für ${exercise.name}`}
                      disabled={exercise.sets >= 20}
                      onPress={() => updateSets(focus, exercise, 1, value, updateExercises)}
                      style={[styles.setButton, exercise.sets >= 20 && styles.disabled]}>
                      <MaterialIcons name="add" size={16} color={palette.text} />
                    </Pressable>
                  </View>
                  <Pressable
                    accessibilityLabel={`${exercise.name || 'Übung'} entfernen`}
                    onPress={() => updateExercises(focus, exercises.filter((item) => item.id !== exercise.id))}
                    hitSlop={6}
                    style={styles.deleteButton}>
                    <MaterialIcons name="delete-outline" size={19} color={palette.muted} />
                  </Pressable>
                </View>
              ))}
            </View>

            <View style={styles.addRow}>
              <TextInput
                value={newName}
                onChangeText={(name) => setNewNames((current) => ({ ...current, [focus]: name }))}
                onSubmitEditing={() => addExercise(focus)}
                maxLength={60}
                editable={exercises.length < 20}
                placeholder="Übung hinzufügen"
                placeholderTextColor={palette.muted}
                returnKeyType="done"
                style={styles.addInput}
              />
              <Pressable
                accessibilityLabel={`Übung zu ${focus} hinzufügen`}
                disabled={newName.trim().length < 2 || exercises.length >= 20}
                onPress={() => addExercise(focus)}
                style={[styles.addButton, (newName.trim().length < 2 || exercises.length >= 20) && styles.disabled]}>
                <MaterialIcons name="add" size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function updateSets(
  focus: string,
  exercise: PlannedExercise,
  delta: number,
  plan: TrainingPlan,
  updateExercises: (focus: string, exercises: PlannedExercise[]) => void,
) {
  const exercises = plan[focus] ?? [];
  const sets = Math.min(20, Math.max(1, exercise.sets + delta));
  updateExercises(focus, exercises.map((item) => item.id === exercise.id ? { ...item, sets } : item));
}

function createExerciseId(focus: string, plan: TrainingPlan) {
  const prefix = focus
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'exercise';
  const usedIds = new Set(Object.values(plan).flat().map((exercise) => exercise.id));
  let id = `${prefix}-${Date.now().toString(36)}`;
  let suffix = 2;
  while (usedIds.has(id)) id = `${prefix}-${Date.now().toString(36)}-${suffix++}`;
  return id;
}

const styles = StyleSheet.create({
  units: { gap: 14 },
  unitCard: { borderWidth: 1, borderColor: palette.line, borderRadius: 14, backgroundColor: palette.surface, overflow: 'hidden' },
  unitHeader: { minHeight: 70, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  unitIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: palette.accentSoft, alignItems: 'center', justifyContent: 'center' },
  unitHeading: { flex: 1 },
  unitTitle: { color: palette.text, fontSize: 15, fontWeight: '800', marginBottom: 3 },
  unitDays: { color: palette.muted, fontSize: 10, lineHeight: 14 },
  exerciseCount: { color: palette.muted, fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  exerciseList: { borderTopWidth: 1, borderTopColor: palette.line, paddingHorizontal: 12 },
  exerciseRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  exerciseBorder: { borderTopWidth: 1, borderTopColor: palette.line },
  nameInput: { flex: 1, minWidth: 90, height: 42, borderRadius: 9, backgroundColor: palette.background, borderWidth: 1, borderColor: palette.line, color: palette.text, fontSize: 13, fontWeight: '700', paddingHorizontal: 10 },
  setControl: { flexDirection: 'row', alignItems: 'center', height: 42, borderRadius: 9, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.background, overflow: 'hidden' },
  setButton: { width: 29, height: 42, alignItems: 'center', justifyContent: 'center' },
  setValue: { width: 40, alignItems: 'center', justifyContent: 'center' },
  setNumber: { color: palette.text, fontSize: 13, lineHeight: 15, fontWeight: '900' },
  setLabel: { color: palette.muted, fontSize: 6, lineHeight: 9, fontWeight: '900', letterSpacing: 0.5 },
  deleteButton: { width: 27, height: 40, alignItems: 'center', justifyContent: 'center' },
  addRow: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: palette.line },
  addInput: { flex: 1, height: 44, borderRadius: 10, backgroundColor: palette.background, borderWidth: 1, borderColor: palette.line, color: palette.text, fontSize: 13, paddingHorizontal: 12 },
  addButton: { width: 44, height: 44, borderRadius: 10, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
});
