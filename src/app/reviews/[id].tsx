import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorView, LoadingView } from '@/components/query-state';
import { ReviewCard, Stars } from '@/components/reviews';
import { AppText, Divider, ScreenHeader } from '@/components/ui';
import { Colors, PagePadding, Radius } from '@/constants/theme';
import { plural } from '@/lib/format';
import { useTrip, useTripReviews } from '@/services/queries';

/** Every review of one trip, newest first, with the star breakdown. */
export default function ReviewsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = useTrip(id).data;
  const query = useTripReviews(id);
  const page = query.data;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title="Reviews" />
      {query.isPending ? (
        <LoadingView style={{ flex: 1 }} />
      ) : !page ? (
        <ErrorView error={query.error} onRetry={() => void query.refetch()} style={{ flex: 1 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {trip && (
            <AppText variant="bodySecondary" style={{ marginBottom: 12 }}>
              {trip.title} · {trip.organiser.name}
            </AppText>
          )}
          {page.reviewCount === 0 ? (
            <AppText variant="bodySecondary">No reviews yet. Travellers can review this trip after they get back.</AppText>
          ) : (
            <>
              <View style={styles.summary}>
                <View style={{ alignItems: 'center', gap: 4, width: 96 }}>
                  <AppText variant="title" style={{ fontSize: 36 }}>
                    {page.rating.toFixed(1)}
                  </AppText>
                  <Stars rating={page.rating} size={13} />
                  <AppText variant="small">{plural(page.reviewCount, 'review')}</AppText>
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  {page.stars.map((s) => (
                    <View key={s.stars} style={styles.barRow}>
                      <AppText variant="small" style={{ width: 10 }}>
                        {s.stars}
                      </AppText>
                      <View style={styles.barTrack}>
                        <View style={[styles.barFill, { width: `${(s.count / page.reviewCount) * 100}%` }]} />
                      </View>
                      <AppText variant="small" style={{ width: 22, textAlign: 'right' }}>
                        {s.count}
                      </AppText>
                    </View>
                  ))}
                </View>
              </View>
              {page.reviews.map((r, i) => (
                <View key={r.id}>
                  {i > 0 && <Divider />}
                  <ReviewCard review={r} />
                </View>
              ))}
              <AppText variant="small" style={{ marginTop: 16 }}>
                Reviews are written by travellers after they get back from the trip.
              </AppText>
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  content: { paddingHorizontal: PagePadding, paddingTop: 8, paddingBottom: 40 },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: Radius.lg,
    backgroundColor: Colors.mist,
    marginBottom: 8,
  },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.border, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: Colors.sunrise },
});
