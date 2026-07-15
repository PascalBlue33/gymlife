import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette } from '@/components/gym-ui';
import { SplitPicker, WeekSchedule } from '@/components/training-schedule';
import { TrainingPlanEditor } from '@/components/training-plan-editor';
import { type Profile, useProfile } from '@/contexts/profile-context';
import { createDefaultSchedule, createDefaultTrainingPlan, normalizeTrainingPlan } from '@/lib/training-plan';
import { normalizeProfile, validateProfile } from '@/lib/validation';

const goals: Profile['goal'][] = ['Zunehmen', 'Abnehmen'];
const LAST_STEP = 5;

export function Onboarding() {
  const { profile, saveProfile } = useProfile();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => ({
    ...profile,
    schedule: { ...profile.schedule },
    trainingPlan: normalizeTrainingPlan(profile.trainingPlan, profile.split),
  }));
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const errors = validateProfile(form);
  const canContinue = step === 0
    ? Boolean(form.name.trim()) && !errors.name
    : step === 3
      ? !errors.schedule
      : step === 4
        ? !errors.trainingPlan
      : step === LAST_STEP
        ? Boolean(form.currentWeight && form.targetWeight) && !errors.currentWeight && !errors.targetWeight
        : true;

  const finish = async () => {
    setSaving(true);
    setSaveError('');
    try {
      await saveProfile(normalizeProfile({ ...form, initialWeight: form.currentWeight }), true);
    } catch {
      setSaveError('Die Angaben konnten nicht gespeichert werden. Bitte versuche es erneut.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.top}>
          <View style={styles.brand}><View style={styles.logo}><MaterialIcons name="bolt" size={20} color="#FFFFFF" /></View><Text style={styles.brandText}>GYMLIFE</Text></View>
          <Text style={styles.counter}>{step + 1} VON {LAST_STEP + 1}</Text>
        </View>
        <View style={styles.progress}><View style={[styles.progressFill, { width: `${((step + 1) / (LAST_STEP + 1)) * 100}%` }]} /></View>

        <ScrollView style={styles.scroller} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets>
          {step === 0 ? <>
            <Text style={styles.eyebrow}>DEIN PROFIL</Text>
            <Text style={styles.title}>Bereit für dein nächstes Level?</Text>
            <Text style={styles.copy}>Wir richten GymLife passend zu deinem Training und deinen Zielen ein.</Text>
            <Text style={styles.label}>Wie heißt du?</Text>
            <TextInput value={form.name} onChangeText={(name) => setForm({ ...form, name })} maxLength={40} placeholder="Dein Vorname" placeholderTextColor={palette.muted} autoFocus style={[styles.input, form.name && errors.name ? styles.inputError : null]} />
            {form.name && errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
          </> : null}

          {step === 1 ? <>
            <Text style={styles.eyebrow}>DEIN GEWICHTSZIEL</Text>
            <Text style={styles.title}>Was ist dein Ziel?</Text>
            <Text style={styles.copy}>Wähle eine klare Richtung. Dein Gewichtsfortschritt wird daran gemessen.</Text>
            <View style={styles.options}>{goals.map((goal) => <Choice key={goal} title={goal} selected={form.goal === goal} onPress={() => setForm({ ...form, goal })} />)}</View>
          </> : null}

          {step === 2 ? <>
            <Text style={styles.eyebrow}>DEIN SPLIT</Text>
            <Text style={styles.title}>Wie willst du trainieren?</Text>
            <Text style={styles.copy}>Wähle einen bewährten Gym-Split. Die Wochentage passt du danach individuell an.</Text>
            <SplitPicker value={form.split} onChange={(split) => setForm({
              ...form,
              split,
              schedule: createDefaultSchedule(split),
              trainingPlan: createDefaultTrainingPlan(split),
            })} />
          </> : null}

          {step === 3 ? <>
            <Text style={styles.eyebrow}>DEINE TRAININGSWOCHE</Text>
            <Text style={styles.title}>Was trainierst du wann?</Text>
            <Text style={styles.copy}>Passe jede Einheit an deinen Wochenplan an.</Text>
            <WeekSchedule split={form.split} value={form.schedule} onChange={(schedule) => setForm({ ...form, schedule })} />
            {errors.schedule ? <Text style={styles.errorText}>{errors.schedule}</Text> : null}
          </> : null}

          {step === 4 ? <>
            <Text style={styles.eyebrow}>DEIN TRAININGSPLAN</Text>
            <Text style={styles.title}>Welche Übungen machst du?</Text>
            <Text style={styles.copy}>Passe für jede Einheit die Übungen und die feste Anzahl deiner Arbeitssätze an.</Text>
            <TrainingPlanEditor
              split={form.split}
              schedule={form.schedule}
              value={form.trainingPlan}
              onChange={(trainingPlan) => setForm({ ...form, trainingPlan })}
            />
            {errors.trainingPlan ? <Text style={styles.errorText}>{errors.trainingPlan}</Text> : null}
          </> : null}

          {step === LAST_STEP ? <>
            <Text style={styles.eyebrow}>DEIN STARTPUNKT</Text>
            <Text style={styles.title}>Gewicht & Ziel</Text>
            <Text style={styles.copy}>Dein Zielgewicht muss zu „{form.goal}“ passen. Alle Werte bleiben lokal auf deinem Gerät.</Text>
            <Text style={styles.label}>Aktuelles Gewicht</Text>
            <View style={[styles.unitInput, form.currentWeight && errors.currentWeight ? styles.inputError : null]}><TextInput value={form.currentWeight} onChangeText={(currentWeight) => setForm({ ...form, currentWeight })} maxLength={6} keyboardType="decimal-pad" placeholder="z. B. 82,5" placeholderTextColor={palette.muted} style={styles.unitTextInput} /><Text style={styles.unit}>kg</Text></View>
            {form.currentWeight && errors.currentWeight ? <Text style={styles.errorText}>{errors.currentWeight}</Text> : null}
            <Text style={styles.label}>Zielgewicht</Text>
            <View style={[styles.unitInput, form.targetWeight && errors.targetWeight ? styles.inputError : null]}><TextInput value={form.targetWeight} onChangeText={(targetWeight) => setForm({ ...form, targetWeight })} maxLength={6} keyboardType="decimal-pad" placeholder={form.goal === 'Zunehmen' ? 'z. B. 88' : 'z. B. 76'} placeholderTextColor={palette.muted} style={styles.unitTextInput} /><Text style={styles.unit}>kg</Text></View>
            {form.targetWeight && errors.targetWeight ? <Text style={styles.errorText}>{errors.targetWeight}</Text> : null}
            {saveError ? <Text style={styles.saveError}>{saveError}</Text> : null}
          </> : null}
        </ScrollView>

        <View style={styles.footer}>
          {step > 0 ? <Pressable onPress={() => setStep(step - 1)} style={styles.back}><MaterialIcons name="arrow-back" size={20} color={palette.text} /></Pressable> : null}
          <Pressable disabled={!canContinue || saving} onPress={() => step === LAST_STEP ? void finish() : setStep(step + 1)} style={[styles.next, (!canContinue || saving) && styles.disabled]}><Text style={styles.nextText}>{saving ? 'Wird gespeichert …' : step === LAST_STEP ? 'Einrichtung abschließen' : 'Weiter'}</Text><MaterialIcons name="arrow-forward" size={19} color="#FFFFFF" /></Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Choice({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}><Text style={styles.choiceText}>{title}</Text><View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.radioDot} /> : null}</View></Pressable>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  container: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 24 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  logo: { width: 34, height: 34, borderRadius: 10, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center' },
  brandText: { color: palette.text, fontSize: 15, fontWeight: '900', letterSpacing: 1.4 },
  counter: { color: palette.muted, fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  progress: { height: 3, backgroundColor: palette.line, borderRadius: 5 },
  progressFill: { height: 3, backgroundColor: palette.accent, borderRadius: 5 },
  scroller: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingVertical: 28 },
  eyebrow: { color: palette.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 12 },
  title: { color: palette.text, fontSize: 32, lineHeight: 39, fontWeight: '800', letterSpacing: -1.1, maxWidth: 440 },
  copy: { color: palette.muted, fontSize: 15, lineHeight: 22, marginTop: 12, marginBottom: 26, maxWidth: 450 },
  label: { color: palette.text, fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 14 },
  input: { height: 54, borderRadius: 12, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface, color: palette.text, fontSize: 16, paddingHorizontal: 16 },
  inputError: { borderColor: palette.danger },
  errorText: { color: palette.danger, fontSize: 12, lineHeight: 17, marginTop: 6 },
  saveError: { color: palette.danger, fontSize: 13, lineHeight: 18, marginTop: 14 },
  options: { gap: 10 },
  choice: { minHeight: 58, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  choiceSelected: { borderColor: palette.accent, backgroundColor: palette.accentSoft },
  choiceText: { color: palette.text, fontSize: 15, fontWeight: '700' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: palette.muted, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: palette.accent },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: palette.accent },
  unitInput: { height: 54, borderRadius: 12, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  unitTextInput: { flex: 1, color: palette.text, fontSize: 16 },
  unit: { color: palette.muted, fontWeight: '700' },
  footer: { flexDirection: 'row', gap: 10, paddingTop: 10, paddingBottom: 18, backgroundColor: palette.background },
  back: { width: 54, height: 54, borderRadius: 12, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center' },
  next: { flex: 1, height: 54, borderRadius: 12, backgroundColor: palette.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  nextText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  disabled: { opacity: 0.4 },
});
