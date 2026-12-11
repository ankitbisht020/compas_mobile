import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { TripImage } from '@/components/trip-image';
import { AppText, Pill } from '@/components/ui';
import { Colors, Fonts, Radius } from '@/constants/theme';
import type { Departure, Trip } from '@/data/types';
import { dayMonth, inr, parseDate, plural, weekdayDayMonth } from '@/lib/format';
import { nextDeparture, upcomingDepartures } from '@/lib/trips';

/** "6 seats left" / "Full · next 15 Jan", with the warning colour for low availability. */
export function seatStatus(trip: Trip, departure: Departure | undefined) {
  if (!departure) return { label: 'No dates', low: false, full: true };
  if (departure.seatsLeft === 0) {
    const next = upcomingDepartures(trip).find((d) => d.seatsLeft > 0 && d.start > departure.start);
    return { label: next ? `Full · next ${dayMonth(parseDate(next.start))}` : 'Full', low: false, full: true };
  }
  return { label: `${plural(departure.seatsLeft, 'seat')} left`, low: departure.seatsLeft <= 6, full: false };
}

export function ratingLabel(trip: Trip) {
  return trip.reviewCount === 0 ? 'New' : `★ ${trip.rating.toFixed(1)}`;
}

const openTrip = (trip: Trip) => router.push({ pathname: '/trip/[id]', params: { id: trip.id } });

/** Large card used in the horizontal "Departing soon" rail on Explore. */
export function TripTile({ trip, width }: { trip: Trip; width: number }) {
  const departure = nextDeparture(trip);
  const seats = seatStatus(trip, departure);
  const badge = seats.low ? { label: seats.label, tone: 'warn' as const } : trip.highlight ? { label: trip.highlight, tone: 'white' as const } : null;

  return (
    <Pressable
      onPress={() => openTrip(trip)}
      style={({ pressed }) => [styles.tile, { width }, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${trip.title}, ${inr(trip.price)}`}>
      <TripImage url={trip.photos[0]?.url} palette={trip.palette} style={StyleSheet.absoluteFill} />
      {badge && <Pill label={badge.label} tone={badge.tone} style={styles.tileBadge} />}
      <View style={styles.tileFooter}>
        <AppText variant="subheading" color={Colors.white} numberOfLines={1} style={{ fontSize: 14 }}>
          {trip.title.replace(' Trek', '')}
        </AppText>
        {departure && (
          <AppText variant="small" color="rgba(255,255,255,0.9)">
            {weekdayDayMonth(parseDate(departure.start))} · {trip.days} days
          </AppText>
        )}
        <AppText variant="price" color={Colors.white} style={{ marginTop: 2, fontSize: 15 }}>
          {inr(trip.price)}
        </AppText>
      </View>
    </Pressable>
  );
}

/** List row used in search results and Saved. */
export function TripRow({ trip, departure }: { trip: Trip; departure?: Departure }) {
  const dep = departure ?? nextDeparture(trip);
  const { organiser } = trip;
  const seats = seatStatus(trip, dep);

  return (
    <Pressable
      onPress={() => openTrip(trip)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: Colors.mist }]}
      accessibilityRole="button">
      <TripImage url={trip.photos[0]?.url} palette={trip.palette} style={styles.thumb} />
      <View style={styles.rowBody}>
        <AppText variant="subheading" numberOfLines={2} style={{ fontSize: 14, lineHeight: 19 }}>
          {trip.title}
        </AppText>
        <AppText variant="small" numberOfLines={1}>
          {organiser.name}
          {organiser.verified && <AppText variant="small" color={Colors.green}> · Verified</AppText>}
        </AppText>
        {dep && (
          <AppText variant="small">
            {weekdayDayMonth(parseDate(dep.start))} · {trip.days} days · {ratingLabel(trip)}
          </AppText>
        )}
        <View style={styles.rowFooter}>
          <AppText variant="price">{inr(trip.price)}</AppText>
          <AppText variant="small" style={styles.seats} color={seats.low ? Colors.warnText : Colors.textSecondary}>
            {seats.label}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
  tile: { height: 180, borderRadius: Radius.xl, overflow: 'hidden', justifyContent: 'flex-end' },
  tileBadge: { position: 'absolute', top: 10, left: 10 },
  tileFooter: { backgroundColor: 'rgba(15,23,42,0.78)', paddingHorizontal: 12, paddingVertical: 8 },
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  thumb: { width: 80, height: 88, borderRadius: Radius.md },
  rowBody: { flex: 1, gap: 2 },
  rowFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 6 },
  seats: { fontFamily: Fonts.semibold },
});
