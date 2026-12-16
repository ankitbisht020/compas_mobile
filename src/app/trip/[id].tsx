import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { ErrorView, LoadingView } from '@/components/query-state';
import { ReviewCard, Stars } from '@/components/reviews';
import { TripImage } from '@/components/trip-image';
import { ratingLabel, seatStatus } from '@/components/trip-cards';
import { AppText, Avatar, Button, SectionBreak } from '@/components/ui';
import { WhosGoing } from '@/components/whos-going';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import type { Trip } from '@/data/types';
import { startAuth } from '@/lib/auth-flow';
import { dayMonth, inr, parseDate, plural, shortRange } from '@/lib/format';
import { balanceDueDate, currentRefundTier, depositAllowed, depositPerSeat, refundTiers } from '@/lib/pricing';
import { departureEnd, nextDeparture, upcomingDepartures } from '@/lib/trips';
import { ApiError } from '@/services/http';
import { useTrip, useTripReviews } from '@/services/queries';
import { useApp } from '@/store/app-store';

// Paying tiers, most generous first (up to four, the API's limit); the no-refund tier is grey.
const TIER_COLORS = [Colors.green, '#3FA57D', Colors.sun, '#E07B2E'];
const HERO_HEIGHT = 260;

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tripQuery = useTrip(id);
  const trip = tripQuery.data;
  if (!trip && tripQuery.isPending) return <LoadingView style={[styles.root, { flex: 1 }]} />;
  if (!trip && tripQuery.isError && !(tripQuery.error instanceof ApiError && tripQuery.error.status === 404)) {
    return <ErrorView error={tripQuery.error} onRetry={() => void tripQuery.refetch()} style={[styles.root, { flex: 1 }]} />;
  }
  if (!trip) {
    return (
      <View style={[styles.root, styles.missing]}>
        <AppText variant="heading">Trip not found</AppText>
        <Button title="Back to Explore" variant="outlineBlue" size="sm" onPress={() => router.replace('/explore')} />
      </View>
    );
  }
  return <TripDetail trip={trip} />;
}

