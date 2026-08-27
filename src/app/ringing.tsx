import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { alarmEngine } from '@/alarm';
import { rearmNextAlarm } from '@/alarm/rearm';
import { formatTime } from '@/lib/date';
import { useSettings } from '@/settings/store';
import { Layout, Palette, SkyBackground, SkyText } from '@/ui';

const SNOOZE_MINUTES = 9;

/**
 * The alarm ringing screen — what someone sees at 6:27am with their eyes half
 * open, and the screen the full-screen intent launches into.
 *
 * Deliberately the least decorated screen in the app: no cards, no badges, no
 * navigation. Enormous type, two enormous targets, and light.
 */
export default function RingingScreen() {
  const offsetMinutes = useSettings((s) => s.offsetMinutes);
  const [busy, setBusy] = useState(false);

  const leave = useCallback(() => {
    // Always land back on Home rather than popping — the ringing screen may have
    // been launched directly by the full-screen intent, with nothing beneath it.
    router.replace('/');
  }, []);

  const onStop = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      await alarmEngine.cancelAll();
      // Sunrise drifts, so tomorrow's alarm is computed fresh rather than repeated.
      await rearmNextAlarm(offsetMinutes);
    } finally {
      leave();
    }
  }, [busy, offsetMinutes, leave]);

  const onSnooze = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      await alarmEngine.snooze(SNOOZE_MINUTES);
    } finally {
      leave();
    }
  }, [busy, leave]);

  return (
    <SkyBackground variant="ringing">
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.hero}>
          <SkyText variant="displayTime" style={styles.time}>
            {formatTime(new Date())}
          </SkyText>
          <SkyText variant="body" tone="secondary">
            Sunrise in {offsetMinutes} minutes
          </SkyText>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={onStop}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Stop alarm"
            style={({ pressed }) => [styles.stop, pressed && styles.pressed]}>
            <SkyText variant="headlineMd" color={Palette.onAmber}>
              Stop
            </SkyText>
          </Pressable>

          <Pressable
            onPress={onSnooze}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={`Snooze ${SNOOZE_MINUTES} minutes`}
            style={({ pressed }) => [styles.snooze, pressed && styles.pressed]}>
            <SkyText variant="body">Snooze {SNOOZE_MINUTES} min</SkyText>
          </Pressable>
        </View>
      </SafeAreaView>
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingHorizontal: Layout.margin,
    paddingBottom: Layout.sectionLoose,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Layout.gapTight,
  },
  time: {
    textAlign: 'center',
  },
  actions: {
    gap: Layout.gap,
  },
  // Solid white: the one control that must be unmissable and hittable
  // half-asleep, so it does not share the glass language of the rest of the app.
  stop: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 32,
    backgroundColor: '#ffffff',
  },
  // Sits on the brightest part of the sky, where white text alone washes out.
  // A dark scrim keeps it legible while staying visibly quieter than Stop.
  snooze: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.38)',
    backgroundColor: 'rgba(26,19,48,0.32)',
  },
  pressed: {
    opacity: 0.7,
  },
});
