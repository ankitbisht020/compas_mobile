import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { ReviewCard, StarPicker } from '@/components/reviews';
import { AppText, Button, Field, Row, ScreenHeader, SectionBreak } from '@/components/ui';
import { WhosGoing } from '@/components/whos-going';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import type { Booking } from '@/data/types';
import { describeBooking } from '@/lib/booking';
import { confirmAction, showAlert } from '@/lib/dialog';
import { dayMonth, formatIsoDay, formatPhone, inr, longRange, plural, weekdayDayMonth } from '@/lib/format';
import { useDownloadVoucher } from '@/lib/voucher';
import { errorMessage, requestCancellation, reviewBooking, startPayment, withdrawCancellation } from '@/services/api';
import { payOrder } from '@/services/payments';
import { useApp } from '@/store/app-store';

export default function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const booking = useApp().bookings.find((b) => b.id === id);

  if (!booking) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <ScreenHeader title="Booking" />
        <View style={{ alignItems: 'center', padding: 40, gap: 16 }}>
          <AppText variant="bodySecondary">We couldn&apos;t find this booking.</AppText>
          <Button title="Go to My trips" size="sm" variant="outlineBlue" onPress={() => router.navigate('/trips')} />
        </View>
      </SafeAreaView>
    );
  }
  return <BookingDetail booking={booking} />;
}

