import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { TripImage } from '@/components/trip-image';
import { SignInPrompt } from '@/components/sign-in-prompt';
import { AppText, Button, Pill } from '@/components/ui';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import type { Booking, PrivateRequest } from '@/data/types';
import { describeBooking } from '@/lib/booking';
import { dayMonth, inr, longRange, plural } from '@/lib/format';
import { useApp } from '@/store/app-store';

const TABS = ['Upcoming', 'Past', 'Cancelled'] as const;
type Tab = (typeof TABS)[number];

export default function MyTripsScreen() {
  const { user, bookings, requests, refreshMe } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await refreshMe().catch(() => {});
    setRefreshing(false);
  };
  const [tab, setTab] = useState<Tab>('Upcoming');

  if (!user) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <AppText variant="display" style={styles.title}>
          My trips
        </AppText>
        <SignInPrompt
          icon="briefcase"
          title="Your trips live here"
          body="Log in to see your bookings, pay balances and join trip group chats."
        />
      </SafeAreaView>
    );
  }

  const shown = bookings.filter((b) => {
    if (tab === 'Cancelled') return b.status === 'cancelled';
    if (b.status === 'cancelled') return false;
    return tab === 'Past' ? describeBooking(b).isPast : !describeBooking(b).isPast;
  });

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={Colors.blue} />}>
        <AppText variant="display" style={styles.title}>
          My trips
        </AppText>
        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === t }}
              style={[styles.tab, tab === t && styles.tabActive]}>
              <AppText variant="body" style={{ fontFamily: Fonts.semibold }} color={tab === t ? Colors.blue : Colors.textSecondary}>
                {t}
              </AppText>
            </Pressable>
          ))}
        </View>

        {shown.length === 0 ? (
          <View style={styles.empty}>
            <AppText variant="bodySecondary" style={{ textAlign: 'center' }}>
              {tab === 'Upcoming' ? 'No upcoming trips yet.' : `No ${tab.toLowerCase()} trips.`}
            </AppText>
            {tab === 'Upcoming' && (
              <Button title="Find a trip" size="sm" variant="outlineBlue" onPress={() => router.navigate('/explore')} />
            )}
          </View>
        ) : (
          shown.map((b) => <BookingCard key={b.id} booking={b} />)
        )}

        {tab === 'Upcoming' && requests.length > 0 && (
          <View style={styles.requests}>
            <AppText variant="heading" style={{ marginBottom: 4 }}>
              Private trip requests
            </AppText>
            {requests.map((r) => (
              <RequestRow key={r.id} request={r} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function BookingCard({ booking }: { booking: Booking }) {
  const v = describeBooking(booking);
  const open = () => router.push({ pathname: '/booking/[id]', params: { id: booking.id } });

  return (
    <Pressable onPress={open} style={({ pressed }) => [styles.card, pressed && { backgroundColor: Colors.mist }]}>
      <TripImage url={v.trip.photo} palette={v.trip.palette} style={styles.thumb} />
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="subheading" numberOfLines={2}>
          {v.trip.title}
        </AppText>
        <AppText variant="small" numberOfLines={1}>
          {longRange(v.start, v.end)} · {plural(booking.travellers.length, 'traveller')}
        </AppText>
        <View style={styles.statusRow}>
          {booking.status === 'cancelled' ? (
            <Pill label={booking.refund ? `Refund ${inr(booking.refund)}` : 'No refund'} tone="neutral" />
          ) : booking.cancellationRequest?.status === 'pending' ? (
            <Pill label="Cancellation requested" tone="info" />
          ) : v.balance > 0 && !v.isPast ? (
            <>
              <Pill label={`Balance due ${dayMonth(v.dueDate)}`} tone="warn" />
              <AppText variant="link" style={{ fontFamily: Fonts.bold }}>
                Pay {inr(v.balance)}
              </AppText>
            </>
          ) : (
            <Pill label={v.isPast ? 'Completed' : 'Paid in full'} tone="success" />
          )}
        </View>
      </View>
    </Pressable>
  );
}

function RequestRow({ request }: { request: PrivateRequest }) {
  return (
    <View style={styles.request}>
      <View style={styles.requestIcon}>
        <Icon name="message-square" size={20} color={Colors.blue} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="subheading">{request.title}</AppText>
        <AppText variant="bodySecondary">
          {request.organiser.name} · {request.dates}
        </AppText>
        <View style={styles.statusRow}>
          {request.status === 'declined' ? (
            <Pill label="Declined" tone="neutral" />
          ) : request.status === 'accepted' ? (
            <Pill label="Accepted" tone="success" />
          ) : request.status === 'quote' && request.quotePerPerson ? (
            <>
              <Pill label="Quote ready" tone="info" />
              <AppText variant="body" style={{ fontFamily: Fonts.semibold }}>
                {inr(request.quotePerPerson)} per person
              </AppText>
            </>
          ) : (
            <Pill label="Waiting for quote" tone="neutral" />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  title: { paddingHorizontal: PagePadding, paddingTop: 16 },
  tabs: {
    flexDirection: 'row',
    gap: 20,
    marginHorizontal: PagePadding,
    marginTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  tab: { paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  tabActive: { borderBottomColor: Colors.blue },
  card: {
    flexDirection: 'row',
    gap: 14,
    paddingHorizontal: PagePadding,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    alignItems: 'center',
  },
  thumb: { width: 60, height: 60, borderRadius: Radius.lg },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4, flexWrap: 'wrap' },
  empty: { alignItems: 'center', gap: 14, padding: 40 },
  requests: { paddingHorizontal: PagePadding, paddingTop: 24 },
  request: { flexDirection: 'row', gap: 14, paddingVertical: 12 },
  requestIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.blueTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
