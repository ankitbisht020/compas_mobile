import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GenderPicker } from '@/components/gender-picker';
import { AppText, BackButton, Button, Checkbox, Divider, Field } from '@/components/ui';
import { Colors, PagePadding } from '@/constants/theme';
import { finishAuth, type AuthParams } from '@/lib/auth-flow';
import { showAlert } from '@/lib/dialog';
import { EMPTY_PROFILE, formatDobInput, profileUpdateFrom, validateProfile, type ProfileForm } from '@/lib/profile';
import { errorMessage, updateProfile } from '@/services/api';
import { useApp } from '@/store/app-store';

type Form = ProfileForm & { agreed: boolean; whatsapp: boolean };

function validate(f: Form, ownPhone?: string) {
  const errors: Partial<Record<keyof Form, string>> = validateProfile(f, ownPhone);
  if (!f.agreed) errors.agreed = 'Please accept the terms to continue.';
  return errors;
}

const openPolicy = (doc: 'terms' | 'privacy') => router.push({ pathname: '/legal/[doc]', params: { doc } });

export default function DetailsScreen() {
  const params = useLocalSearchParams<AuthParams>();
  const { refreshMe, user } = useApp();
  const [form, setForm] = useState<Form>({ ...EMPTY_PROFILE, agreed: false, whatsapp: false });
  const [showErrors, setShowErrors] = useState(false);
  const [loading, setLoading] = useState(false);

  const errors = validate(form, user?.phone);
  const err = (key: keyof Form) => (showErrors ? errors[key] : undefined);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setLoading(true);
    try {
      await updateProfile({ ...profileUpdateFrom(form), whatsappOptIn: form.whatsapp });
      await refreshMe();
      finishAuth(params, 3);
    } catch (e) {
      showAlert("Couldn't create your account", errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <BackButton />
        <AppText variant="label">Last step</AppText>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <AppText variant="display">
            Tell us about you
          </AppText>
          <AppText variant="bodySecondary" style={styles.sub}>
            Organisers need these to confirm your seat. Only your trip leader sees your phone and emergency contact.
          </AppText>

          <View style={styles.form}>
            <Field
              label="Full name as on your ID"
              placeholder="Aarav Mehta"
              value={form.name}
              onChangeText={(v) => set('name', v)}
              autoCapitalize="words"
              autoComplete="name"
              error={err('name')}
            />
            <Field
              label="Email for tickets and receipts"
              placeholder="you@example.com"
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
                placeholder="Gurugram"
                value={form.city}
                onChangeText={(v) => set('city', v)}
                autoCapitalize="words"
                containerStyle={{ flex: 1 }}
                error={err('city')}
              />
            </View>

            <Divider style={{ marginVertical: 4 }} />
            <AppText variant="subheading">Emergency contact</AppText>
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

            <Checkbox checked={form.agreed} onChange={(v) => set('agreed', v)}>
              <AppText variant="bodySecondary">
                I agree to the{' '}
                <AppText variant="link" style={styles.underline} onPress={() => openPolicy('terms')}>
                  Terms of use
                </AppText>{' '}
                and{' '}
                <AppText variant="link" style={styles.underline} onPress={() => openPolicy('privacy')}>
                  Privacy Policy
                </AppText>
                .
              </AppText>
              {err('agreed') && (
                <AppText variant="small" color={Colors.danger}>
                  {err('agreed')}
                </AppText>
              )}
            </Checkbox>
            <Checkbox checked={form.whatsapp} onChange={(v) => set('whatsapp', v)}>
              <AppText variant="bodySecondary">Send me trip updates and offers on WhatsApp (optional)</AppText>
            </Checkbox>
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Button title="Create account" onPress={submit} loading={loading} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PagePadding,
    height: 48,
  },
  content: { paddingHorizontal: PagePadding, paddingTop: 8, paddingBottom: 24 },
  sub: { marginTop: 8 },
  form: { gap: 14, marginTop: 20 },
  twoCol: { flexDirection: 'row', gap: 12 },
  underline: { textDecorationLine: 'underline' },
  footer: {
    paddingHorizontal: PagePadding,
    paddingTop: 12,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    backgroundColor: Colors.white,
  },
});
