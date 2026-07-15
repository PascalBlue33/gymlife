import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { palette } from '@/components/gym-ui';
import { cycleScheduleDay, REST_DAY, SPLITS, WEEKDAYS, type SplitId, type TrainingSchedule } from '@/lib/training-plan';

export function SplitPicker({ value, onChange }: { value: SplitId; onChange: (split: SplitId) => void }) {
  return (
    <View style={styles.options}>
      {SPLITS.map((split) => {
        const selected = value === split.id;
        return (
          <Pressable key={split.id} onPress={() => onChange(split.id)} style={[styles.split, selected && styles.selected]}>
            <View style={styles.splitContent}>
              <Text style={styles.splitTitle}>{split.id}</Text>
              <Text style={styles.splitDescription}>{split.description}</Text>
            </View>
            <View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.radioDot} /> : null}</View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function WeekSchedule({ split, value, onChange }: { split: SplitId; value: TrainingSchedule; onChange: (schedule: TrainingSchedule) => void }) {
  return (
    <View>
      <Text style={styles.hint}>Tippe auf einen Tag, um Einheit oder Rest Day zu wechseln.</Text>
      <View style={styles.schedule}>
        {WEEKDAYS.map((day, index) => {
          const rest = value[day] === REST_DAY;
          return (
            <Pressable key={day} onPress={() => onChange(cycleScheduleDay(value, split, day))} style={[styles.dayRow, index === WEEKDAYS.length - 1 && styles.dayRowLast]}>
              <View style={[styles.dayIcon, rest && styles.dayIconRest]}>
                <MaterialIcons name={rest ? 'bedtime' : 'fitness-center'} size={17} color={rest ? palette.muted : palette.accent} />
              </View>
              <Text style={styles.day}>{day}</Text>
              <Text style={[styles.focus, rest && styles.focusRest]} numberOfLines={1}>{value[day]}</Text>
              <MaterialIcons name="unfold-more" size={18} color={palette.muted} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  options: { gap: 9 },
  split: { minHeight: 66, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface, borderRadius: 12, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 11 },
  selected: { borderColor: palette.accent, backgroundColor: palette.accentSoft },
  splitContent: { flex: 1 },
  splitTitle: { color: palette.text, fontSize: 14, fontWeight: '800' },
  splitDescription: { color: palette.muted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: palette.muted, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  radioSelected: { borderColor: palette.accent },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: palette.accent },
  hint: { color: palette.muted, fontSize: 12, lineHeight: 17, marginBottom: 10 },
  schedule: { borderWidth: 1, borderColor: palette.line, borderRadius: 12, overflow: 'hidden' },
  dayRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: palette.line, backgroundColor: palette.surface },
  dayRowLast: { borderBottomWidth: 0 },
  dayIcon: { width: 32, height: 32, borderRadius: 9, backgroundColor: palette.accentSoft, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  dayIconRest: { backgroundColor: palette.surfaceRaised },
  day: { width: 92, color: palette.text, fontSize: 12, fontWeight: '700' },
  focus: { flex: 1, color: palette.accent, fontSize: 12, fontWeight: '800', textAlign: 'right', marginRight: 5 },
  focusRest: { color: palette.muted },
});
