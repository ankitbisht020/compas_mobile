import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GenderPicker } from '@/components/gender-picker';
import { SignInPrompt } from '@/components/sign-in-prompt';
import { AppText, Button, Divider, Field, ScreenHeader } from '@/components/ui';
import { Colors, PagePadding, Radius } from '@/constants/theme';
import { showAlert } from '@/lib/dialog';
import { formatPhone } from '@/lib/format';
import { formatDobInput, profileFormFrom, profileUpdateFrom, validateProfile, type ProfileForm } from '@/lib/profile';
import { errorMessage } from '@/services/api';
import { useApp, type Profile } from '@/store/app-store';

export default function EditDetailsScreen() {
  const { user } = useApp();
  if (!user) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <ScreenHeader title="Personal details" />
        <SignInPrompt icon="user" title="Your details" body="Log in to see and edit your details." />
      </SafeAreaView>
    );
  }
  return <EditDetails user={user} />;
}

function EditDetails({ user }: { user: Profile }) {
  const { updateProfile } = useApp();
  const [initial] = useState(() => profileFormFrom(user));
  const [form, setForm] = useState<ProfileForm>(initial);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const errors = validateProfile(form, user.phone);
  const err = (key: keyof ProfileForm) => (showErrors ? errors[key] : undefined);
  const set = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const changed = (Object.keys(form) as (keyof ProfileForm)[]).some((k) => form[k] !== initial[k]);

  const save = async () => {
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    try {
      await updateProfile(profileUpdateFrom(form));
      router.back();
    } catch (e) {
      showAlert("Couldn't save your details", errorMessage(e));
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScreenHeader title="Personal details" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.phone}>
            <AppText variant="label">Mobile number</AppText>
            <AppText variant="subheading" style={{ marginTop: 2 }}>
              +91 {formatPhone(user.phone)}
            </AppText>
            <AppText variant="small">You sign in with this number, so it can&apos;t be changed.</AppText>
          </View>

          <View style={styles.form}>
            <Field
              label="Full name as on your ID"
              value={form.name}
              onChangeText={(v) => set('name', v)}
              autoCapitalize="words"
              autoComplete="name"
              error={err('name')}
            />
            <Field
              label="Email for tickets and receipts"
              value={form.email}
              onChangeText={(v) => set('email', v)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={err('email')}
            />
            <View style={{ gap: 8 }}>
              <AppText variant="label">Gender</AppText>
              <GenderPicker value={form.gender} onChange={(g) => set('gender', g)} />
              {err('gender') && (
                <AppText variant="small" color={Colors.danger}>
                  {err('gender')}
                </AppText>
              )}
            </View>
            <View style={styles.twoCol}>
              <Field
                label="Date of birth"
                placeholder="DD / MM / YYYY"
                value={form.dob}
                onChangeText={(v) => set('dob', formatDobInput(v))}
                keyboardType="number-pad"
                maxLength={10}
                containerStyle={{ flex: 1 }}
                error={err('dob')}
              />
              <Field
                label="Home city"
                value={form.city}
                onChangeText={(v) => set('city', v)}
                autoCapitalize="words"
                containerStyle={{ flex: 1 }}
                error={err('city')}
              />
            </View>

            <Divider style={{ marginVertical: 4 }} />
            <AppText variant="subheading">Emergency contact</AppText>
            <AppText variant="small" style={{ marginTop: -8 }}>
              Shared only with the trip leader of trips you book.
            </AppText>
            <Field
              label="Name and relation"
              placeholder="e.g. Neha Mehta, sister"
              value={form.emergencyName}
              onChangeText={(v) => set('emergencyName', v)}
              error={err('emergencyName')}
            />
            <Field
              label="Their mobile number"
              placeholder="+91"
              value={form.emergencyPhone ? `+91 ${form.emergencyPhone}` : ''}
              onChangeText={(v) => set('emergencyPhone', v.replace(/^\+91\s?/, '').replace(/\D/g, '').slice(0, 10))}
              keyboardType="phone-pad"
              error={err('emergencyPhone')}
            />
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Button title="Save changes" onPress={save} loading={saving} disabled={!changed} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  content: { paddingHorizontal: PagePadding, paddingTop: 8, paddingBottom: 24 },
  phone: { backgroundColor: Colors.mist, borderRadius: Radius.lg, padding: 14 },
  form: { gap: 14, marginTop: 20 },
  twoCol: { flexDirection: 'row', gap: 12 },
  footer: {
    paddingHorizontal: PagePadding,
    paddingTop: 12,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    backgroundColor: Colors.white,
  },
});
