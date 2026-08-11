import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { colors, type } from '@/theme/tokens';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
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
        <Stack.Screen name="project/[id]/index" options={{ title: 'Cast' }} />
        <Stack.Screen name="project/[id]/new-character" options={{ title: 'New character' }} />
        <Stack.Screen name="character/[id]/index" options={{ title: 'Character' }} />
        <Stack.Screen name="character/[id]/edit" options={{ title: 'Edit character' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="project/[id]/web" options={{ title: 'Web' }} />
        <Stack.Screen name="library/index" options={{ title: 'Archetype library' }} />
        <Stack.Screen name="library/[setId]" options={{ title: 'Archetype set' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
