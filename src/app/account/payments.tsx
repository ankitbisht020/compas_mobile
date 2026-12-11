import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { SignInPrompt } from '@/components/sign-in-prompt';
import { AppText, ScreenHeader, SectionBreak } from '@/components/ui';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import type { Booking, Payment } from '@/data/types';
import { formatIsoDay, inr, parseDate } from '@/lib/format';
import { useApp } from '@/store/app-store';

const KIND_LABEL: Record<Payment['kind'], string> = { deposit: 'Deposit', full: 'Full payment', balance: 'Balance' };

type Line = { key: string; booking: Booking; amount: number; title: string; detail: string; date: string };

export default function PaymentsScreen() {
  const { user, bookings, refreshMe } = useApp();
  const [refreshing, setRefreshing] = useState(false);

  if (!user) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <ScreenHeader title="Payments and refunds" />
        <SignInPrompt icon="card" title="Your payments" body="Log in to see your payments and refunds." />
      </SafeAreaView>
    );
  }

  const payments: Line[] = bookings
    .flatMap((b) =>
      b.payments.map((p) => ({
        key: p.id,
        booking: b,
        amount: p.amount,
        title: `${KIND_LABEL[p.kind]} · ${b.trip.title}`,
        detail: `${formatIsoDay(p.date)} ${parseDate(p.date).getFullYear()}${p.method ? ` · ${p.method}` : ''} · ${b.id}`,
        date: p.date,
      })),
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const refunds = bookings.filter((b) => b.status === 'cancelled' && (b.refund ?? 0) > 0);
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalRefunded = refunds.reduce((sum, b) => sum + (b.refund ?? 0), 0);

  const refresh = async () => {
    setRefreshing(true);
    await refreshMe().catch(() => {});
    setRefreshing(false);
  };
  const open = (booking: Booking) => router.push({ pathname: '/booking/[id]', params: { id: booking.id } });

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title="Payments and refunds" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={Colors.blue} />}>
        <View style={styles.totals}>
          <Total label="Paid" amount={totalPaid} />
          <View style={styles.totalDivider} />
          <Total label="Refunded" amount={totalRefunded} color={Colors.green} />
        </View>

        {refunds.length > 0 && (
          <>
            <AppText variant="caption" style={styles.heading}>
              REFUNDS
            </AppText>
            {refunds.map((b) => (
              <LineRow
                key={b.id}
                title={b.trip.title}
                detail={`${b.id} · cancelled · reaches you in 5–7 working days`}
                amount={`+${inr(b.refund ?? 0)}`}
                color={Colors.green}
                onPress={() => open(b)}
              />
            ))}
            <SectionBreak />
          </>
        )}

        <AppText variant="caption" style={styles.heading}>
          PAYMENTS
        </AppText>
        {payments.length === 0 ? (
          <AppText variant="bodySecondary" style={styles.empty}>
            Payments for your bookings will appear here.
          </AppText>
        ) : (
          payments.map((p) => (
            <LineRow key={p.key} title={p.title} detail={p.detail} amount={inr(p.amount)} onPress={() => open(p.booking)} />
          ))
        )}

        <View style={styles.links}>
          <AppText variant="link" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'payments' } })}>
            Payment policy
          </AppText>
          <AppText variant="link" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'cancellation' } })}>
            Cancellation and refund policy
          </AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Total({ label, amount, color }: { label: string; amount: number; color?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <AppText variant="small">{label}</AppText>
      <AppText variant="title" color={color} style={{ fontSize: 20 }}>
        {inr(amount)}
      </AppText>
    </View>
  );
}

function LineRow({
  title,
  detail,
  amount,
  color,
  onPress,
}: {
  title: string;
  detail: string;
  amount: string;
  color?: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.line, pressed && { backgroundColor: Colors.mist }]}>
      <View style={{ flex: 1 }}>
        <AppText variant="body" numberOfLines={1} style={{ fontFamily: Fonts.semibold }}>
          {title}
        </AppText>
        <AppText variant="small" numberOfLines={1}>
          {detail}
        </AppText>
      </View>
      <AppText variant="subheading" color={color}>
        {amount}
      </AppText>
      <Icon name="chevron-right" size={16} color={Colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  totals: {
    flexDirection: 'row',
    marginHorizontal: PagePadding,
    marginTop: 8,
    padding: 16,
    borderRadius: Radius.xl,
    backgroundColor: Colors.mist,
  },
  totalDivider: { width: 1, backgroundColor: Colors.border, marginHorizontal: 16 },
  heading: { paddingHorizontal: PagePadding, paddingTop: 20, paddingBottom: 4 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: PagePadding,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  empty: { paddingHorizontal: PagePadding, paddingVertical: 12 },
  links: { paddingHorizontal: PagePadding, paddingTop: 24, gap: 12 },
});
