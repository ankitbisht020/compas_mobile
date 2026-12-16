import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SignInPrompt } from '@/components/sign-in-prompt';
import { AppText, Button, Field, ScreenHeader } from '@/components/ui';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import { SUPPORT_TOPICS, type SupportTopic } from '@/data/types';
import { showAlert } from '@/lib/dialog';
import { formatIsoDay } from '@/lib/format';
import { createSupportTicket, errorMessage } from '@/services/api';
import { supportKeys } from '@/services/queries';
import { useApp } from '@/store/app-store';

/** Write to the Compass team from the app; replies show up under Help. */
export default function NewSupportRequestScreen() {
  const params = useLocalSearchParams<{ bookingId?: string }>();
  const { user, bookings } = useApp();
  const queryClient = useQueryClient();
  const [topic, setTopic] = useState<SupportTopic | null>(params.bookingId ? 'booking' : null);
  const [bookingId, setBookingId] = useState<string | undefined>(params.bookingId);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  if (!user) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <ScreenHeader title="Contact Compass" />
        <SignInPrompt icon="message" title="Log in to message us" body="So we can see your bookings and reply to you here." />
      </SafeAreaView>
    );
  }

  const valid = topic && subject.trim().length >= 3 && message.trim().length >= 5;

  const send = async () => {
    if (!topic) return;
    setSending(true);
    try {
      const ticket = await createSupportTicket({ topic, subject: subject.trim(), message: message.trim(), bookingId });
      queryClient.setQueryData(supportKeys.detail(ticket.id), ticket);
      void queryClient.invalidateQueries({ queryKey: supportKeys.all, exact: true });
      router.replace({ pathname: '/support/[id]', params: { id: ticket.id } });
    } catch (e) {
      showAlert("Couldn't send your message", errorMessage(e));
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScreenHeader title="Contact Compass" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <AppText variant="bodySecondary">The Compass team replies here, usually within a working day.</AppText>

          <AppText variant="label" style={styles.label}>
            What is it about?
          </AppText>
          <View style={styles.chips}>
            {SUPPORT_TOPICS.map((t) => (
              <Chip key={t.id} label={t.label} selected={topic === t.id} onPress={() => setTopic(t.id)} />
            ))}
          </View>

          {bookings.length > 0 && (
            <>
              <AppText variant="label" style={styles.label}>
                Which booking? (optional)
              </AppText>
              <View style={styles.chips}>
                <Chip label="None" selected={!bookingId} onPress={() => setBookingId(undefined)} />
                {bookings.slice(0, 6).map((b) => (
                  <Chip
                    key={b.id}
                    label={`${b.trip.destination} · ${formatIsoDay(b.departure.start)}`}
                    selected={bookingId === b.id}
                    onPress={() => setBookingId(b.id)}
                  />
                ))}
              </View>
            </>
          )}

          <Field
            label="Subject"
            placeholder="e.g. Refund not received yet"
            value={subject}
            onChangeText={setSubject}
            maxLength={100}
            containerStyle={{ marginTop: 20 }}
          />
          <Field
            label="Your message"
            placeholder="Tell us what happened and how we can help."
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={2000}
            containerStyle={{ marginTop: 14 }}
            style={{ minHeight: 120, textAlignVertical: 'top', paddingTop: 12 }}
          />
          <Button title="Send" onPress={send} loading={sending} disabled={!valid} style={{ marginTop: 20 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.chipOn]}>
      <AppText variant="small" style={{ fontFamily: Fonts.semibold }} color={selected ? Colors.white : Colors.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  body: { paddingHorizontal: PagePadding, paddingTop: 8, paddingBottom: 40 },
  label: { marginTop: 20, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.border },
  chipOn: { backgroundColor: Colors.blue, borderColor: Colors.blue },
});
