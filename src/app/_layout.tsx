import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { registerBackgroundHandler } from '@/alarm/background';
import { useAlarmRouting } from '@/alarm/useAlarmRouting';

SplashScreen.preventAutoHideAsync();

// Must run at module scope, before React mounts — Notifee drops background
// events otherwise, which is the alarm's normal case.
registerBackgroundHandler();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  // Sends the app to the ringing screen when the alarm fires while it's open.
  useAlarmRouting();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        {/*
          The ringing screen sits above the tabs, not inside them: it is what the
          full-screen intent launches into, and it must cover everything with no
          tab bar or back affordance to fumble past at 6am.
        */}
        <Stack.Screen
          name="ringing"
          options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: 'fade' }}
        />
      </Stack>
    </ThemeProvider>
  );
}
