import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { AppText, BackButton, Button } from '@/components/ui';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import type { AuthParams } from '@/lib/auth-flow';
import { formatPhone } from '@/lib/format';
import { errorMessage, requestOtp } from '@/services/api';

export default function LoginScreen() {
  const params = useLocalSearchParams<AuthParams>();
  const [digits, setDigits] = useState('');
  const [focused, setFocused] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = digits.length === 10;

  const submit = async () => {
    setError(null);
    setLoading(true);
    try {
      const sent = await requestOtp(digits);
      router.push({ pathname: '/otp', params: { ...params, phone: digits, devCode: sent.devCode } });
    } catch (e) {
      setError(errorMessage(e, 'Could not send the code. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.topBar}>
          <BackButton />
          <Logo size={24} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <AppText variant="display">Log in or sign up</AppText>
          <AppText variant="bodySecondary" style={styles.sub}>
            Enter your mobile number. We&apos;ll send you a 6-digit code by SMS.
          </AppText>

          <AppText variant="label" style={styles.label}>
            Mobile number
          </AppText>
          <View style={[styles.phoneBox, focused && styles.phoneBoxFocused, error && styles.phoneBoxError]}>
            <AppText variant="subheading" style={styles.cc}>
              +91
            </AppText>
            <TextInput
              autoFocus
              value={formatPhone(digits)}
              onChangeText={(t) => setDigits(t.replace(/\D/g, '').slice(0, 10))}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onSubmitEditing={() => valid && submit()}
              placeholder="98765 43210"
              placeholderTextColor={Colors.textMuted}
              keyboardType="number-pad"
              textContentType="telephoneNumber"
              autoComplete="tel"
              maxLength={11}
              style={styles.phoneInput}
              accessibilityLabel="Mobile number"
            />
          </View>
          {error && (
            <AppText variant="small" color={Colors.danger} style={{ marginTop: 8 }}>
              {error}
            </AppText>
          )}

          <Button title="Get OTP" onPress={submit} disabled={!valid} loading={loading} style={styles.cta} />

          {/* Google sign-in is hidden until it's built.
          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <AppText variant="small" color={Colors.textMuted}>
              or
            </AppText>
            <View style={styles.orLine} />
          </View>

          <Button title="Continue with Google" icon="mail" variant="outline" onPress={() => comingSoon('Google sign-in')} />
          */}
          <AppText variant="bodySecondary" style={styles.note}>
            New to Compass? We&apos;ll create your account after you verify the code. It takes under a minute.
          </AppText>
        </ScrollView>

        <AppText variant="small" style={styles.legal}>
          By continuing you agree to our{' '}
          <AppText variant="small" color={Colors.blue} style={styles.legalLink} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })}>
              Terms
          </AppText>{' '}
          and{' '}
          <AppText variant="small" color={Colors.blue} style={styles.legalLink} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })}>
              Privacy Policy
          </AppText>
          .
        </AppText>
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
    height: 50,
  },
  content: { paddingHorizontal: PagePadding + 2, paddingTop: 20, paddingBottom: 24 },
  sub: { marginTop: 6, fontSize: 15, lineHeight: 22 },
  label: { marginTop: 24, marginBottom: 6 },
  phoneBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  phoneBoxFocused: { borderColor: Colors.blue, borderWidth: 1.5 },
  phoneBoxError: { borderColor: Colors.danger },
  cc: { paddingHorizontal: 16, height: '100%', textAlignVertical: 'center', lineHeight: 46, borderRightWidth: 1, borderRightColor: Colors.divider },
  phoneInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 14,
    fontFamily: Fonts.semibold,
    fontSize: 16,
    color: Colors.text,
    letterSpacing: 0.3,
  },
  cta: { marginTop: 20 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 20 },
  orLine: { flex: 1, height: 1, backgroundColor: Colors.divider },
  note: { marginTop: 24 },
  legal: { textAlign: 'center', paddingHorizontal: PagePadding, paddingVertical: 12 },
  legalLink: { textDecorationLine: 'underline', fontFamily: Fonts.semibold },
});
