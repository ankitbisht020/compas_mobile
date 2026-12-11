import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GenderPicker } from '@/components/gender-picker';
import { AppText, Button, Field, ScreenHeader } from '@/components/ui';
import { Colors, PagePadding } from '@/constants/theme';
import type { Gender } from '@/data/types';
import { confirmAction, showAlert } from '@/lib/dialog';
import { ageFromDob, dobToIso } from '@/lib/format';
import { formatDobInput } from '@/lib/profile';
import { addTraveller, errorMessage, removeTraveller, updateTraveller } from '@/services/api';
import { useApp } from '@/store/app-store';

/** Add a saved traveller, or edit / remove one (`id` param). */
export default function SavedTravellerScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { travellers, refreshMe } = useApp();
  const existing = travellers.find((t) => t.id === id);
  const [name, setName] = useState(existing?.name ?? '');
  const [gender, setGender] = useState<Gender | null>(existing?.gender ?? null);
  const [dob, setDob] = useState(() => {
    if (!existing) return '';
    const [y, m, d] = existing.dob.split('-');
    return `${d}/${m}/${y}`;
  });
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null);

  const age = dobToIso(dob) ? ageFromDob(dob) : null;
  const errors = {
    name: name.trim().length < 2 ? 'Enter their full name as on their ID.' : undefined,
    gender: gender ? undefined : 'Choose one.',
    dob: age === null || age < 0 ? 'Use DD/MM/YYYY.' : age < 5 || age > 90 ? 'Travellers must be 5 to 90 years old.' : undefined,
    phone: phone.length !== 10 ? 'Enter a 10-digit number.' : undefined,
  };
  const err = (key: keyof typeof errors) => (showErrors ? errors[key] : undefined);

  const save = async () => {
    if (Object.values(errors).some(Boolean)) {
      setShowErrors(true);
      return;
    }
    setBusy('save');
    try {
      const input = { name: name.trim(), gender: gender!, dob: dobToIso(dob)!, phone };
      await (existing ? updateTraveller(existing.id, input) : addTraveller(input));
      await refreshMe();
      router.back();
    } catch (e) {
      showAlert("Couldn't save this traveller", errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const remove = () =>
    existing &&
    confirmAction({
      title: `Remove ${existing.name}?`,
      message: 'Bookings you already made for them are not affected.',
      confirmText: 'Remove',
      destructive: true,
      onConfirm: async () => {
        setBusy('remove');
        try {
          await removeTraveller(existing.id);
          await refreshMe();
          router.back();
        } catch (e) {
          showAlert("Couldn't remove this traveller", errorMessage(e));
        } finally {
          setBusy(null);
        }
      },
    });

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScreenHeader title={existing ? 'Edit traveller' : 'Add a traveller'} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Field
            label="Full name as on ID"
            placeholder="e.g. Riya Sharma"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            error={err('name')}
          />
          <View style={{ gap: 8 }}>
            <AppText variant="label">Gender</AppText>
            <GenderPicker value={gender} onChange={setGender} />
            {err('gender') && (
              <AppText variant="small" color={Colors.danger}>
                {err('gender')}
              </AppText>
            )}
          </View>
          <Field
            label="Date of birth"
            placeholder="DD/MM/YYYY"
            value={dob}
            onChangeText={(v) => setDob(formatDobInput(v))}
            keyboardType="number-pad"
            error={err('dob')}
          />
          <Field
            label="Mobile number"
            placeholder="+91"
            value={phone ? `+91 ${phone}` : ''}
            onChangeText={(v) => setPhone(v.replace(/^\+91\s?/, '').replace(/\D/g, '').slice(0, 10))}
            keyboardType="phone-pad"
            error={err('phone')}
          />
          {existing && (
            <Button title="Remove traveller" variant="danger" onPress={remove} loading={busy === 'remove'} />
          )}
        </ScrollView>
        <View style={styles.bar}>
          <Button title={existing ? 'Save changes' : 'Save traveller'} onPress={save} loading={busy === 'save'} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  content: { paddingHorizontal: PagePadding, paddingTop: 8, paddingBottom: 24, gap: 16 },
  bar: { paddingHorizontal: PagePadding, paddingVertical: 12, borderTopWidth: 1, borderTopColor: Colors.divider },
});
