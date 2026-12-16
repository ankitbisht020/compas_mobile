import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GenderPicker } from '@/components/gender-picker';
import { Icon } from '@/components/icon';
import { TripImage } from '@/components/trip-image';
import { LoadingView } from '@/components/query-state';
import {
  AppText,
  Avatar,
  Button,
  Checkbox,
  Divider,
  Field,
  initialsOf,
  RadioDot,
  Row,
  ScreenHeader,
  SectionBreak,
} from '@/components/ui';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import type { Departure, Gender, SavedTraveller, Traveller, Trip } from '@/data/types';
import { showAlert } from '@/lib/dialog';
import { ageFromDob, dayMonth, inr, longRange, maskPhone, parseDate } from '@/lib/format';
import { balanceDueDate, currentRefundTier, depositAllowed, HOLD_SECONDS, noRefundFrom, quote } from '@/lib/pricing';
import { departureEnd } from '@/lib/trips';
import { ApiError, createBooking, errorMessage, holdSeats, releaseHold } from '@/services/api';
import { payOrder } from '@/services/payments';
import { useTrip } from '@/services/queries';
import { useApp, type Profile } from '@/store/app-store';

const MAX_SEATS_PER_BOOKING = 10;

type GuestForm = { name: string; age: string; gender: Gender | null; phone: string };
const EMPTY_GUEST: GuestForm = { name: '', age: '', gender: null, phone: '' };

