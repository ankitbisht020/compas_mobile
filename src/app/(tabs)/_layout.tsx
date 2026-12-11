import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { Colors, Fonts } from '@/constants/theme';

function tabIcon(name: IconName) {
  function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} size={21} color={color} />;
  }
  return TabIcon;
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.blue,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarLabelStyle: { fontFamily: Fonts.semibold, fontSize: 11, lineHeight: 14 },
        tabBarStyle: {
          borderTopColor: Colors.divider,
          backgroundColor: Colors.white,
          height: 64 + insets.bottom,
          paddingTop: 2,
          paddingBottom: insets.bottom + 6,
        },
        sceneStyle: { backgroundColor: Colors.white },
      }}>
      <Tabs.Screen name="explore" options={{ title: 'Explore', tabBarIcon: tabIcon('compass') }} />
      <Tabs.Screen name="trips" options={{ title: 'My trips', tabBarIcon: tabIcon('briefcase') }} />
      <Tabs.Screen name="saved" options={{ title: 'Saved', tabBarIcon: tabIcon('heart') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('user') }} />
    </Tabs>
  );
}
