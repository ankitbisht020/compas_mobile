import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Polygon } from 'react-native-svg';

import { Icon } from '@/components/icon';
import { Logo } from '@/components/logo';
import { ErrorView, LoadingView } from '@/components/query-state';
import { TripRow, TripTile } from '@/components/trip-cards';
import { AppText, Avatar, initialsOf } from '@/components/ui';
import { CATEGORIES } from '@/constants/categories';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import { startAuth } from '@/lib/auth-flow';
import { inr } from '@/lib/format';
import { nextDeparture, upcomingDepartures } from '@/lib/trips';
import { useTrips } from '@/services/queries';
import { useApp } from '@/store/app-store';

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { ready, user, city, cityChosen, setCity } = useApp();

  // First visit: ask where they'll travel from instead of guessing from their location (the pickup
  // city is where the group meets, not necessarily where the phone is). Asked once; the chip changes it.
  useEffect(() => {
    if (!ready || cityChosen) return;
    setCity(null); // Remembers we asked; closing the picker keeps "All cities".
    router.push({ pathname: '/city', params: { first: '1' } });
  }, [ready, cityChosen, setCity]);
  const tripsQuery = useTrips({ sort: 'soonest', from: city ?? undefined });
  const trips = tripsQuery.data ?? [];

  const soonest = trips.filter((t) => nextDeparture(t))
    .sort((a, b) => nextDeparture(a)!.start.localeCompare(nextDeparture(b)!.start))
    .slice(0, 6);
  const topRated = trips.filter((t) => nextDeparture(t) && t.reviewCount > 0)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3);
  const fromPrice = Math.min(...trips.map((t) => t.price));
  const departureCount = trips.reduce((sum, t) => sum + upcomingDepartures(t).length, 0);
  const hasSnow = trips.some((t) => t.categories.includes('snow'));

  const openSearch = (params: Record<string, string> = {}) =>
    router.push({ pathname: '/explore/search', params });

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
          <View style={styles.heroTop}>
            <Logo tone="light" size={24} />
            <View style={styles.heroActions}>
              <Pressable
                style={styles.cityChip}
                onPress={() => router.push('/city')}
                accessibilityRole="button"
                accessibilityLabel={`Pickup city: ${city ?? 'All cities'}. Change`}>
                <Icon name="map-pin" size={15} color={Colors.white} />
                <AppText variant="small" color={Colors.white} style={{ fontFamily: Fonts.semibold, fontSize: 13 }}>
                  {city ?? 'All cities'}
                </AppText>
                <Icon name="chevron-down" size={14} color={Colors.white} />
              </Pressable>
              {user ? (
                <Pressable onPress={() => router.navigate('/profile')} accessibilityLabel="Profile">
                  <View style={styles.avatarRing}>
                    {user.avatarUrl ? (
                      <Avatar initials={initialsOf(user.name)} uri={user.avatarUrl} size={30} />
                    ) : (
                      <AppText variant="body" color={Colors.blue} style={{ fontFamily: Fonts.bold }}>
                        {initialsOf(user.name)}
                      </AppText>
                    )}
                  </View>
                </Pressable>
              ) : (
                <Pressable style={styles.loginChip} onPress={() => startAuth()}>
                  <AppText variant="body" color={Colors.blue} style={{ fontFamily: Fonts.semibold }}>
                    Log in
                  </AppText>
                </Pressable>
              )}
            </View>
          </View>
          <AppText variant="body" color={Colors.white} style={styles.greeting}>
            Hi {user ? user.name.split(' ')[0] : 'there'},
          </AppText>
          <AppText variant="display" color={Colors.white} style={styles.headline}>
            Find your people.{'\n'}Find your way.
          </AppText>
        </View>

        <Pressable style={styles.search} onPress={() => openSearch({ focus: '1' })} accessibilityRole="search">
          <Icon name="search" size={18} color={Colors.textSecondary} />
          <AppText variant="bodySecondary" style={styles.searchText} color={Colors.textMuted}>
            Kasol, Spiti, Chopta…
          </AppText>
          <View style={styles.filterButton}>
            <Icon name="sliders" size={16} color={Colors.white} />
          </View>
        </Pressable>

        <View style={styles.categories}>
          {CATEGORIES.map((c) => (
            <Pressable key={c.id} style={styles.category} onPress={() => openSearch({ category: c.id })}>
              <View style={[styles.categoryIcon, { backgroundColor: c.tint }]}>
                <Icon name={c.icon} size={21} color={c.color} />
              </View>
              <AppText variant="small" color={Colors.text} numberOfLines={1}>
                {c.label}
              </AppText>
            </Pressable>
          ))}
        </View>

        {tripsQuery.isPending ? (
          <LoadingView style={{ paddingVertical: 64 }} />
        ) : tripsQuery.isError ? (
          <ErrorView error={tripsQuery.error} onRetry={() => void tripsQuery.refetch()} />
        ) : (
          <>
        {trips.length === 0 ? (
          <AppText variant="bodySecondary" style={{ padding: PagePadding, textAlign: 'center' }}>
            No trips from {city} right now. Try another city.
          </AppText>
        ) : (
        <Pressable style={styles.banner} onPress={() => openSearch(hasSnow ? { category: 'snow' } : {})}>
          <Svg width={190} height="100%" viewBox="0 0 190 110" style={styles.bannerArt} preserveAspectRatio="xMaxYMax slice">
            <Circle cx={150} cy={30} r={16} fill={Colors.sun} />
            <Polygon points="0,110 70,48 108,80 152,34 190,60 190,110" fill="#2E4A9E" />
            <Polygon points="62,55 70,48 80,56 72,53" fill={Colors.white} />
            <Polygon points="40,110 110,74 150,96 190,78 190,110" fill="#E4E8F5" />
          </Svg>
          <AppText variant="caption" color={Colors.sun}>
            {hasSnow ? 'CHRISTMAS IN THE HILLS' : 'THIS SEASON'}
          </AppText>
          <AppText variant="heading" color={Colors.white} style={{ marginTop: 4 }}>
            {departureCount} group departures
          </AppText>
          <AppText variant="body" color={Colors.white}>
            From {inr(fromPrice)} per person
          </AppText>
        </Pressable>
        )}

        <View style={styles.sectionHead}>
          <AppText variant="heading">Departing soon</AppText>
          <Pressable onPress={() => openSearch()} hitSlop={8}>
            <AppText variant="link">See all</AppText>
          </Pressable>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rail}
          snapToInterval={width * 0.44 + 12}
          decelerationRate="fast">
          {soonest.map((trip) => (
            <TripTile key={trip.id} trip={trip} width={width * 0.44} />
          ))}
        </ScrollView>

        {topRated.length > 0 && (
        <>
        <View style={styles.sectionHead}>
          <AppText variant="heading">Top rated</AppText>
          <Pressable onPress={() => openSearch()} hitSlop={8}>
            <AppText variant="link">See all</AppText>
          </Pressable>
        </View>
        <View style={styles.topRated}>
          {topRated.map((trip) => (
            <TripRow key={trip.id} trip={trip} />
          ))}
        </View>
        </>
        )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  hero: { backgroundColor: Colors.blue, paddingHorizontal: PagePadding, paddingBottom: 44 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    height: 32,
    borderRadius: Radius.pill,
  },
  avatarRing: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginChip: {
    backgroundColor: Colors.white,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    justifyContent: 'center',
  },
  greeting: { marginTop: 18, fontSize: 14, opacity: 0.9 },
  headline: { marginTop: 2, fontSize: 26, lineHeight: 31 },
  search: {
    marginTop: -24,
    marginHorizontal: PagePadding,
    height: 48,
    borderRadius: Radius.pill,
    backgroundColor: Colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 5,
    gap: 10,
    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
  },
  searchText: { flex: 1, fontSize: 14 },
  filterButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categories: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: PagePadding - 6, paddingTop: 22 },
  category: { alignItems: 'center', gap: 6, flex: 1 },
  categoryIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  banner: {
    marginHorizontal: PagePadding,
    marginTop: 24,
    borderRadius: Radius.xl,
    backgroundColor: Colors.bannerNavy,
    padding: 16,
    overflow: 'hidden',
    minHeight: 96,
  },
  bannerArt: { position: 'absolute', right: 0, bottom: 0, top: 0 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PagePadding,
    marginTop: 24,
    marginBottom: 12,
  },
  rail: { paddingHorizontal: PagePadding, gap: 12 },
  topRated: { borderTopWidth: 1, borderTopColor: Colors.divider },
});
