import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, Field, ScreenHeader } from '@/components/ui';
import { Colors, PagePadding } from '@/constants/theme';
import { showAlert } from '@/lib/dialog';
import { createRequest, errorMessage } from '@/services/api';
import { useOrganiser } from '@/services/queries';
import { useApp } from '@/store/app-store';

/** Ask an organiser for a trip just for your group; they reply with a quote in My trips. */
export default function PrivateRequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const organiser = useOrganiser(id).data;
  const { refreshMe } = useApp();
  const [title, setTitle] = useState('');
  const [dates, setDates] = useState('');
  const [size, setSize] = useState('');
  const [notes, setNotes] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [sending, setSending] = useState(false);

  const groupSize = Number(size);
  const errors = {
    title: title.trim().length < 3 ? 'Say where you want to go, e.g. "Spiti for 6 friends".' : undefined,
    dates: dates.trim().length < 2 ? 'Add the dates you have in mind.' : undefined,
    size: !Number.isInteger(groupSize) || groupSize < 2 || groupSize > 60 ? 'Groups of 2 to 60 people.' : undefined,
  };
  const valid = Object.values(errors).every((e) => !e);

  const send = async () => {
    if (!valid) {
      setShowErrors(true);
      return;
    }
    setSending(true);
    try {
      await createRequest({
        organiserId: id,
        title: title.trim(),
        dates: dates.trim(),
        groupSize,
        notes: notes.trim() || undefined,
      });
      await refreshMe().catch(() => {});
      showAlert('Request sent', `${organiser?.name ?? 'The organiser'} will reply with a price. You can follow it in My trips.`);
      router.back();
    } catch (e) {
      showAlert("Couldn't send your request", errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScreenHeader title="Plan a private trip" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <AppText variant="bodySecondary">
            {organiser ? `${organiser.name} plans the trip just for your group and replies with a price per person.` : ' '}
          </AppText>
          <Field
            label="Where to"
            placeholder="e.g. Spiti Valley for 6 friends"
            value={title}
            onChangeText={setTitle}
            maxLength={100}
            error={showErrors ? errors.title : undefined}
          />
          <Field
            label="Dates"
            placeholder="e.g. 14–20 Feb"
            value={dates}
            onChangeText={setDates}
            maxLength={40}
            error={showErrors ? errors.dates : undefined}
          />
          <Field
            label="How many people"
            placeholder="e.g. 6"
            value={size}
            onChangeText={(v) => setSize(v.replace(/\D/g, '').slice(0, 2))}
            keyboardType="number-pad"
            containerStyle={{ width: 160 }}
            error={showErrors ? errors.size : undefined}
          />
          <Field
            label="Anything else (optional)"
            placeholder="Budget, stays you'd like, pickup city…"
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={1000}
            style={{ minHeight: 96, textAlignVertical: 'top', paddingTop: 12 }}
          />
        </ScrollView>
        <View style={styles.bar}>
          <Button title="Send request" onPress={send} loading={sending} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  content: { paddingHorizontal: PagePadding, paddingTop: 4, paddingBottom: 24, gap: 16 },
  bar: { paddingHorizontal: PagePadding, paddingVertical: 12, borderTopWidth: 1, borderTopColor: Colors.divider },
});
