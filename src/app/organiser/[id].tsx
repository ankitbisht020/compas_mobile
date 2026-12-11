import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ErrorView, LoadingView } from '@/components/query-state';
import { Stars } from '@/components/reviews';
import { TripRow } from '@/components/trip-cards';
import { AppText, Avatar, Button, ScreenHeader, SectionBreak } from '@/components/ui';
import { Colors, Fonts, PagePadding } from '@/constants/theme';
import { startAuth } from '@/lib/auth-flow';
import { plural } from '@/lib/format';
import { useOrganiser } from '@/services/queries';
import { useApp } from '@/store/app-store';

export default function OrganiserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useApp();
  const query = useOrganiser(id);
  const organiser = query.data;

  const planPrivate = () => {
    const target = `/request/${id}`;
    if (!user) startAuth({ returnTo: target });
    else router.push({ pathname: '/request/[id]', params: { id } });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title="Organiser" />
      {query.isPending ? (
        <LoadingView style={{ flex: 1 }} />
      ) : !organiser ? (
        <ErrorView error={query.error} onRetry={() => void query.refetch()} style={{ flex: 1 }} />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={styles.head}>
            <Avatar initials={organiser.initials} size={64} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <AppText variant="title" style={{ fontSize: 20 }}>
                  {organiser.name}
                </AppText>
                {organiser.verified && <Icon name="badge-check" size={18} color={Colors.green} />}
              </View>
              {organiser.basedIn && <AppText variant="bodySecondary">{organiser.basedIn}</AppText>}
              {organiser.reviewCount > 0 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Stars rating={organiser.rating} size={13} />
                  <AppText variant="small">
                    {organiser.rating.toFixed(1)} · {plural(organiser.reviewCount, 'review')}
                  </AppText>
                </View>
              ) : (
                <AppText variant="small">New on Compass</AppText>
              )}
            </View>
          </View>

          <View style={styles.stats}>
            <Stat value={String(organiser.tripsRun)} label="trips run" />
            <Stat value={String(organiser.since)} label="running since" />
            <Stat value={organiser.verified ? 'Yes' : 'Not yet'} label="verified by Compass" />
          </View>

          {organiser.about && (
            <View style={styles.section}>
              <AppText variant="heading" style={{ marginBottom: 6 }}>
                About
              </AppText>
              <AppText variant="body" style={{ lineHeight: 21 }}>
                {organiser.about}
              </AppText>
            </View>
          )}

          <View style={styles.section}>
            <Button title="Plan a private trip" variant="outlineBlue" icon="users" onPress={planPrivate} />
            <AppText variant="small" style={{ marginTop: 6, textAlign: 'center' }}>
              For your own group. {organiser.name} replies with a price per person.
            </AppText>
          </View>

          <SectionBreak />
          <View style={[styles.section, { paddingBottom: 4 }]}>
            <AppText variant="heading">Upcoming trips</AppText>
          </View>
          {organiser.trips.length === 0 ? (
            <AppText variant="bodySecondary" style={{ paddingHorizontal: PagePadding }}>
              No trips open for booking right now.
            </AppText>
          ) : (
            organiser.trips.map((trip) => <TripRow key={trip.id} trip={trip} />)
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <AppText variant="subheading" style={{ fontFamily: Fonts.bold }}>
        {value}
      </AppText>
      <AppText variant="small" style={{ textAlign: 'center' }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: PagePadding, paddingVertical: 12 },
  stats: {
    flexDirection: 'row',
    marginHorizontal: PagePadding,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.mist,
  },
  section: { paddingHorizontal: PagePadding, paddingTop: 16 },
});