function TripDetail({ trip }: { trip: Trip }) {
  const insets = useSafeAreaInsets();
  const { user, saved, toggleSaved } = useApp();
  const departures = upcomingDepartures(trip);
  const [selectedId, setSelectedId] = useState(nextDeparture(trip)?.id);
  const selected = departures.find((d) => d.id === selectedId);
  const { organiser } = trip;
  const isSaved = saved.includes(trip.id);
  const nights = trip.days - 1;

  const facts: { icon: IconName; label: string }[] = [
    { icon: 'calendar', label: `${trip.days}D / ${nights}N` },
    { icon: 'bus', label: `${trip.pickupCity} pickup` },
    { icon: 'users', label: `Max ${trip.maxGroup}` },
    trip.trekKm
      ? { icon: 'mountain', label: `${trip.trekKm} km trek` }
      : { icon: 'shield-check', label: trip.difficulty },
  ];

  const book = () => {
    if (!selected) return;
    const target = `/checkout/${trip.id}?departure=${selected.id}`;
    if (!user) startAuth({ returnTo: target });
    else router.push({ pathname: '/checkout/[id]', params: { id: trip.id, departure: selected.id } });
  };

  const share = () => {
    void Share.share({ message: `${trip.title} by ${organiser.name} on Compass, from ${inr(trip.price)} per person.` });
  };

  const openOrganiser = () => router.push({ pathname: '/organiser/[id]', params: { id: organiser.id } });
  const openReviews = () => router.push({ pathname: '/reviews/[id]', params: { id: trip.id } });

  const tiers = selected ? refundTiers(selected.start, trip.cancellation) : [];
  const tierNow = selected ? currentRefundTier(selected.start, trip.cancellation) : null;
  // Departures can be priced differently; show the chosen one, else the trip's "from" price.
  const price = selected?.price ?? trip.price;
  const seats = seatStatus(trip, selected);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <PhotoGallery trip={trip} />
          <View style={[styles.heroBar, { top: insets.top + 8 }]}>
            <Pressable
              style={styles.roundButton}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/explore'))}
              accessibilityLabel="Go back">
              <Icon name="chevron-left" size={20} />
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable style={styles.roundButton} onPress={share} accessibilityLabel="Share trip">
                <Icon name="share" size={17} />
              </Pressable>
              <Pressable
                style={styles.roundButton}
                onPress={() => (user ? toggleSaved(trip.id) : startAuth())}
                accessibilityLabel={isSaved ? 'Remove from saved' : 'Save trip'}
                accessibilityState={{ selected: isSaved }}>
                <Icon name="heart" size={17} color={isSaved ? '#E5484D' : Colors.text} filled={isSaved} />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.sheet}>
          <AppText variant="caption" color={Colors.sunrise}>
            {trip.typeLabel.toUpperCase()} · {trip.difficulty.toUpperCase()}
          </AppText>
          <AppText variant="title" style={{ marginTop: 4, fontSize: 22 }}>
            {trip.title}
          </AppText>
          <View style={styles.ratingRow}>
            {trip.reviewCount > 0 ? (
              <Pressable onPress={openReviews} style={styles.ratingRow} hitSlop={6}>
                <Icon name="star" size={14} color={Colors.sunrise} filled />
                <AppText variant="body" style={{ fontFamily: Fonts.bold }}>
                  {trip.rating.toFixed(1)}
                </AppText>
                <AppText variant="bodySecondary">({plural(trip.reviewCount, 'review')})</AppText>
              </Pressable>
            ) : (
              <AppText variant="bodySecondary">{ratingLabel(trip)} on Compass</AppText>
            )}
            <AppText variant="bodySecondary"> · by </AppText>
            <AppText variant="link" onPress={openOrganiser}>
              {organiser.name}
            </AppText>
          </View>
          <View style={styles.facts}>
            {facts.map((f) => (
              <View key={f.label} style={styles.fact}>
                <Icon name={f.icon} size={19} color={Colors.blue} />
                <AppText variant="small" color={Colors.text} style={{ fontFamily: Fonts.semibold }}>
                  {f.label}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        <SectionBreak />
        <View style={styles.section}>
          <AppText variant="heading">Select departure</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.departures}>
            {departures.map((d) => {
              const full = d.seatsLeft === 0;
              const active = d.id === selectedId;
              const start = parseDate(d.start);
              return (
                <Pressable
                  key={d.id}
                  disabled={full}
                  onPress={() => setSelectedId(d.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active, disabled: full }}
                  style={[styles.departure, active && styles.departureActive, full && styles.departureFull]}>
                  <AppText
                    variant="body"
                    style={{ fontFamily: Fonts.bold }}
                    color={active ? Colors.white : full ? Colors.textMuted : Colors.text}>
                    {shortRange(start, departureEnd(trip, d))}
                  </AppText>
                  <AppText variant="small" color={active ? Colors.white : Colors.textSecondary}>
                    {full ? 'Full' : d.seatsLeft <= 6 ? `${d.seatsLeft} seats left` : `${d.seatsLeft} left`}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.priceRow}>
            <AppText variant="title" style={{ fontSize: 20 }}>{inr(price)}</AppText>
            <AppText variant="bodySecondary"> per person, GST included</AppText>
          </View>
          {selected && depositAllowed(selected.start) && (
            <AppText variant="small" color={Colors.green} style={{ fontFamily: Fonts.semibold, fontSize: 13, marginTop: 2 }}>
              Pay {inr(depositPerSeat(price))} now to hold your seat, the rest by{' '}
              {dayMonth(balanceDueDate(selected.start))}
            </AppText>
          )}
        </View>

        {selected && (
          <>
            <SectionBreak />
            <View style={styles.section}>
              <WhosGoing departureId={selected.id} going={selected.going} returnTo={`/trip/${trip.id}`} />
            </View>
          </>
        )}

        <SectionBreak />
        <Pressable style={[styles.section, styles.organiser]} onPress={openOrganiser} accessibilityRole="button">
          <Avatar initials={organiser.initials} size={42} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AppText variant="subheading">{organiser.name}</AppText>
              {organiser.verified && <Icon name="badge-check" size={15} color={Colors.green} />}
            </View>
            <AppText variant="small">
              {organiser.verified ? 'Verified organiser · ' : ''}
              {organiser.tripsRun} trips since {organiser.since}
            </AppText>
          </View>
          <Icon name="chevron-right" size={18} color={Colors.textSecondary} />
        </Pressable>

        <SectionBreak />
        <View style={styles.section}>
          <AppText variant="heading" style={{ marginBottom: 12 }}>
            Itinerary
          </AppText>
          {trip.itinerary.map((day, i) => {
            const last = i === trip.itinerary.length - 1;
            return (
              <View key={day.title} style={styles.day}>
                <View style={styles.timeline}>
                  <View style={[styles.dot, last && styles.dotHollow]} />
                  {!last && <View style={styles.line} />}
                </View>
                <View style={{ flex: 1, paddingBottom: last ? 0 : 12 }}>
                  <AppText variant="subheading">
                    Day {i + 1} · {day.title}
                  </AppText>
                  <AppText variant="small" style={{ fontSize: 13, lineHeight: 18 }}>{day.body}</AppText>
                </View>
              </View>
            );
          })}
        </View>

        <SectionBreak />
        <View style={[styles.section, styles.inclusions]}>
          <View style={{ flex: 1, gap: 6 }}>
            <AppText variant="heading">Included</AppText>
            {trip.included.map((item) => (
              <View key={item} style={styles.incRow}>
                <Icon name="check" size={15} color={Colors.green} />
                <AppText variant="small" color={Colors.text} style={{ flex: 1, fontSize: 13 }}>
                  {item}
                </AppText>
              </View>
            ))}
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            <AppText variant="heading">Not included</AppText>
            {trip.excluded.map((item) => (
              <View key={item} style={styles.incRow}>
                <Icon name="close" size={15} color={Colors.textMuted} />
                <AppText variant="small" style={{ flex: 1, fontSize: 13 }}>
                  {item}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        <SectionBreak />
        <TripReviews trip={trip} onSeeAll={openReviews} />

        {selected && tierNow && (
          <>
            <SectionBreak />
            <View style={styles.section}>
              <View style={styles.cancelHead}>
                <AppText variant="heading">Cancellation and refunds</AppText>
                <AppText
                  variant="body"
                  color={trip.cancellation.refundable ? Colors.green : Colors.textSecondary}
                  style={{ fontFamily: Fonts.semibold }}>
                  {trip.cancellation.refundable ? 'Refundable' : 'Non-refundable'}
                </AppText>
              </View>
              <View style={styles.tierBar}>
                {tiers.map((t, i) => (
                  <View key={t.label} style={[styles.tierSegment, { backgroundColor: t.percent > 0 ? TIER_COLORS[i] : Colors.border }]} />
                ))}
              </View>
              <View style={styles.tierLabels}>
                {tiers.map((t) => (
                  <View key={t.label} style={{ flex: 1 }}>
                    <AppText variant="body" style={{ fontFamily: Fonts.bold }}>
                      {t.percent}%
                    </AppText>
                    <AppText variant="small">{t.label}</AppText>
                  </View>
                ))}
              </View>
              <AppText variant="small" style={{ marginTop: 10, fontSize: 13, lineHeight: 18 }}>
                {tierNow.percent > 0 && tierNow.until
                  ? `Booking today, you can cancel for ${tierNow.percent}% back until ${dayMonth(tierNow.until)}.`
                  : 'Booking today, cancellations are not refundable.'}{' '}
                If the organiser cancels, you get 100% back.
              </AppText>
            </View>
          </>
        )}

        <SectionBreak />
        <View style={[styles.section, styles.safe]}>
          <Icon name="shield-check" size={22} color={Colors.blue} />
          <View style={{ flex: 1 }}>
            <AppText variant="subheading">Your money is safe with Compass</AppText>
            <AppText variant="small" style={{ fontSize: 13, lineHeight: 18 }}>
              You pay Compass, not the organiser. They get 25% five days before departure and the other 75% two days
              after the trip.
            </AppText>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.bookBar, { paddingBottom: insets.bottom + 12 }]}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <AppText variant="heading">{inr(price)}</AppText>
            <AppText variant="small"> / person</AppText>
          </View>
          <AppText variant="small" numberOfLines={1}>
            {selected ? `${shortRange(parseDate(selected.start), departureEnd(trip, selected))} · ${seats.label}` : 'No upcoming dates'}
          </AppText>
        </View>
        <Button title="Book now" onPress={book} disabled={!selected || seats.full} style={{ paddingHorizontal: 28 }} />
      </View>
    </View>
  );
}

/** Swipeable trip photos with a counter and the photographer's credit. */
function PhotoGallery({ trip }: { trip: Trip }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const { photos } = trip;
  if (photos.length === 0) return <TripImage palette={trip.palette} style={StyleSheet.absoluteFill} hero />;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    setIndex(Math.max(0, Math.min(photos.length - 1, next)));
  };
  const credit = photos[index]?.credit;
  return (
    <>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={32}
        style={StyleSheet.absoluteFill}
        accessibilityLabel={`Photos of ${trip.destination}`}>
        {photos.map((photo) => (
          <TripImage key={photo.url} url={photo.url} palette={trip.palette} style={{ width, height: HERO_HEIGHT }} hero />
        ))}
      </ScrollView>
      {credit && (
        <View style={styles.credit} pointerEvents="none">
          <AppText variant="small" color={Colors.white} numberOfLines={1} style={{ fontSize: 10 }}>
            Photo: {credit}
          </AppText>
        </View>
      )}
      {photos.length > 1 && (
        <View style={styles.photoCount} pointerEvents="none">
          <AppText variant="small" color={Colors.white} style={{ fontFamily: Fonts.semibold }}>
            {index + 1} / {photos.length}
          </AppText>
        </View>
      )}
    </>
  );
}

/** Average rating and the two newest reviews. */
function TripReviews({ trip, onSeeAll }: { trip: Trip; onSeeAll: () => void }) {
  const reviewsQuery = useTripReviews(trip.reviewCount > 0 ? trip.id : '');
  return (
    <View style={styles.section}>
      <View style={styles.cancelHead}>
        <AppText variant="heading">Reviews</AppText>
        {trip.reviewCount > 2 && (
          <Pressable onPress={onSeeAll} hitSlop={8}>
            <AppText variant="link">See all {trip.reviewCount}</AppText>
          </Pressable>
        )}
      </View>
      {trip.reviewCount === 0 ? (
        <AppText variant="bodySecondary" style={{ marginTop: 6 }}>
          This trip is new on Compass, so there are no reviews yet. Travellers can review it after they get back.
        </AppText>
      ) : (
        <>
          <View style={styles.ratingSummary}>
            <AppText variant="title" style={{ fontSize: 30 }}>
              {trip.rating.toFixed(1)}
            </AppText>
            <View style={{ gap: 2 }}>
              <Stars rating={trip.rating} />
              <AppText variant="small">From {plural(trip.reviewCount, 'traveller')} who went</AppText>
            </View>
          </View>
          {reviewsQuery.data?.reviews.slice(0, 2).map((r) => <ReviewCard key={r.id} review={r} />)}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  missing: { alignItems: 'center', justifyContent: 'center', gap: 16 },
  hero: { height: HERO_HEIGHT },
  heroBar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  roundButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  credit: {
    position: 'absolute',
    left: 12,
    bottom: 34,
    maxWidth: '62%',
    backgroundColor: 'rgba(15,23,42,0.45)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  ratingSummary: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, marginBottom: 2 },
  photoCount: {
    position: 'absolute',
    right: 16,
    bottom: 34,
    backgroundColor: 'rgba(15,23,42,0.6)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  sheet: {
    marginTop: -24,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: PagePadding,
    paddingTop: 18,
    paddingBottom: 16,
  },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6, flexWrap: 'wrap' },
  facts: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  fact: { alignItems: 'center', gap: 6, flex: 1 },
  section: { paddingHorizontal: PagePadding, paddingVertical: 16, backgroundColor: Colors.white },
  departures: { gap: 8, paddingVertical: 12 },
  departure: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    minWidth: 92,
  },
  departureActive: { backgroundColor: Colors.blue, borderColor: Colors.blue },
  departureFull: { backgroundColor: Colors.mist, borderColor: Colors.mist },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  organiser: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  day: { flexDirection: 'row', gap: 14 },
  timeline: { width: 14, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.blue, marginTop: 5 },
  dotHollow: { backgroundColor: Colors.white, borderWidth: 2, borderColor: Colors.blue },
  line: { flex: 1, width: 2, backgroundColor: Colors.blueTint, marginTop: 2 },
  inclusions: { flexDirection: 'row', gap: 16 },
  incRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  cancelHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tierBar: { flexDirection: 'row', gap: 4, marginTop: 14 },
  tierSegment: { flex: 1, height: 6, borderRadius: 3 },
  tierLabels: { flexDirection: 'row', marginTop: 8 },
  safe: { flexDirection: 'row', gap: 14 },
  bookBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: PagePadding,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    backgroundColor: Colors.white,
  },
});
