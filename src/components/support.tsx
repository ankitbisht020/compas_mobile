import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { AppText, Pill } from '@/components/ui';
import { Colors, Fonts } from '@/constants/theme';
import type { SupportTicket } from '@/data/types';

/** "12 Dec, 4:30 pm" */
export function messageTime(iso: string) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

export function TicketStatusPill({ status }: { status: SupportTicket['status'] }) {
  if (status === 'answered') return <Pill label="Compass replied" tone="success" />;
  if (status === 'closed') return <Pill label="Closed" tone="neutral" />;
  return <Pill label="Waiting for Compass" tone="info" />;
}

/** One help request in a list; opens its conversation. */
export function TicketRow({ ticket }: { ticket: SupportTicket }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/support/[id]', params: { id: ticket.id } })}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
      accessibilityRole="button">
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="body" style={{ fontFamily: Fonts.semibold }} numberOfLines={1}>
          {ticket.subject}
        </AppText>
        {ticket.lastMessage && (
          <AppText variant="small" numberOfLines={1}>
            {ticket.lastMessage.fromStaff ? 'Compass: ' : 'You: '}
            {ticket.lastMessage.body}
          </AppText>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TicketStatusPill status={ticket.status} />
          <AppText variant="small">{messageTime(ticket.updatedAt)}</AppText>
        </View>
      </View>
      <Icon name="chevron-right" size={18} color={Colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.divider },
});
