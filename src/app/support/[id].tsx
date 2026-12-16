import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorView, LoadingView } from '@/components/query-state';
import { messageTime, TicketStatusPill } from '@/components/support';
import { AppText, Button, ScreenHeader } from '@/components/ui';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import type { SupportThread } from '@/data/types';
import { showAlert } from '@/lib/dialog';
import { errorMessage, replyToSupportTicket } from '@/services/api';
import { supportKeys, useSupportTicket } from '@/services/queries';

export default function SupportThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ticket = useSupportTicket(id);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScreenHeader title={id} />
      {ticket.isPending ? (
        <LoadingView />
      ) : !ticket.data ? (
        <ErrorView error={ticket.error} onRetry={() => void ticket.refetch()} />
      ) : (
        <Thread ticket={ticket.data} />
      )}
    </SafeAreaView>
  );
}

function Thread({ ticket }: { ticket: SupportThread }) {
  const queryClient = useQueryClient();
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);
    try {
      const next = await replyToSupportTicket(ticket.id, reply.trim());
      queryClient.setQueryData(supportKeys.detail(ticket.id), next);
      void queryClient.invalidateQueries({ queryKey: supportKeys.all, exact: true });
      setReply('');
    } catch (e) {
      showAlert("Couldn't send your message", errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.body}>
        <AppText variant="title" style={{ fontSize: 20 }}>
          {ticket.subject}
        </AppText>
        <View style={{ flexDirection: 'row', marginTop: 8, marginBottom: 18 }}>
          <TicketStatusPill status={ticket.status} />
        </View>
        {ticket.messages.map((m) => (
          <View key={m.id} style={[styles.bubble, m.fromStaff ? styles.staff : styles.mine]}>
            <AppText variant="body" style={{ lineHeight: 21 }}>
              {m.body}
            </AppText>
            <AppText variant="small" style={{ marginTop: 4 }}>
              {m.fromStaff ? 'Compass team' : 'You'} · {messageTime(m.at)}
            </AppText>
          </View>
        ))}
        {ticket.status === 'open' && (
          <AppText variant="small" style={{ textAlign: 'center', marginTop: 8 }}>
            The Compass team usually replies within a working day.
          </AppText>
        )}
      </ScrollView>
      <View style={styles.composer}>
        <TextInput
          value={reply}
          onChangeText={setReply}
          placeholder={ticket.status === 'closed' ? 'Write to open this again…' : 'Write a reply…'}
          placeholderTextColor={Colors.textMuted}
          multiline
          maxLength={2000}
          style={styles.input}
          accessibilityLabel="Reply"
        />
        <Button title="Send" size="sm" onPress={send} loading={sending} disabled={reply.trim().length === 0} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  body: { paddingHorizontal: PagePadding, paddingTop: 8, paddingBottom: 24, gap: 10 },
  bubble: { maxWidth: '86%', borderRadius: Radius.lg, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { alignSelf: 'flex-end', backgroundColor: Colors.blueTint },
  staff: { alignSelf: 'flex-start', backgroundColor: Colors.mist },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: PagePadding,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 40,
    borderRadius: Radius.lg,
    backgroundColor: Colors.mist,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.text,
  },
});
