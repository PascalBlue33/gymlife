import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { palette } from '@/components/gym-ui';

const tabs = [
  { name: 'index', title: 'Home', icon: 'home' },
  { name: 'workout', title: 'Training', icon: 'fitness-center' },
  { name: 'progress', title: 'Körper', icon: 'monitor-weight' },
  { name: 'stats', title: 'Statistics', icon: 'insights' },
] as const;

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.muted,
        sceneStyle: { backgroundColor: palette.background },
        tabBarStyle: {
          position: 'absolute',
          height: Platform.OS === 'ios' ? 88 : 72,
          paddingTop: 8,
          paddingBottom: Platform.OS === 'ios' ? 22 : 10,
          backgroundColor: '#101012',
          borderTopColor: palette.line,
        },
        tabBarLabelStyle: { fontSize: 9, fontWeight: '800', letterSpacing: 0.4, textTransform: 'uppercase' },
      }}>
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, focused }) => (
              <MaterialIcons name={tab.icon} size={focused ? 25 : 23} color={color} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
