import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import 'react-native-reanimated';

import { Onboarding } from '@/components/onboarding';
import { GymScreen, PrimaryButton, palette } from '@/components/gym-ui';
import { ProfileProvider, useProfile } from '@/contexts/profile-context';

const gymTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: palette.background, card: palette.surface, primary: palette.accent, text: palette.text, border: palette.line },
};

export default function RootLayout() {
  return <ProfileProvider><StatusBar style="light" /><AppNavigator /></ProfileProvider>;
}

function AppNavigator() {
  const { hydrated, loadError, onboardingComplete, retryProfileLoad } = useProfile();

  if (!hydrated) return <View style={{ flex: 1, backgroundColor: palette.background }} />;
  if (loadError) {
    return (
      <GymScreen>
        <View style={styles.loadError}>
          <Text style={styles.loadErrorTitle}>Profil nicht verfügbar</Text>
          <Text style={styles.loadErrorText}>{loadError}</Text>
          <PrimaryButton title="Erneut versuchen" icon="refresh" onPress={() => void retryProfileLoad()} />
        </View>
      </GymScreen>
    );
  }
  if (!onboardingComplete) return <Onboarding />;

  return (
    <ThemeProvider value={gymTheme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="profile" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loadError: { minHeight: 520, justifyContent: 'center', gap: 16 },
  loadErrorTitle: { color: palette.text, fontSize: 26, fontWeight: '900' },
  loadErrorText: { color: palette.muted, fontSize: 14, lineHeight: 21, marginBottom: 4 },
});
