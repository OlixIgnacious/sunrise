import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatTimeInZone, relativeFromNow } from '@/lib/date';
import { useSunrise } from '@/sunrise/useSunrise';

export default function HomeScreen() {
  const theme = useTheme();
  const {
    status,
    coords,
    sunrise,
    alarmTime,
    timezone,
    offsetMinutes,
    fromCache,
    reload,
  } = useSunrise();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.brand}>
          kukuruku
        </ThemedText>

        <View style={styles.hero}>
          {status === 'loading' && <ActivityIndicator size="large" />}

          {status === 'ready' && sunrise && alarmTime && (
            <>
              <ThemedText type="small" themeColor="textSecondary">
                Sunrise today
              </ThemedText>
              <ThemedText type="title" style={styles.bigTime}>
                {formatTimeInZone(sunrise, timezone)}
              </ThemedText>

              <ThemedView type="backgroundElement" style={styles.card}>
                <ThemedText type="small" themeColor="textSecondary">
                  Alarm · {offsetMinutes} min before
                </ThemedText>
                <ThemedText type="subtitle">
                  {formatTimeInZone(alarmTime, timezone)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {relativeFromNow(alarmTime)}
                </ThemedText>
              </ThemedView>

              {coords && (
                <ThemedText type="small" themeColor="textSecondary" style={styles.meta}>
                  {coords.latitude.toFixed(2)}, {coords.longitude.toFixed(2)} ·{' '}
                  {fromCache ? 'live forecast' : 'offline estimate'}
                </ThemedText>
              )}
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
              title="No sunrise today"
              body="The sun doesn't rise at your location today (polar day/night)."
            />
          )}

          {status === 'error' && (
            <Message
              title="Something went wrong"
              body="Couldn't determine your sunrise. Please retry."
            />
          )}
        </View>

        {status !== 'loading' && (
          <Pressable
            onPress={reload}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: theme.backgroundElement, opacity: pressed ? 0.7 : 1 },
            ]}>
            <ThemedText type="smallBold">Refresh</ThemedText>
          </Pressable>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.message}>
      <ThemedText type="subtitle" style={styles.center}>
        {title}
      </ThemedText>
      <ThemedText type="default" themeColor="textSecondary" style={styles.center}>
        {body}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
    alignSelf: 'stretch',
  },
  brand: {
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginTop: Spacing.three,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    alignSelf: 'stretch',
  },
  bigTime: {
    textAlign: 'center',
  },
  card: {
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: Spacing.one,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.four,
  },
  meta: {
    marginTop: Spacing.two,
  },
  message: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  center: {
    textAlign: 'center',
  },
  button: {
    alignItems: 'center',
    alignSelf: 'stretch',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.four,
  },
});
