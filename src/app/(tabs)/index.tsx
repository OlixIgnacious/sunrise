import { ActivityIndicator, Pressable, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { alarmEngine, type AlarmBlocker } from '@/alarm';
import { useAlarmScheduler } from '@/alarm/useAlarmScheduler';
import { BottomTabInset, MaxContentWidth } from '@/constants/theme';
import { formatTimeInZone, relativeDayLabel, relativeFromNow } from '@/lib/date';
import { useSettings } from '@/settings/store';
import { useSunrise } from '@/sunrise/useSunrise';
import {
  DayPills,
  GlassCard,
  Layout,
  Palette,
  SkyBackground,
  SkyText,
  useSkyTheme,
} from '@/ui';

/** What each blocker means in the one line someone reads half-asleep. */
const BlockerCopy: Record<
  Exclude<AlarmBlocker, 'unsupported-platform'>,
  { title: string; detail: string }
> = {
  'notifications-denied': {
    title: 'Notifications off',
    detail: "The alarm can't reach you. Tap to fix.",
  },
  'exact-alarm-denied': {
    title: 'Exact alarms off',
    detail: 'Android may delay the alarm. Tap to fix.',
  },
  'dnd-access-denied': {
    title: 'Do Not Disturb will mute this',
    detail: 'Grant Do Not Disturb access so the alarm rings anyway. Tap to fix.',
  },
};

export default function HomeScreen() {
  const { status, coords, sunrise, alarmTime, timezone, daysAhead, offsetMinutes, fromCache, reload } =
    useSunrise();
  const alarmEnabled = useSettings((s) => s.alarmEnabled);
  const setAlarmEnabled = useSettings((s) => s.setAlarmEnabled);
  const repeatDays = useSettings((s) => s.repeatDays);
  const { readiness, requestPermissions } = useAlarmScheduler();
  const { glass, text } = useSkyTheme();

  // Only worth surfacing once we actually have an alarm to protect.
  const blocker = status === 'ready' && alarmEnabled ? readiness?.blockers[0] : undefined;

  return (
    <SkyBackground>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <SkyText variant="labelCaps" tone="tertiary">
            kukuruku
          </SkyText>
        </View>

        <View style={styles.hero}>
          {status === 'loading' && <ActivityIndicator size="large" color={text.secondary} />}

          {status === 'ready' && sunrise && alarmTime && (
            <>
              <SkyText variant="labelCaps" tone="secondary">
                Next sunrise
              </SkyText>
              <SkyText variant="displayTime" style={styles.centered}>
                {formatTimeInZone(sunrise, timezone)}
              </SkyText>
              <SkyText variant="body" tone="secondary" style={styles.centered}>
                {coords
                  ? `${coords.latitude.toFixed(2)}, ${coords.longitude.toFixed(2)} · rises ${relativeFromNow(sunrise)}`
                  : `Rises ${relativeFromNow(sunrise)}`}
              </SkyText>
              <SkyText variant="labelCaps" tone="tertiary">
                {fromCache ? 'Live forecast' : 'Offline estimate'}
              </SkyText>
            </>
          )}

          {status === 'denied' && (
            <Message
              title="Location needed"
              body="kukuruku needs your location to compute the local sunrise. Enable location access, then retry."
            />
          )}

          {status === 'no-sunrise' && (
            <Message
              title="No sunrise ahead"
              body="The sun doesn't rise at your location in the coming days (polar night). There's nothing to set an alarm against yet."
            />
          )}

          {status === 'error' && (
            <Message title="Something went wrong" body="Couldn't determine your sunrise. Please retry." />
          )}
        </View>

        {status === 'ready' && alarmTime && (
          <GlassCard style={styles.alarmCard}>
            <View style={styles.alarmRow}>
              <View style={styles.alarmCopy}>
                <SkyText variant="labelCaps" tone="secondary">
                  {`Alarm set · ${relativeDayLabel(alarmTime, timezone, daysAhead)}`}
                </SkyText>
                <SkyText variant="headlineLg">{formatTimeInZone(alarmTime, timezone)}</SkyText>
                <SkyText variant="bodySm" tone="secondary">
                  {offsetMinutes} min before sunrise
                </SkyText>
              </View>
              <Switch
                value={alarmEnabled}
                onValueChange={setAlarmEnabled}
                trackColor={{ true: Palette.amber, false: glass.stroke }}
                thumbColor="#ffffff"
              />
            </View>
            <DayPills active={repeatDays} />
          </GlassCard>
        )}

        {blocker && blocker !== 'unsupported-platform' && (
          <Pressable
            onPress={requestPermissions}
            style={({ pressed }) => [
              styles.warning,
              { borderColor: Palette.amber, opacity: pressed ? 0.7 : 1 },
            ]}>
            <SkyText variant="labelCaps" color={Palette.amber}>
              {BlockerCopy[blocker].title}
            </SkyText>
            <SkyText variant="bodySm" tone="secondary">
              {BlockerCopy[blocker].detail}
            </SkyText>
          </Pressable>
        )}

        {__DEV__ && (
          <Pressable
            onPress={() => alarmEngine.scheduleForDate(new Date(Date.now() + 60_000))}
            style={({ pressed }) => [
              styles.refresh,
              {
                backgroundColor: glass.fill,
                borderColor: Palette.amber,
                opacity: pressed ? 0.6 : 1,
                marginBottom: Layout.gap,
              },
            ]}>
            <SkyText variant="bodySm" color={Palette.amber}>
              Dev: fire alarm in 60s
            </SkyText>
          </Pressable>
        )}

        {status !== 'loading' && (
          <Pressable
            onPress={reload}
            style={({ pressed }) => [
              styles.refresh,
              { backgroundColor: glass.fill, borderColor: glass.stroke, opacity: pressed ? 0.6 : 1 },
            ]}>
            <SkyText variant="bodySm">Refresh</SkyText>
          </Pressable>
        )}
      </SafeAreaView>
    </SkyBackground>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.message}>
      <SkyText variant="headlineMd" style={styles.centered}>
        {title}
      </SkyText>
      <SkyText variant="body" tone="secondary" style={styles.centered}>
        {body}
      </SkyText>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    alignItems: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Layout.margin,
    paddingBottom: BottomTabInset + Layout.gap,
  },
  header: {
    alignSelf: 'flex-start',
    paddingVertical: Layout.gap,
  },
  hero: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Layout.gapTight,
  },
  centered: {
    textAlign: 'center',
  },
  alarmCard: {
    alignSelf: 'stretch',
    gap: Layout.gap,
    marginBottom: Layout.gap,
  },
  alarmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  alarmCopy: {
    gap: 2,
  },
  message: {
    alignItems: 'center',
    gap: Layout.gap,
  },
  warning: {
    alignSelf: 'stretch',
    gap: 2,
    padding: Layout.gap,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: Layout.gap,
  },
  refresh: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
});
