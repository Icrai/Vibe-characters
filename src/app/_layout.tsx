import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors, type } from '@/theme/tokens';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.backgroundDeep },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: type.display, fontSize: type.size.lg },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Projects' }} />
      </Stack>
    </>
  );
}
