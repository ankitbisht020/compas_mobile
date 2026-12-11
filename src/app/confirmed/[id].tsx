import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { TripImage } from '@/components/trip-image';
import { AppText, Button, Divider } from '@/components/ui';
import { Colors, PagePadding, Radius } from '@/constants/theme';
import { describeBooking } from '@/lib/booking';
import { showAlert } from '@/lib/dialog';
import { dayMonth, formatIsoDay, inr, longRange, plural } from '@/lib/format';
import { useDownloadVoucher } from '@/lib/voucher';
import { errorMessage } from '@/services/api';
import { useApp } from '@/store/app-store';

/** Shown once, right after a successful payment. */
export default function ConfirmedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const booking = useApp().bookings.find((b) => b.id === id);
  const downloadVoucher = useDownloadVoucher();
  const close = () => router.dismissAll();

  if (!booking) {
    return (
      <SafeAreaView style={[styles.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <Button title="Back to Explore" variant="outlineBlue" size="sm" onPress={close} />
      </SafeAreaView>
    );
  }

  const v = describeBooking(booking);
  const leaderDate = formatIsoDay(booking.departure.leaderFrom);
  const { groupChatUrl } = booking.departure;
  const viewBooking = () => {
    router.dismissAll();
    router.push({ pathname: '/booking/[id]', params: { id: booking.id } });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <Pressable onPress={close} hitSlop={12} accessibilityLabel="Close">
          <Icon name="close" size={22} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.check}>
          <Icon name="check" size={32} color={Colors.green} strokeWidth={2.5} />
        </View>
        <AppText variant="title" style={styles.center}>
          You&apos;re going to {v.trip.destination}!
        </AppText>
        <AppText variant="bodySecondary" style={[styles.center, { marginTop: 6 }]}>
          Booking {booking.id} · {plural(booking.travellers.length, 'traveller')} · voucher and receipt below
        </AppText>

        <View style={styles.tripRow}>
          <TripImage url={v.trip.photo} palette={v.trip.palette} style={styles.thumb} />
          <View style={{ flex: 1 }}>
            <AppText variant="subheading">{v.trip.title}</AppText>
            <AppText variant="small">
              {longRange(v.start, v.end)} · {v.organiser.name}
            </AppText>
            <AppText variant="small">
              Pickup {v.trip.pickupTime}, {v.trip.pickupPoint}
            </AppText>
          </View>
        </View>

        <Divider />
        <View style={styles.amountRow}>
          <AppText variant="bodySecondary">Paid today</AppText>
          <AppText variant="subheading">{inr(v.paid)}</AppText>
        </View>
        {v.balance > 0 && (
          <>
            <Divider />
            <View style={styles.amountRow}>
              <AppText variant="bodySecondary">Balance due by {dayMonth(v.dueDate)}</AppText>
              <AppText variant="subheading" color={Colors.warnText}>
                {inr(v.balance)}
              </AppText>
            </View>
          </>
        )}

        <View style={styles.next}>
          <AppText variant="subheading">What happens next</AppText>
          <AppText variant="bodySecondary" style={{ marginTop: 6 }}>
            {v.balance > 0 ? `Pay the balance by ${dayMonth(v.dueDate)} to keep your seats. ` : ''}
            Your trip leader&apos;s name and number arrive on {leaderDate}, 48 hours before departure.
            {groupChatUrl ? '' : ` ${v.organiser.name} will also share the trip group chat link in your booking.`}
          </AppText>
        </View>
      </ScrollView>

      <View style={styles.actions}>
        {groupChatUrl ? (
          <>
            <Button title="Join the trip group chat" icon="message" onPress={() => void Linking.openURL(groupChatUrl)} />
            <Button title="View booking" variant="outline" onPress={viewBooking} />
          </>
        ) : (
          <Button title="View booking" onPress={viewBooking} />
        )}
        <Button
          title="Download voucher (PDF)"
          variant="link"
          onPress={() => downloadVoucher(booking).catch((e: unknown) => showAlert("Couldn't create the voucher", errorMessage(e)))}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  top: { alignItems: 'flex-end', paddingHorizontal: PagePadding, height: 52, justifyContent: 'center' },
  content: { paddingHorizontal: PagePadding + 2, paddingBottom: 24 },
  check: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.greenTint,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  center: { textAlign: 'center' },
  tripRow: { flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 24, marginBottom: 14 },
  thumb: { width: 56, height: 56, borderRadius: Radius.lg },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  next: { backgroundColor: Colors.mist, borderRadius: Radius.lg, padding: 14, marginTop: 14 },
  actions: { paddingHorizontal: PagePadding + 2, gap: 10, paddingTop: 8 },
});