function BookingDetail({ booking }: { booking: Booking }) {
  const { upsertBooking } = useApp();
  const downloadVoucher = useDownloadVoucher();
  const v = describeBooking(booking);
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const cancelled = booking.status === 'cancelled';
  const active = !cancelled && !v.isPast;
  const request = booking.cancellationRequest;
  const pendingRequest = request?.status === 'pending' ? request : undefined;
  const { leader, groupChatUrl, leaderFrom } = booking.departure;

  const pay = async () => {
    setPaying(true);
    try {
      upsertBooking(await payOrder(await startPayment(booking.id)));
    } catch (e) {
      showAlert('Payment failed', errorMessage(e));
    } finally {
      setPaying(false);
    }
  };

  const confirmCancel = () =>
    confirmAction({
      title: 'Ask to cancel this booking?',
      message:
        v.refundIfCancelled > 0
          ? `Compass checks your request, usually within a working day. If approved, you get ${inr(v.refundIfCancelled)} back in 5–7 working days.`
          : 'Compass checks your request, usually within a working day. This booking is past the refund window, so nothing would be refunded.',
      cancelText: 'Keep booking',
      confirmText: 'Send request',
      destructive: true,
      onConfirm: async () => {
        setCancelling(true);
        try {
          upsertBooking(await requestCancellation(booking.id, reason.trim() || undefined));
          setReason('');
        } catch (e) {
          showAlert("Couldn't send your request", errorMessage(e));
        } finally {
          setCancelling(false);
        }
      },
    });

  const confirmWithdraw = () =>
    confirmAction({
      title: 'Keep this booking?',
      message: 'Your cancellation request will be withdrawn and the booking stays as it is.',
      cancelText: 'Not now',
      confirmText: 'Keep booking',
      onConfirm: async () => {
        setCancelling(true);
        try {
          upsertBooking(await withdrawCancellation(booking.id));
        } catch (e) {
          showAlert("Couldn't withdraw the request", errorMessage(e));
        } finally {
          setCancelling(false);
        }
      },
    });

  const download = () =>
    downloadVoucher(booking).catch((e: unknown) => showAlert("Couldn't create the voucher", errorMessage(e)));

  const openMaps = () => {
    const q = encodeURIComponent(`${v.trip.pickupPoint}, ${v.trip.pickupCity}`);
    const url = Platform.OS === 'ios' ? `maps:?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
    void Linking.openURL(url);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader
        title={`Booking ${booking.id}`}
        right={
          <Pressable onPress={() => router.push('/help')} hitSlop={8}>
            <AppText variant="link">Help</AppText>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} style={{ borderTopWidth: 1, borderTopColor: Colors.divider }}>
        <View style={styles.section}>
          <AppText variant="title" style={{ fontSize: 20 }}>{v.trip.title}</AppText>
          <AppText variant="bodySecondary" style={{ marginTop: 4 }}>
            {longRange(v.start, v.end)} · {v.organiser.name} · {plural(booking.travellers.length, 'traveller')}
          </AppText>

          {cancelled ? (
            <View style={[styles.banner, { backgroundColor: Colors.mist }]}>
              <View style={{ flex: 1 }}>
                <AppText variant="subheading">Cancelled</AppText>
                <AppText variant="small">
                  {booking.refund ? `${inr(booking.refund)} refund is on its way (5–7 working days).` : 'No refund was due.'}
                </AppText>
                {request?.status === 'approved' && request.adminNote && (
                  <AppText variant="small" style={{ marginTop: 4 }}>
                    From Compass: {request.adminNote}
                  </AppText>
                )}
              </View>
            </View>
          ) : pendingRequest ? (
            <View style={[styles.banner, { backgroundColor: Colors.blueTint }]}>
              <View style={{ flex: 1 }}>
                <AppText variant="subheading" color={Colors.blue}>
                  Cancellation requested
                </AppText>
                <AppText variant="small">
                  Compass is checking it, usually within a working day.{' '}
                  {pendingRequest.refundQuote > 0
                    ? `If approved, you get ${inr(pendingRequest.refundQuote)} back.`
                    : 'No refund is due under this booking’s rules.'}
                </AppText>
              </View>
            </View>
          ) : active && v.balance > 0 ? (
            <View style={styles.banner}>
              <View style={{ flex: 1 }}>
                <AppText variant="subheading" color={Colors.warnText}>
                  {inr(v.balance)} due by {dayMonth(v.dueDate)}
                </AppText>
                <AppText variant="small" color={Colors.warnText}>
                  Unpaid seats are released after that
                </AppText>
              </View>
              <Button title="Pay now" size="sm" onPress={pay} loading={paying} />
            </View>
          ) : null}
        </View>

        <SectionBreak />
        <View style={styles.section}>
          <AppText variant="heading" style={styles.sectionTitle}>
            Trip day
          </AppText>
          <Row label="Pickup" value={`${v.trip.pickupPoint}, ${v.trip.pickupCity} · ${weekdayDayMonth(v.start).split(' ')[0]} ${v.trip.pickupTime}`} />
          <Row
            label="Trip leader"
            value={leader ? `${leader.name} · ${formatPhone(leader.phone)}` : `Shared on ${formatIsoDay(leaderFrom)}`}
          />
          {!cancelled && (
            <>
              {leader && !v.isPast && (
                <ActionRow icon="phone" label={`Call ${leader.name.split(' ')[0]}`} onPress={() => void Linking.openURL(`tel:+91${leader.phone}`)} />
              )}
              {groupChatUrl ? (
                <ActionRow icon="message" label="Join the trip group chat" onPress={() => void Linking.openURL(groupChatUrl)} />
              ) : (
                !v.isPast && (
                  <View style={styles.pending}>
                    <Icon name="message" size={18} color={Colors.textMuted} />
                    <AppText variant="small" style={{ flex: 1 }}>
                      {v.organiser.name} will add the trip group chat link here before you leave.
                    </AppText>
                  </View>
                )
              )}
              {!v.isPast && <ActionRow icon="map-pin" label="Open pickup point in Maps" onPress={openMaps} />}
            </>
          )}
        </View>

        <SectionBreak />
        <View style={styles.section}>
          <AppText variant="heading" style={styles.sectionTitle}>
            Travellers
          </AppText>
          {booking.travellers.map((t) => (
            <Row
              key={`${t.name}-${t.phone}`}
              label={
                <AppText variant="body">
                  <AppText variant="body" style={{ fontFamily: Fonts.semibold }}>
                    {t.name}
                  </AppText>
                  <AppText variant="bodySecondary">
                    {t.age ? ` · ${t.age}` : ''}
                    {t.isYou ? ' · You' : ''}
                  </AppText>
                </AppText>
              }
              value="Details complete"
              valueColor={Colors.green}
            />
          ))}
        </View>

        {booking.status === 'confirmed' && (
          <>
            <SectionBreak />
            <View style={styles.section}>
              <WhosGoing departureId={booking.departureId} returnTo={`/booking/${booking.id}`} />
            </View>
          </>
        )}

        <SectionBreak />
        <View style={styles.section}>
          <AppText variant="heading" style={styles.sectionTitle}>
            Payment
          </AppText>
          <Row label={`Trip total (${booking.travellers.length} × ${inr(booking.pricePerSeat)})`} value={inr(booking.total)} />
          {booking.payments.map((p) => (
            <Row key={p.id} label={`Paid on ${formatIsoDay(p.date)}${p.method ? ` by ${p.method}` : ''}`} value={inr(p.amount)} />
          ))}
          <Row label="Balance" value={inr(v.balance)} valueColor={v.balance > 0 ? Colors.warnText : Colors.text} />
          {cancelled && booking.refund ? <Row label="Refund" value={inr(booking.refund)} valueColor={Colors.green} /> : null}
          <ActionRow icon="download" label={cancelled ? 'Download receipt' : 'Download voucher and receipt'} onPress={download} />
        </View>

        {(booking.summary.canReview || booking.review) && (
          <>
            <SectionBreak />
            {booking.review ? (
              <View style={styles.section}>
                <AppText variant="heading">Your review</AppText>
                <ReviewCard review={booking.review} />
              </View>
            ) : (
              <WriteReview booking={booking} />
            )}
          </>
        )}

        {active && pendingRequest && (
          <>
            <SectionBreak />
            <View style={styles.section}>
              <AppText variant="heading" style={styles.sectionTitle}>
                Your cancellation request
              </AppText>
              <Row label="Sent" value={formatIsoDay(pendingRequest.requestedAt.slice(0, 10))} />
              <Row label="Refund if approved" value={inr(pendingRequest.refundQuote)} />
              {pendingRequest.reason ? <Row label="Your reason" value={pendingRequest.reason} /> : null}
              <AppText variant="small" style={{ marginTop: 10 }}>
                Nothing is cancelled until Compass approves it. Changed your mind? Withdraw the request and keep your seat.
              </AppText>
              <Button title="Withdraw request" variant="outline" onPress={confirmWithdraw} loading={cancelling} style={{ marginTop: 16 }} />
            </View>
          </>
        )}

        {active && booking.summary.canRequestCancellation && (
          <>
            <SectionBreak />
            <View style={styles.section}>
              <AppText variant="heading" style={styles.sectionTitle}>
                Cancel this booking
              </AppText>
              {request?.status === 'rejected' && (
                <View style={[styles.note, { marginBottom: 12 }]}>
                  <AppText variant="subheading" color={Colors.danger}>
                    Your last request wasn&apos;t approved
                  </AppText>
                  {request.adminNote && <AppText variant="small">{request.adminNote}</AppText>}
                </View>
              )}
              <AppText variant="body">
                {v.refundPercent > 0 ? (
                  <>
                    If you cancel now, you get{' '}
                    <AppText variant="body" style={{ fontFamily: Fonts.bold }}>
                      {inr(v.refundIfCancelled)} back
                    </AppText>{' '}
                    ({v.refundPercent}% of the {inr(v.paid)} paid).{v.noRefundFrom && ` From ${v.noRefundFrom} there is no refund.`}
                  </>
                ) : v.refundable ? (
                  'It is past the refund window, so cancelling now gets no refund.'
                ) : (
                  'This booking is non-refundable, so cancelling gets no refund.'
                )}
              </AppText>
              <AppText variant="small" style={{ marginTop: 10 }}>
                You send a request and Compass confirms it, usually within a working day. Refunds then reach your UPI or card in 5–7
                working days. If {v.organiser.name} cancels, you get everything back.
              </AppText>
              <Field
                label="Why are you cancelling? (optional)"
                placeholder="e.g. Can't get leave from work"
                value={reason}
                onChangeText={setReason}
                maxLength={500}
                containerStyle={{ marginTop: 14 }}
              />
              <Button title="Request cancellation" variant="danger" onPress={confirmCancel} loading={cancelling} style={{ marginTop: 16 }} />
            </View>
          </>
        )}

        <SectionBreak />
        <Pressable
          style={[styles.section, styles.help]}
          onPress={() => router.push({ pathname: '/support/new', params: { bookingId: booking.id } })}>
          <Icon name="help" size={19} color={Colors.blue} />
          <AppText variant="body" style={{ flex: 1, fontFamily: Fonts.semibold }}>
            Get help with this booking
          </AppText>
          <Icon name="chevron-right" size={18} color={Colors.textMuted} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Stars and a few words about a finished trip; shown on the trip page for other travellers. */
function WriteReview({ booking }: { booking: Booking }) {
  const { upsertBooking } = useApp();
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);
    try {
      upsertBooking(await reviewBooking(booking.id, { rating, body: body.trim() || undefined }));
    } catch (e) {
      showAlert("Couldn't post your review", errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={[styles.section, { gap: 12 }]}>
      <View>
        <AppText variant="heading">How was {booking.trip.destination}?</AppText>
        <AppText variant="small">Your review helps other travellers choose, and {booking.trip.organiser.name} sees it too.</AppText>
      </View>
      <StarPicker value={rating} onChange={setRating} />
      <Field
        label="Tell others about it (optional)"
        placeholder="The trail, the food, the trip leader…"
        value={body}
        onChangeText={setBody}
        multiline
        maxLength={1000}
        style={{ minHeight: 88, textAlignVertical: 'top', paddingTop: 12 }}
      />
      <Button title="Post review" onPress={send} loading={sending} disabled={rating === 0} />
    </View>
  );
}

function ActionRow({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]} accessibilityRole="button">
      <Icon name={icon} size={18} color={Colors.blue} />
      <AppText variant="body" style={{ fontFamily: Fonts.semibold }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  section: { paddingHorizontal: PagePadding, paddingVertical: 16 },
  sectionTitle: { marginBottom: 8 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.sunriseTint,
    borderRadius: Radius.lg,
    padding: 14,
    marginTop: 14,
  },
  action: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  help: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pending: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  note: { backgroundColor: Colors.mist, borderRadius: Radius.lg, padding: 12, gap: 2 },
});
