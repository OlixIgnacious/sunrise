import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset, MaxContentWidth } from '@/constants/theme';
import { formatDayMonthInZone, formatTimeInZone, relativeDayLabel } from '@/lib/date';
import { useForecast } from '@/sunrise/useForecast';
import { GlassCard, Layout, SkyBackground, SkyText, useSkyTheme } from '@/ui';

const FORECAST_DAYS = 7;

export default function ForecastScreen() {
  const { status, days } = useForecast(FORECAST_DAYS);
  const { glass, text } = useSkyTheme();

  return (
    <SkyBackground>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <SkyText variant="headlineLg">Sunrise forecast</SkyText>
            <SkyText variant="body" tone="secondary">
              {status === 'ready'
                ? `Next ${days.length} ${days.length === 1 ? 'sunrise' : 'sunrises'}`
                : 'Upcoming sunrises'}
            </SkyText>
          </View>

          {status === 'loading' && (
            <ActivityIndicator size="large" color={text.secondary} style={styles.spinner} />
          )}

          {status === 'ready' && (
            <GlassCard padded={false} style={styles.list}>
              {days.map((day, i) => (
                <View
                  key={day.sunrise.toISOString()}
                  style={[
                    styles.row,
                    i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: glass.stroke },
                  ]}>
                  <View style={styles.rowLabel}>
                    <SkyText variant="body">
                      {relativeDayLabel(day.sunrise, day.timezone, day.daysAhead)}
                    </SkyText>
                    <SkyText variant="labelCaps" tone="tertiary">
                      {formatDayMonthInZone(day.sunrise, day.timezone)}
                    </SkyText>
                  </View>
                  <SkyText variant="body" style={styles.rowTime}>
                    {formatTimeInZone(day.sunrise, day.timezone)}
                  </SkyText>
                </View>
              ))}
            </GlassCard>
          )}

          {status === 'denied' && (
            <Message
              title="Location needed"
              body="kukuruku needs your location to work out when the sun comes up. Enable location access, then retry."
            />
          )}

          {status === 'empty' && (
            <Message
              title="No sunrises ahead"
              body="The sun doesn't rise at your location in the coming days (polar night)."
            />
          )}

          {status === 'error' && (
            <Message title="Something went wrong" body="Couldn't load the forecast. Please retry." />
          )}
        </ScrollView>
      </SafeAreaView>
    </SkyBackground>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.message}>
      <SkyText variant="headlineMd">{title}</SkyText>
      <SkyText variant="body" tone="secondary">
        {body}
      </SkyText>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Layout.margin,
    paddingBottom: BottomTabInset + Layout.section,
    gap: Layout.section,
  },
  header: {
    paddingTop: Layout.section,
    gap: 4,
  },
  spinner: {
    marginTop: Layout.sectionLoose,
  },
  list: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: Layout.gap,
  },
  rowLabel: {
    gap: 2,
  },
  rowTime: {
    fontVariant: ['tabular-nums'],
  },
  message: {
    gap: Layout.gapTight,
  },
});
