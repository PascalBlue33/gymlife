import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps, ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';

export const palette = {
  background: '#0B0B0D',
  surface: '#171719',
  surfaceRaised: '#232326',
  accent: '#E11D2E',
  accentSoft: '#2B1519',
  text: '#F7F7F8',
  muted: '#96969D',
  line: '#303035',
  blue: '#5D8DF7',
  danger: '#FF6B75',
  dangerSoft: '#2D171A',
  dangerLine: '#663038',
};

type IconName = ComponentProps<typeof MaterialIcons>['name'];

export function GymScreen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}>
        <View style={styles.page}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function StorageNotice({ message, onRetry }: { message?: string | null; onRetry?: () => void }) {
  if (!message) return null;

  return (
    <View style={styles.storageNotice}>
      <MaterialIcons name="error-outline" size={18} color={palette.danger} />
      <Text style={styles.storageNoticeText}>{message}</Text>
      {onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
          <Text style={styles.retryButtonText}>Erneut versuchen</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function CircleButton({
  icon,
  size = 20,
  ...props
}: PressableProps & { icon: IconName; size?: number }) {
  return (
    <Pressable {...props} style={({ pressed }) => [styles.circleButton, pressed && styles.pressed]}>
      <MaterialIcons name={icon} size={size} color={palette.text} />
    </Pressable>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action}
    </View>
  );
}

export function Pill({ children, color = palette.accent }: { children: ReactNode; color?: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: `${color}18` }]}>
      <Text style={[styles.pillText, { color }]}>{children}</Text>
    </View>
  );
}

export function ProgressBar({ value, color = palette.accent }: { value: number; color?: string }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }]} />
    </View>
  );
}

export function PrimaryButton({
  title,
  icon,
  onPress,
  disabled = false,
}: {
  title: string;
  icon?: IconName;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.primary, disabled && styles.disabled, pressed && styles.pressed]}>
      {icon ? <MaterialIcons name={icon} color={palette.text} size={19} /> : null}
      <Text style={styles.primaryText}>{title}</Text>
    </Pressable>
  );
}

export function LineChart({ values, color = palette.accent, target }: { values: number[]; color?: string; target?: number }) {
  const data = values.length === 0 ? [0, 0] : values.length === 1 ? [values[0], values[0]] : values;
  const allValues = target === undefined ? data : [...data, target];
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const range = Math.max(1, rawMax - rawMin);
  const min = rawMin - range * 0.12;
  const max = rawMax + range * 0.12;
  const width = 320;
  const height = 142;
  const padding = 14;
  const x = (index: number) => padding + (index / Math.max(1, data.length - 1)) * (width - padding * 2);
  const y = (value: number) => padding + ((max - value) / (max - min)) * (height - padding * 2);
  const path = data.map((value, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${y(value)}`).join(' ');

  return (
    <View style={styles.lineChart}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
        {[0, 1, 2, 3].map((line) => {
          const lineY = padding + (line / 3) * (height - padding * 2);
          return <Line key={line} x1={padding} x2={width - padding} y1={lineY} y2={lineY} stroke={palette.line} strokeWidth="1" />;
        })}
        {target !== undefined ? <Line x1={padding} x2={width - padding} y1={y(target)} y2={y(target)} stroke={palette.muted} strokeWidth="1.5" strokeDasharray="5 5" /> : null}
        <Path d={path} fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((value, index) => <Circle key={`${value}-${index}`} cx={x(index)} cy={y(value)} r="4" fill={palette.surface} stroke={color} strokeWidth="2.5" />)}
      </Svg>
    </View>
  );
}

export const gymStyles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { color: palette.muted, fontSize: 13, fontWeight: '600' },
  value: { color: palette.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.8 },
  muted: { color: palette.muted, fontSize: 13, lineHeight: 18 },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  scrollContent: { paddingBottom: 120 },
  page: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 18 },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 18, paddingBottom: 24 },
  title: { color: palette.text, fontSize: 30, lineHeight: 35, fontWeight: '900', letterSpacing: -1.1 },
  subtitle: { color: palette.muted, fontSize: 14, lineHeight: 20, marginTop: 7, maxWidth: 500 },
  card: { backgroundColor: palette.surface, borderRadius: 14, borderWidth: 1, borderColor: palette.line, padding: 18 },
  storageNotice: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: palette.dangerSoft, borderRadius: 10, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: palette.dangerLine },
  storageNoticeText: { flex: 1, color: palette.danger, fontSize: 12, lineHeight: 17 },
  retryButton: { minHeight: 32, justifyContent: 'center', paddingHorizontal: 8 },
  retryButtonText: { color: palette.text, fontSize: 11, fontWeight: '800' },
  circleButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: palette.surfaceRaised, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.line },
  pressed: { opacity: 0.72, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 26, marginBottom: 12 },
  sectionTitle: { color: palette.text, fontSize: 20, fontWeight: '900', letterSpacing: -0.5 },
  pill: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 6 },
  pillText: { fontSize: 11, fontWeight: '800' },
  progressTrack: { height: 7, borderRadius: 99, backgroundColor: palette.surfaceRaised, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 99 },
  primary: { minHeight: 52, backgroundColor: palette.accent, borderRadius: 9, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  primaryText: { color: palette.text, fontSize: 15, fontWeight: '900' },
  lineChart: { height: 142, marginTop: 12 },
});
