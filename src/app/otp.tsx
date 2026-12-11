import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { AppText, BackButton, Button } from '@/components/ui';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import { finishAuth, type AuthParams } from '@/lib/auth-flow';
import { formatPhone } from '@/lib/format';
import { errorMessage, requestOtp, verifyOtp } from '@/services/api';
import { useApp } from '@/store/app-store';

const CODE_LENGTH = 6;
const RESEND_SECONDS = 30;

export default function OtpScreen() {
  const params = useLocalSearchParams<AuthParams & { phone: string; devCode?: string }>();
  const phone = params.phone ?? '';
  // Development only: the API returns the code so testing doesn't need a real SMS.
  const [devCode, setDevCode] = useState(params.devCode);
  const { signIn } = useApp();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const verify = async (value = code) => {
    if (value.length !== CODE_LENGTH || loading) return;
    setError(null);
    setLoading(true);
    try {
      const result = await verifyOtp(phone, value);
      await signIn(result);
      if (result.isNew) {
        router.push({ pathname: '/details', params: { origin: params.origin, returnTo: params.returnTo } });
      } else {
        finishAuth(params, 2);
      }
    } catch (e) {
      setCode('');
      setError(errorMessage(e, 'That code did not work. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  const resend = async (channel: 'sms' | 'whatsapp') => {
    setError(null);
    try {
      const sent = await requestOtp(phone, channel);
      setDevCode(sent.devCode);
      setCode('');
      setSecondsLeft(sent.resendAfterSeconds);
      setNotice(channel === 'whatsapp' ? 'Code sent on WhatsApp.' : 'New code sent by SMS.');
    } catch (e) {
      setError(errorMessage(e, 'Could not send a new code. Try again.'));
    }
  };

  const onChange = (text: string) => {
    const next = text.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(next);
    if (next.length === CODE_LENGTH) void verify(next);
  };

  const mmss = `0:${String(secondsLeft).padStart(2, '0')}`;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <BackButton />
      </View>
      <View style={styles.content}>
        <AppText variant="display">Enter the code</AppText>
        <AppText variant="bodySecondary" style={styles.sub}>
          We sent a 6-digit code to +91 {formatPhone(phone)}.{' '}
        </AppText>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <AppText variant="link">Change</AppText>
        </Pressable>

        <Pressable style={styles.boxes} onPress={() => inputRef.current?.focus()} accessibilityLabel="One-time code">
          {Array.from({ length: CODE_LENGTH }, (_, i) => {
            const active = focused && (i === code.length || (i === CODE_LENGTH - 1 && code.length === CODE_LENGTH));
            return (
              <View key={i} style={[styles.box, active && styles.boxActive, error && styles.boxError]}>
                <AppText variant="heading" style={styles.digit}>
                  {code[i] ?? ''}
                </AppText>
              </View>
            );
          })}
          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={onChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoFocus
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            maxLength={CODE_LENGTH}
            caretHidden
            style={styles.hiddenInput}
          />
        </Pressable>

        {__DEV__ && devCode ? (
          <AppText variant="small" color={Colors.textMuted} style={{ marginTop: 10 }}>
            Development code: {devCode}
          </AppText>
        ) : null}

        {error ? (
          <AppText variant="small" color={Colors.danger} style={styles.resend}>
            {error}
          </AppText>
        ) : notice && secondsLeft > 0 ? (
          <AppText variant="small" color={Colors.green} style={styles.resend}>
            {notice}
          </AppText>
        ) : null}

        {secondsLeft > 0 ? (
          <AppText variant="bodySecondary" style={styles.resend}>
            Didn&apos;t get it? Resend in{' '}
            <AppText variant="body" style={{ fontFamily: Fonts.bold }}>
              {mmss}
            </AppText>
          </AppText>
        ) : (
          <Pressable onPress={() => resend('sms')} style={styles.resend} hitSlop={8}>
            <AppText variant="link">Resend code</AppText>
          </Pressable>
        )}

        <Button
          title="Verify and continue"
          onPress={() => verify()}
          disabled={code.length !== CODE_LENGTH}
          loading={loading}
          style={{ marginTop: 24 }}
        />
        <Pressable style={styles.whatsapp} onPress={() => resend('whatsapp')} disabled={secondsLeft > 0} hitSlop={8}>
          <Icon name="message" size={17} color={secondsLeft > 0 ? Colors.textMuted : Colors.blue} />
          <AppText variant="link" color={secondsLeft > 0 ? Colors.textMuted : Colors.blue}>
            Get the code on WhatsApp instead
          </AppText>
        </Pressable>
      </View>

      <AppText variant="small" style={styles.footnote}>
        Existing users go straight to Home. New users add a few details next.
      </AppText>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  topBar: { paddingHorizontal: PagePadding, height: 50, justifyContent: 'center' },
  content: { flex: 1, paddingHorizontal: PagePadding + 2, paddingTop: 20 },
  sub: { marginTop: 6, fontSize: 15, lineHeight: 22 },
  boxes: { flexDirection: 'row', gap: 8, marginTop: 24 },
  box: {
    flex: 1,
    height: 52,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { borderColor: Colors.blue, borderWidth: 1.5 },
  boxError: { borderColor: Colors.danger },
  digit: { fontSize: 20 },
  hiddenInput: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  resend: { marginTop: 20 },
  whatsapp: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 20 },
  footnote: { textAlign: 'center', paddingHorizontal: 40, paddingBottom: 12 },
});
