import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SignInPrompt } from '@/components/sign-in-prompt';
import { Icon } from '@/components/icon';
import { AppText, Button, Field, ScreenHeader } from '@/components/ui';
import { Colors, PagePadding, Radius } from '@/constants/theme';
import { showAlert } from '@/lib/dialog';
import { validateEmergency } from '@/lib/profile';
import { errorMessage } from '@/services/api';
import { useApp, type Profile } from '@/store/app-store';

export default function EmergencyContactScreen() {
  const { user } = useApp();
  if (!user) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <ScreenHeader title="Emergency contact" />
        <SignInPrompt icon="phone" title="Emergency contact" body="Log in to see and edit your emergency contact." />
      </SafeAreaView>
    );
  }
  return <EmergencyContact user={user} />;
}

function EmergencyContact({ user }: { user: Profile }) {
  const { updateProfile } = useApp();
  const [initial] = useState(() => ({ emergencyName: user.emergencyName ?? '', emergencyPhone: user.emergencyPhone ?? '' }));
  const [form, setForm] = useState(initial);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const errors = validateEmergency(form, user.phone);
  const err = (key: keyof typeof form) => (showErrors ? errors[key] : undefined);
  const changed = form.emergencyName !== initial.emergencyName || form.emergencyPhone !== initial.emergencyPhone;

  const save = async () => {
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ emergencyName: form.emergencyName.trim(), emergencyPhone: form.emergencyPhone });
      router.back();
    } catch (e) {
      showAlert("Couldn't save your emergency contact", errorMessage(e));
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScreenHeader title="Emergency contact" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.note}>
            <Icon name="shield" size={18} color={Colors.green} />
            <AppText variant="small" color={Colors.text} style={{ flex: 1, fontSize: 13, lineHeight: 19 }}>
              Who we and your trip leader call if something happens to you on a trip. Only the organiser and leader of trips
              you book can see it.
            </AppText>
          </View>

          <View style={styles.form}>
            <Field
              label="Name and relation"
              placeholder="e.g. Neha Mehta, sister"
              value={form.emergencyName}
              onChangeText={(v) => setForm((f) => ({ ...f, emergencyName: v }))}
              autoCapitalize="words"
              error={err('emergencyName')}
            />
            <Field
              label="Their mobile number"
              placeholder="+91"
              value={form.emergencyPhone ? `+91 ${form.emergencyPhone}` : ''}
              onChangeText={(v) =>
                setForm((f) => ({ ...f, emergencyPhone: v.replace(/^\+91\s?/, '').replace(/\D/g, '').slice(0, 10) }))
              }
              keyboardType="phone-pad"
              autoComplete="tel"
              error={err('emergencyPhone')}
            />
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Button title="Save contact" onPress={save} loading={saving} disabled={!changed} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  content: { paddingHorizontal: PagePadding, paddingTop: 8, paddingBottom: 24 },
  note: { flexDirection: 'row', gap: 10, backgroundColor: Colors.mist, borderRadius: Radius.lg, padding: 14 },
  form: { gap: 14, marginTop: 20 },
  footer: {
    paddingHorizontal: PagePadding,
    paddingTop: 12,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    backgroundColor: Colors.white,
  },
});
