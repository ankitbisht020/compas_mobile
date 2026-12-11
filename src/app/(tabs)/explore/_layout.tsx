import { Stack } from 'expo-router';

import { Colors } from '@/constants/theme';

export const unstable_settings = { anchor: 'index' };

export default function ExploreLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.white } }} />;
}