export default function CheckoutScreen() {
  const { id, departure: departureId } = useLocalSearchParams<{ id: string; departure: string }>();
  const { user } = useApp();
  const tripQuery = useTrip(id);
  const trip = tripQuery.data;
  const departure = trip?.departures.find((d) => d.id === departureId);

  if (!trip && tripQuery.isPending) return <LoadingView style={[styles.root, { flex: 1 }]} />;
  if (!trip || !departure || !user) {
    return (
      <SafeAreaView style={[styles.root, { alignItems: 'center', justifyContent: 'center', gap: 16 }]}>
        <AppText variant="heading">This booking can&apos;t be started</AppText>
        <Button title="Back" variant="outlineBlue" size="sm" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }
  return <Checkout trip={trip} departure={departure} user={user} />;
}

function guestErrors(g: GuestForm) {
  const age = Number(g.age);
  return {
    name: g.name.trim().length < 2 ? 'Enter their full name.' : undefined,
    age: !g.age || !Number.isInteger(age) ? 'Enter age.' : age < 5 || age > 90 ? 'Travellers must be 5–90.' : undefined,
    gender: g.gender ? undefined : 'Choose one.',
    phone: g.phone.length !== 10 ? 'Enter a 10-digit number.' : undefined,
  };
}

type Hold = { id: string; seats: number; /** Local time the hold runs out (device clock). */ deadline: number };

function Checkout({ trip, departure, user }: { trip: Trip; departure: Departure; user: Profile }) {
  const { upsertBooking, travellers } = useApp();
  const { organiser } = trip;
  const start = parseDate(departure.start);
  const end = departureEnd(trip, departure);
  // Seats free when the screen opened; our own hold lowers the live count afterwards.
  const [maxSeats] = useState(() => Math.max(1, Math.min(departure.seatsLeft, MAX_SEATS_PER_BOOKING)));
  const canDeposit = depositAllowed(departure.start);

  const [seats, setSeats] = useState(1);
  const [guests, setGuests] = useState<GuestForm[]>([]);
  const [mode, setMode] = useState<'deposit' | 'full'>(canDeposit ? 'deposit' : 'full');
  const [agreed, setAgreed] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [paying, setPaying] = useState(false);

  // Seat hold on the server: placed on open, replaced when the seat count changes,
  // and given back if the traveller leaves without paying.
  const [hold, setHold] = useState<Hold | null>(null);
  const [holding, setHolding] = useState(true);
  const [holdError, setHoldError] = useState<string | null>(null);
  const [holdAttempt, setHoldAttempt] = useState(0);
  const heldId = useRef<string | null>(null);
  const booked = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      setHolding(true);
      setHoldError(null);
      try {
        const next = await holdSeats(departure.id, seats);
        if (cancelled) return;
        heldId.current = next.id;
        // Count down on the device clock (a few seconds early) so a wrong phone clock can't mislead.
        setHold({ id: next.id, seats: next.seats, deadline: Date.now() + (HOLD_SECONDS - 5) * 1000 });
      } catch (e) {
        if (cancelled) return;
        setHold(null);
        setHoldError(errorMessage(e, "We couldn't hold your seats. Please try again."));
      } finally {
        if (!cancelled) setHolding(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [departure.id, seats, holdAttempt]);

  useEffect(
    () => () => {
      if (heldId.current && !booked.current) releaseHold(heldId.current).catch(() => {});
    },
    [],
  );

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const holdLeft = hold ? Math.max(0, Math.round((hold.deadline - now) / 1000)) : 0;

  const changeSeats = (next: number) => {
    const n = Math.max(1, Math.min(maxSeats, next));
    setSeats(n);
    setGuests((gs) => Array.from({ length: n - 1 }, (_, i) => gs[i] ?? EMPTY_GUEST));
  };

  const updateGuest = (i: number, patch: Partial<GuestForm>) =>
    setGuests((gs) => gs.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));

  const fillFromSaved = (i: number, t: SavedTraveller) =>
    updateGuest(i, { name: t.name, age: String(ageFromDob(t.dob) ?? ''), gender: t.gender, phone: t.phone });
  // Saved travellers not already filled in on another seat.
  const savedFor = (i: number) =>
    travellers.filter((t) => !guests.some((g, idx) => idx !== i && g.phone === t.phone && g.name === t.name));

  const q = quote(departure.price, seats, mode);
  const dueBy = dayMonth(balanceDueDate(departure.start));
  const tier = currentRefundTier(departure.start, trip.cancellation);
  const refundNow = Math.round((q.payNow * tier.percent) / 100);
  const holdExpired = !!hold && holdLeft <= 0;
  const holdReady = !!hold && !holdExpired && !holding && hold.seats === seats;
  const mmss = `${String(Math.floor(holdLeft / 60)).padStart(2, '0')}:${String(holdLeft % 60).padStart(2, '0')}`;
  const allGuestsValid = guests.every((g) => Object.values(guestErrors(g)).every((e) => !e));
  const youAge = ageFromDob(user.dob);

  const pay = async () => {
    if (!allGuestsValid || !agreed) {
      setShowErrors(true);
      return;
    }
    if (!hold || !holdReady) return;
    setPaying(true);
    const travellers: Traveller[] = [
      { name: user.name, age: youAge ?? 0, gender: user.gender, phone: user.phone, isYou: true },
      ...guests.map((g) => ({ name: g.name.trim(), age: Number(g.age), gender: g.gender!, phone: g.phone })),
    ];
    try {
      const { payment } = await createBooking({ holdId: hold.id, payMode: mode, travellers });
      const booking = await payOrder(payment);
      booked.current = true;
      upsertBooking(booking);
      router.replace({ pathname: '/confirmed/[id]', params: { id: booking.id } });
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (code === 'hold_expired' || code === 'seats_gone') {
        booked.current = code === 'seats_gone'; // That hold is spent either way.
        setHold(null);
        setHoldError(errorMessage(e));
      }
      showAlert(code === 'payment_failed' ? 'Payment failed' : "Couldn't complete the booking", errorMessage(e));
    } finally {
      setPaying(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScreenHeader title="Review and pay" />
      <View style={[styles.hold, (holdExpired || holdError) && styles.holdExpired]}>
        {holding && !hold ? (
          <ActivityIndicator size="small" color={Colors.warnText} />
        ) : (
          <Icon name="timer" size={17} color={holdExpired || holdError ? Colors.danger : Colors.warnText} />
        )}
        {holdError || holdExpired ? (
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <AppText variant="small" color={Colors.danger} style={{ flex: 1, fontSize: 13 }}>
              {holdError ?? 'Your hold has expired.'}
            </AppText>
            <Pressable onPress={() => setHoldAttempt((n) => n + 1)} hitSlop={8} disabled={holding}>
              <AppText variant="link">{holding ? 'Holding…' : 'Hold again'}</AppText>
            </Pressable>
          </View>
        ) : !hold ? (
          <AppText variant="small" color={Colors.warnText} style={{ flex: 1, fontSize: 13 }}>
            Holding your {seats === 1 ? 'seat' : 'seats'}…
          </AppText>
        ) : (
          <AppText variant="small" color={Colors.warnText} style={{ flex: 1, fontSize: 13 }}>
            Your {seats === 1 ? 'seat is' : `${seats} seats are`} held for{' '}
            <AppText variant="small" color={Colors.warnText} style={{ fontFamily: Fonts.bold, fontSize: 13 }}>
              {mmss}
            </AppText>
            . Pay to confirm {seats === 1 ? 'it' : 'them'}.
          </AppText>
        )}
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={[styles.section, styles.summary]}>
            <TripImage url={trip.photos[0]?.url} palette={trip.palette} style={styles.thumb} />
            <View style={{ flex: 1 }}>
              <AppText variant="subheading">{trip.title}</AppText>
              <AppText variant="small">
                {longRange(start, end)} · {organiser.name}
              </AppText>
            </View>
            <Pressable onPress={() => router.back()} hitSlop={8}>
              <AppText variant="link">Change</AppText>
            </Pressable>
          </View>

          <SectionBreak />
          <View style={styles.section}>
            <View style={styles.travellersHead}>
              <AppText variant="heading">Travellers</AppText>
              <View style={styles.stepper}>
                <Pressable
                  onPress={() => changeSeats(seats - 1)}
                  disabled={seats <= 1}
                  style={[styles.stepButton, styles.stepMinus, seats <= 1 && { opacity: 0.4 }]}
                  accessibilityLabel="Remove traveller">
                  <Icon name="minus" size={15} />
                </Pressable>
                <AppText variant="heading" style={{ minWidth: 20, textAlign: 'center' }}>
                  {seats}
                </AppText>
                <Pressable
                  onPress={() => changeSeats(seats + 1)}
                  disabled={seats >= maxSeats}
                  style={[styles.stepButton, styles.stepPlus, seats >= maxSeats && { opacity: 0.4 }]}
                  accessibilityLabel="Add traveller">
                  <Icon name="plus" size={15} color={Colors.white} />
                </Pressable>
              </View>
            </View>

            <View style={styles.you}>
              <Avatar initials={initialsOf(user.name)} uri={user.avatarUrl} size={38} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <AppText variant="subheading">{user.name}</AppText>
                  <AppText variant="caption" color={Colors.blue}>
                    YOU
                  </AppText>
                </View>
                <AppText variant="small">
                  {youAge ?? '–'} · {user.gender} · {maskPhone(user.phone)}
                </AppText>
              </View>
              <Pressable onPress={() => router.push('/account/edit')} hitSlop={8} accessibilityHint="Edit your personal details">
                <AppText variant="link">Edit</AppText>
              </Pressable>
            </View>

            {guests.map((g, i) => {
              const errs: Partial<ReturnType<typeof guestErrors>> = showErrors ? guestErrors(g) : {};
              return (
                <View key={i} style={styles.guest}>
                  <Divider style={{ marginBottom: 16 }} />
                  <AppText variant="subheading" style={{ marginBottom: 12 }}>
                    Traveller {i + 2}
                  </AppText>
                  {savedFor(i).length > 0 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.savedChips}
                      style={{ marginBottom: 14 }}>
                      {savedFor(i).map((t) => {
                        const picked = g.name === t.name && g.phone === t.phone;
                        return (
                          <Pressable
                            key={t.id}
                            onPress={() => fillFromSaved(i, t)}
                            style={[styles.savedChip, picked && styles.savedChipActive]}
                            accessibilityRole="button"
                            accessibilityLabel={`Fill in ${t.name}`}>
                            <Icon name="user" size={14} color={picked ? Colors.blue : Colors.text} />
                            <AppText variant="small" color={picked ? Colors.blue : Colors.text} style={{ fontFamily: Fonts.semibold }}>
                              {t.name}
                            </AppText>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  )}
                  <View style={{ gap: 14 }}>
                    <Field
                      label="Full name as on ID"
                      placeholder="e.g. Riya Sharma"
                      value={g.name}
                      onChangeText={(v) => updateGuest(i, { name: v })}
                      autoCapitalize="words"
                      error={errs.name}
                    />
                    <Field
                      label="Age"
                      placeholder="Age"
                      value={g.age}
                      onChangeText={(v) => updateGuest(i, { age: v.replace(/\D/g, '').slice(0, 3) })}
                      keyboardType="number-pad"
                      containerStyle={{ width: 100 }}
                      error={errs.age}
                    />
                    <View style={{ gap: 8 }}>
                      <AppText variant="label">Gender</AppText>
                      <GenderPicker compact value={g.gender} onChange={(gender) => updateGuest(i, { gender })} />
                      {errs.gender && (
                        <AppText variant="small" color={Colors.danger}>
                          {errs.gender}
                        </AppText>
                      )}
                    </View>
                    <Field
                      label="Mobile number"
                      placeholder="+91"
                      value={g.phone ? `+91 ${g.phone}` : ''}
                      onChangeText={(v) =>
                        updateGuest(i, { phone: v.replace(/^\+91\s?/, '').replace(/\D/g, '').slice(0, 10) })
                      }
                      keyboardType="phone-pad"
                      error={errs.phone}
                    />
                  </View>
                </View>
              );
            })}
          </View>

          <SectionBreak />
          <View style={styles.section}>
            <AppText variant="heading" style={{ marginBottom: 8 }}>
              How do you want to pay?
            </AppText>
            {canDeposit ? (
              <>
                <PayOption
                  selected={mode === 'deposit'}
                  onPress={() => setMode('deposit')}
                  title="Pay 30% now"
                  subtitle={`Rest ${inr(quote(departure.price, seats, 'deposit').balance)} by ${dueBy}`}
                  amount={q.deposit}
                />
                <Divider />
              </>
            ) : (
              <AppText variant="small" style={{ marginBottom: 4 }}>
                This trip leaves within 7 days, so the full amount is due now.
              </AppText>
            )}
            <PayOption
              selected={mode === 'full'}
              onPress={() => setMode('full')}
              title="Pay in full"
              subtitle="Nothing left to pay later"
              amount={q.total}
            />
          </View>

          <SectionBreak />
          <View style={styles.section}>
            <AppText variant="heading" style={{ marginBottom: 8 }}>
              Price details
            </AppText>
            <Row label={`${seats} ${seats === 1 ? 'traveller' : 'travellers'} × ${inr(departure.price)}`} value={inr(q.total)} />
            <Row label="GST (5%, included)" value={inr(q.gst)} />
            {q.balance > 0 && <Row label={`Due by ${dueBy}`} value={inr(q.balance)} />}
            <Divider style={{ marginVertical: 8 }} />
            <Row label="Pay now" value={inr(q.payNow)} bold />
          </View>

          <SectionBreak />
          <View style={[styles.section, { gap: 16 }]}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Icon name="alert" size={18} color={Colors.warnText} />
              <AppText variant="small" color={Colors.text} style={{ flex: 1, fontSize: 13, lineHeight: 19 }}>
                {tier.percent > 0 && tier.until ? (
                  <>
                    If you cancel by {dayMonth(tier.until)} you get{' '}
                    <AppText variant="small" color={Colors.text} style={{ fontFamily: Fonts.bold, fontSize: 13 }}>
                      {tier.percent}% back ({inr(refundNow)})
                    </AppText>
                    .{noRefundFrom(departure.start, trip.cancellation) && ` From ${noRefundFrom(departure.start, trip.cancellation)} there is no refund.`}
                  </>
                ) : (
                  'This booking is not refundable if you cancel.'
                )}{' '}
                If the organiser cancels, you get everything back.
              </AppText>
            </View>
            <Checkbox checked={agreed} onChange={setAgreed}>
              <AppText variant="small" color={Colors.text} style={{ fontSize: 13 }}>
                I agree to the{' '}
                <AppText
                  variant="small"
                  color={Colors.blue}
                  style={{ fontSize: 13, fontFamily: Fonts.semibold }}
                  onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'cancellation' } })}>
                  cancellation policy
                </AppText>{' '}
                and the{' '}
                <AppText
                  variant="small"
                  color={Colors.blue}
                  style={{ fontSize: 13, fontFamily: Fonts.semibold }}
                  onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })}>
                  booking terms
                </AppText>
                .
              </AppText>
              {showErrors && !agreed && (
                <AppText variant="small" color={Colors.danger}>
                  Please accept to continue.
                </AppText>
              )}
            </Checkbox>
          </View>
        </ScrollView>

        <View style={styles.payBar}>
          <Button
            title={`Pay ${inr(q.payNow)} securely`}
            icon="lock"
            onPress={pay}
            loading={paying}
            disabled={!holdReady}
          />
          <AppText variant="small" style={{ textAlign: 'center', marginTop: 6, fontSize: 11 }}>
            UPI · Cards · Netbanking · processed by Razorpay
          </AppText>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PayOption({
  selected,
  onPress,
  title,
  subtitle,
  amount,
}: {
  selected: boolean;
  onPress: () => void;
  title: string;
  subtitle: string;
  amount: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={styles.payOption}
      accessibilityRole="radio"
      accessibilityState={{ selected }}>
      <RadioDot selected={selected} />
      <View style={{ flex: 1 }}>
        <AppText variant="subheading">{title}</AppText>
        <AppText variant="small">{subtitle}</AppText>
      </View>
      <AppText variant="subheading" style={{ fontFamily: Fonts.bold }}>
        {inr(amount)}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  hold: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: PagePadding,
    paddingVertical: 10,
    backgroundColor: Colors.sunriseTint,
  },
  holdExpired: { backgroundColor: '#FDECEC' },
  section: { paddingHorizontal: PagePadding, paddingVertical: 16 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: 52, height: 52, borderRadius: Radius.md },
  travellersHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepButton: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  stepMinus: { borderWidth: 1, borderColor: Colors.border },
  stepPlus: { backgroundColor: Colors.blue },
  you: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  guest: { marginTop: 16 },
  savedChips: { gap: 8 },
  savedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  savedChipActive: { borderColor: Colors.blue, backgroundColor: Colors.blueTint },
  payOption: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  payBar: {
    paddingHorizontal: PagePadding,
    paddingTop: 12,
    paddingBottom: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    backgroundColor: Colors.white,
  },
});
