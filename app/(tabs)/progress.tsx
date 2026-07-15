import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card, GymScreen, LineChart, PageHeader, Pill, PrimaryButton, ProgressBar, SectionTitle, StorageNotice, gymStyles, palette } from '@/components/gym-ui';
import { useProfile } from '@/contexts/profile-context';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { normalizeDecimal, parseDecimal } from '@/lib/validation';
import { migrateWeightHistory, WEIGHT_HISTORY_KEY, type WeightEntry } from '@/lib/weight-history';

export default function ProgressScreen() {
  const { profile, saveProfile } = useProfile();
  const savedWeight = parseDecimal(profile.currentWeight) ?? 0;
  const savedGoal = parseDecimal(profile.targetWeight) ?? savedWeight;
  const [weight, setWeight] = useState(savedWeight);
  const [input, setInput] = useState(profile.currentWeight);
  const [editing, setEditing] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [weightHistory, setWeightHistory, historyHydrated, historyStorageError, retryHistoryWrite] = usePersistentState<WeightEntry[]>(WEIGHT_HISTORY_KEY, [], migrateWeightHistory);
  const goal = savedGoal;
  const start = parseDecimal(profile.initialWeight) ?? savedWeight;
  const visibleWeightHistory = weightHistory.slice(-12);
  const totalDistance = Math.abs(start - goal);
  const completedDistance = profile.goal === 'Zunehmen' ? weight - start : start - weight;
  const progress = totalDistance === 0 ? 100 : Math.max(0, Math.min(100, (completedDistance / totalDistance) * 100));
  const goalReached = profile.goal === 'Zunehmen' ? weight >= goal : weight <= goal;
  const parsedInput = parseDecimal(input);
  const inputError = input.length > 0 && (parsedInput === null || parsedInput < 30 || parsedInput > 350)
    ? 'Bitte gib ein Gewicht zwischen 30 und 350 kg ein.'
    : '';

  useEffect(() => {
    if (editing) return;
    setWeight(savedWeight);
    setInput(profile.currentWeight);
  }, [editing, profile.currentWeight, savedWeight]);

  useEffect(() => {
    if (!historyHydrated || historyStorageError || !start) return;
    setWeightHistory((current) => {
      if (current.length) return current;
      const initialDate = new Date();
      initialDate.setDate(initialDate.getDate() - 1);
      const entries: WeightEntry[] = [{ recordedAt: initialDate.toISOString(), weight: start }];
      if (savedWeight !== start) entries.push({ recordedAt: new Date().toISOString(), weight: savedWeight });
      return entries;
    });
  }, [historyHydrated, historyStorageError, savedWeight, setWeightHistory, start]);

  const save = async () => {
    if (parsedInput === null || inputError || !historyHydrated || historyStorageError) return;
    setSaveError('');
    try {
      const normalized = normalizeDecimal(input);
      await saveProfile({ ...profile, currentWeight: normalized });
      const recordedAt = new Date().toISOString();
      setWeightHistory((current) => {
        const latest = current.at(-1);
        if (!latest || !isSameLocalDay(latest.recordedAt, recordedAt)) {
          return [...current, { recordedAt, weight: parsedInput }];
        }
        if (latest.weight === parsedInput) return current;
        return [...current.slice(0, -1), { recordedAt, weight: parsedInput }];
      });
      setWeight(parsedInput);
      setInput(normalized);
      setEditing(false);
    } catch {
      setSaveError('Das Gewicht konnte nicht gespeichert werden. Bitte versuche es erneut.');
    }
  };

  return (
    <GymScreen>
      <PageHeader title="Körper" subtitle="Behalte Gewicht, Ziel und Entwicklung im Blick." />
      <StorageNotice message={historyStorageError} onRetry={retryHistoryWrite} />

      <Card style={styles.weightCard}>
        <View style={gymStyles.between}>
          <View><Text style={styles.smallLabel}>AKTUELLES GEWICHT</Text><View style={styles.weightRow}><Text style={styles.weight}>{weight.toFixed(1)}</Text><Text style={styles.unit}>kg</Text></View></View>
          <View style={styles.trend}><MaterialIcons name={weight >= start ? 'arrow-upward' : 'arrow-downward'} size={18} color={palette.accent} /><Text style={styles.trendText}>{(weight - start > 0 ? '+' : '')}{(weight - start).toFixed(1)} kg</Text></View>
        </View>
        <View style={styles.goalRow}><Text style={gymStyles.muted}>Start {start.toFixed(1)} kg</Text><Text style={gymStyles.muted}>Ziel <Text style={{ color: palette.text, fontWeight: '800' }}>{goal.toFixed(1)} kg</Text></Text></View>
        <ProgressBar value={progress} />
        <Text style={styles.goalCopy}>{goalReached ? <Text style={{ color: palette.accent, fontWeight: '900' }}>Ziel erreicht</Text> : <>Noch <Text style={{ color: palette.text, fontWeight: '900' }}>{Math.abs(weight - goal).toFixed(1)} kg</Text> bis zu deinem Ziel</>}</Text>
      </Card>

      {editing ? (
        <Card style={styles.editor}>
          <Text style={styles.editorTitle}>Wie viel wiegst du heute?</Text>
          <View style={[styles.weightInputWrap, inputError ? styles.inputError : null]}><TextInput value={input} onChangeText={setInput} maxLength={6} keyboardType="decimal-pad" selectTextOnFocus autoFocus style={styles.weightInput} /><Text style={styles.inputUnit}>kg</Text></View>
          {inputError ? <Text style={styles.errorText}>{inputError}</Text> : null}
          {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
          <PrimaryButton title="Gewicht speichern" icon="check" disabled={!input.trim() || Boolean(inputError) || !historyHydrated || Boolean(historyStorageError)} onPress={() => void save()} />
        </Card>
      ) : (
        <Pressable disabled={!historyHydrated || Boolean(historyStorageError)} onPress={() => setEditing(true)} style={[styles.logButton, (!historyHydrated || Boolean(historyStorageError)) && styles.disabled]}><MaterialIcons name="add" size={20} color="#FFFFFF" /><Text style={styles.logText}>Neues Gewicht erfassen</Text></Pressable>
      )}

      <SectionTitle title="Gewichtsentwicklung" action={<Pill color={palette.blue}>GESAMT</Pill>} />
      <Card>
        <View style={gymStyles.between}><View><Text style={gymStyles.label}>Veränderung</Text><Text style={[gymStyles.value, { marginTop: 4 }]}>{weight - start > 0 ? '+' : ''}{(weight - start).toFixed(1)} kg</Text></View><Text style={styles.goalBadge}>{profile.goal.toUpperCase()}</Text></View>
        <LineChart values={visibleWeightHistory.map((entry) => entry.weight)} color={palette.blue} target={goal} />
        <View style={styles.chartLabels}><Text style={gymStyles.muted}>{visibleWeightHistory[0] ? formatDate(visibleWeightHistory[0].recordedAt) : 'Start'}</Text><Text style={gymStyles.muted}>Heute</Text></View>
        <View style={styles.targetLegend}><View style={styles.targetLine} /><Text style={gymStyles.muted}>Ziel {goal.toFixed(1)} kg</Text></View>
      </Card>

    </GymScreen>
  );
}

const styles = StyleSheet.create({
  weightCard: { backgroundColor: palette.surface, borderLeftWidth: 3, borderLeftColor: palette.accent },
  smallLabel: { color: palette.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  weightRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 7 },
  weight: { color: palette.text, fontSize: 42, fontWeight: '900', letterSpacing: -2 },
  unit: { color: palette.muted, fontSize: 16, fontWeight: '700', marginBottom: 7, marginLeft: 5 },
  trend: { flexDirection: 'row', gap: 5, alignItems: 'center', padding: 9, borderRadius: 12, backgroundColor: palette.accentSoft },
  trendText: { color: palette.accent, fontWeight: '800', fontSize: 12 },
  goalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, marginBottom: 9 },
  goalCopy: { color: palette.muted, textAlign: 'center', marginTop: 14, fontSize: 13 },
  logButton: { marginTop: 12, height: 50, borderRadius: 12, backgroundColor: palette.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  disabled: { opacity: 0.4 },
  logText: { color: '#FFFFFF', fontWeight: '800' },
  editor: { marginTop: 12, gap: 13 },
  editorTitle: { color: palette.text, fontSize: 16, fontWeight: '800' },
  weightInputWrap: { height: 58, flexDirection: 'row', alignItems: 'center', backgroundColor: palette.surfaceRaised, borderRadius: 15, paddingHorizontal: 15 },
  weightInput: { color: palette.text, fontWeight: '900', fontSize: 24, flex: 1 },
  inputUnit: { color: palette.muted, fontWeight: '800' },
  inputError: { borderWidth: 1, borderColor: palette.danger },
  errorText: { color: palette.danger, fontSize: 12, lineHeight: 17 },
  chartLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  goalBadge: { color: palette.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  targetLegend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 12 },
  targetLine: { width: 22, height: 1, backgroundColor: palette.muted },
});

function formatDate(value: string) {
  return new Intl.DateTimeFormat('de-CH', { day: '2-digit', month: 'short' }).format(new Date(value));
}

function isSameLocalDay(first: string, second: string) {
  const firstDate = new Date(first);
  const secondDate = new Date(second);
  return firstDate.getFullYear() === secondDate.getFullYear()
    && firstDate.getMonth() === secondDate.getMonth()
    && firstDate.getDate() === secondDate.getDate();
}
