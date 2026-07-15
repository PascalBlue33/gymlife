import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card, GymScreen, PageHeader, PrimaryButton, SectionTitle, gymStyles, palette } from '@/components/gym-ui';
import { SplitPicker, WeekSchedule } from '@/components/training-schedule';
import { TrainingPlanEditor } from '@/components/training-plan-editor';
import { type Profile, useProfile } from '@/contexts/profile-context';
import { createDefaultSchedule, createDefaultTrainingPlan } from '@/lib/training-plan';
import { normalizeProfile, validateProfile } from '@/lib/validation';

const goals: Profile['goal'][] = ['Zunehmen', 'Abnehmen'];

export default function ProfileScreen() {
  const router = useRouter();
  const { profile, saveProfile, deleteAllData } = useProfile();
  const [form, setForm] = useState(profile);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const errors = validateProfile(form);
  const canSave = Object.keys(errors).length === 0;

  const save = async () => {
    setSaving(true);
    setSaveError('');
    try {
      const normalizedForm = normalizeProfile(form);
      await saveProfile(normalizedForm);
      setForm(normalizedForm);
      setSaved(true);
      setTimeout(() => setSaved(false), 1600);
    } catch {
      setSaveError('Die Änderungen konnten nicht gespeichert werden. Bitte versuche es erneut.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteAllData = () => Alert.alert(
    'Alle Daten löschen?',
    'Profil, Trainingspläne, Übungen, Gewichts- und Trainingsverlauf werden dauerhaft entfernt. Danach beginnt die Einrichtung erneut.',
    [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Alles löschen', style: 'destructive', onPress: () => void removeAllData() },
    ],
  );

  const removeAllData = async () => {
    setDeleting(true);
    setSaveError('');
    try {
      await deleteAllData();
    } catch {
      setSaveError('Die Daten konnten nicht vollständig gelöscht werden. Bitte versuche es erneut.');
      setDeleting(false);
    }
  };

  return (
    <GymScreen>
      <PageHeader title="Profil" subtitle="Passe Training, Ziele und persönliche Angaben an." action={<Pressable accessibilityLabel="Profil schließen" onPress={() => router.back()} style={styles.close}><MaterialIcons name="close" size={21} color={palette.text} /></Pressable>} />
      <SectionTitle title="Persönliche Angaben" />
      <Card>
        <Field label="Name" error={errors.name}><TextInput value={form.name} onChangeText={(name) => setForm({ ...form, name })} maxLength={40} style={[styles.input, errors.name ? styles.inputError : null]} /></Field>
      </Card>

      <SectionTitle title="Gewichtsziel" />
      <Card>
        <Field label="Richtung"><View style={styles.options}>{goals.map((goal) => <Pressable key={goal} onPress={() => setForm({
          ...form,
          goal,
          initialWeight: goal === form.goal ? form.initialWeight : form.currentWeight,
        })} style={[styles.option, form.goal === goal && styles.optionActive]}><Text style={styles.optionText}>{goal}</Text>{form.goal === goal ? <MaterialIcons name="check" size={18} color={palette.accent} /> : null}</Pressable>)}</View></Field>
      </Card>

      <SectionTitle title="Trainingssplit" />
      <SplitPicker value={form.split} onChange={(split) => setForm({
        ...form,
        split,
        schedule: createDefaultSchedule(split),
        trainingPlan: createDefaultTrainingPlan(split),
      })} />

      <SectionTitle title="Trainingswoche" />
      <WeekSchedule split={form.split} value={form.schedule} onChange={(schedule) => setForm({ ...form, schedule })} />
      {errors.schedule ? <Text style={styles.scheduleError}>{errors.schedule}</Text> : null}

      <SectionTitle title="Übungen & Sätze" />
      <TrainingPlanEditor
        split={form.split}
        schedule={form.schedule}
        value={form.trainingPlan}
        onChange={(trainingPlan) => setForm({ ...form, trainingPlan })}
      />
      {errors.trainingPlan ? <Text style={styles.scheduleError}>{errors.trainingPlan}</Text> : null}

      <SectionTitle title="Zielgewicht" />
      <Card>
        <Field label="Ziel" error={errors.targetWeight}><WeightInput value={form.targetWeight} error={Boolean(errors.targetWeight)} onChange={(targetWeight) => setForm({ ...form, targetWeight })} /></Field>
        <Text style={[gymStyles.muted, { marginTop: 14 }]}>Die Angaben werden nur lokal auf diesem Gerät gespeichert.</Text>
      </Card>
      {saveError ? <Text style={styles.saveError}>{saveError}</Text> : null}
      <View style={{ marginTop: 18 }}><PrimaryButton title={saving ? 'Wird gespeichert …' : saved ? 'Profil gespeichert' : 'Profil speichern'} icon={saved ? 'check' : 'save'} disabled={!canSave || saving || deleting} onPress={save} /></View>

      <SectionTitle title="App-Daten" />
      <Card>
        <View style={styles.dangerHeader}><View style={styles.dangerIcon}><MaterialIcons name="delete-outline" size={20} color={palette.danger} /></View><View style={{ flex: 1 }}><Text style={styles.dangerTitle}>Alle App-Daten löschen</Text><Text style={styles.dangerCopy}>Entfernt alle lokal gespeicherten Daten und führt dich zurück zur Ersteinrichtung.</Text></View></View>
        <Pressable disabled={deleting || saving} onPress={confirmDeleteAllData} style={({ pressed }) => [styles.deleteButton, (deleting || saving) && styles.deleteDisabled, pressed && styles.deletePressed]}>
          <MaterialIcons name="delete-forever" size={19} color={palette.danger} />
          <Text style={styles.deleteButtonText}>{deleting ? 'Daten werden gelöscht …' : 'Alle Daten löschen'}</Text>
        </Pressable>
      </Card>
    </GymScreen>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text>{children}{error ? <Text style={styles.errorText}>{error}</Text> : null}</View>;
}

function WeightInput({ value, error, onChange }: { value: string; error: boolean; onChange: (value: string) => void }) {
  return <View style={[styles.weightInput, error ? styles.inputError : null]}><TextInput value={value} onChangeText={onChange} maxLength={6} keyboardType="decimal-pad" placeholder="–" placeholderTextColor={palette.muted} style={styles.weightText} /><Text style={gymStyles.muted}>kg</Text></View>;
}

const styles = StyleSheet.create({
  close: { width: 42, height: 42, borderRadius: 12, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center' },
  field: { flex: 1 },
  label: { color: palette.text, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  input: { height: 50, borderRadius: 10, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.background, paddingHorizontal: 14, color: palette.text, fontSize: 15 },
  options: { gap: 8 },
  option: { minHeight: 48, borderWidth: 1, borderColor: palette.line, borderRadius: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionActive: { backgroundColor: palette.accentSoft, borderColor: palette.accent },
  optionText: { color: palette.text, fontSize: 14, fontWeight: '600' },
  scheduleError: { color: palette.danger, fontSize: 12, lineHeight: 17, marginTop: 8 },
  weightInput: { height: 50, borderWidth: 1, borderColor: palette.line, borderRadius: 10, backgroundColor: palette.background, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13 },
  weightText: { flex: 1, color: palette.text, fontSize: 15, fontWeight: '700' },
  inputError: { borderColor: palette.danger },
  errorText: { color: palette.danger, fontSize: 11, lineHeight: 15, marginTop: 5 },
  saveError: { color: palette.danger, fontSize: 13, lineHeight: 18, marginTop: 14 },
  dangerHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  dangerIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: palette.dangerSoft, alignItems: 'center', justifyContent: 'center' },
  dangerTitle: { color: palette.text, fontSize: 15, fontWeight: '800', marginBottom: 5 },
  dangerCopy: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  deleteButton: { minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: palette.dangerLine, backgroundColor: palette.dangerSoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 18 },
  deleteButtonText: { color: palette.danger, fontSize: 14, fontWeight: '800' },
  deleteDisabled: { opacity: 0.5 },
  deletePressed: { opacity: 0.7 },
});
