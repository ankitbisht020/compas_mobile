import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Polygon } from 'react-native-svg';

import { Logo } from '@/components/logo';
import { AppText, Button } from '@/components/ui';
import { Colors, Fonts, PagePadding } from '@/constants/theme';
import { startAuth } from '@/lib/auth-flow';
import { useContactAsOrganiser } from '@/lib/organisers';
import { useApp } from '@/store/app-store';

/** Welcome: first screen for signed-out users. */
export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { entered, exploreAsGuest } = useApp();
  const contactAsOrganiser = useContactAsOrganiser();

  const explore = () => {
    exploreAsGuest();
    router.replace('/explore');
  };

  // Returning travellers (signed in, or who chose to explore) skip the welcome screen.
  if (entered) return <Redirect href="/explore" />;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView bounces={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={[styles.hero, { paddingTop: insets.top + 48 }]}>
          <Logo tone="light" size={72} layout="stacked" tagline />
          <Svg width="100%" height={180} viewBox="0 0 360 210" preserveAspectRatio="none" style={styles.mountains}>
            <Circle cx={278} cy={50} r={20} fill={Colors.sun} />
            <Polygon points="0,110 74,40 130,100 206,20 278,80 360,40 360,210 0,210" fill={Colors.blueSoft} />
            <Polygon points="184,40 206,20 222,40 212,36 204,46 196,38" fill={Colors.white} />
            <Polygon points="0,180 56,140 110,170 212,100 300,160 360,130 360,210 0,210" fill="#7EA0FF" />
          </Svg>
        </View>
                                                                
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <AppText variant="display" style={styles.headline}>
            Group trips with people like you
          </AppText>
          <AppText variant="bodySecondary" style={styles.sub}>
            Book trips from verified organisers. Your money is held until the trip runs.
          </AppText>

          <View style={styles.actions}>
            <Button title="Continue with phone number" icon="smartphone" onPress={() => startAuth({ origin: 'welcome' })} />
            {/* Google sign-in is hidden until it's built.
            <Button title="Continue with Google" icon="mail" variant="outline" onPress={() => comingSoon('Google sign-in')} />
            */}
            <Button title="Explore trips first" variant="link" onPress={explore} />
          </View>

          <AppText variant="small" style={styles.legal}>
            By continuing you agree to our{' '}
            <AppText variant="small" color={Colors.blue} style={styles.underline} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })}>
              Terms
            </AppText>{' '}
            and{' '}
            <AppText variant="small" color={Colors.blue} style={styles.underline} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })}>
              Privacy Policy
            </AppText>
            .
          </AppText>

          <View style={styles.footer}>
            <AppText variant="small" style={{ textAlign: 'center' }}>
              Run group trips?{' '}
              <AppText variant="small" color={Colors.blue} style={styles.bold} onPress={contactAsOrganiser}>
                Join Compass for Organisers
              </AppText>
            </AppText>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.blue },
  hero: { alignItems: 'center', backgroundColor: Colors.blue, minHeight: 330 },
  mountains: { marginTop: 8 },
  sheet: {
    flex: 1,
    marginTop: -36,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: PagePadding + 2,
    paddingTop: 28,
  },
  headline: { fontSize: 27, lineHeight: 33, maxWidth: 300 },
  sub: { marginTop: 8, fontSize: 15, lineHeight: 22 },
  actions: { marginTop: 24, gap: 10 },
  legal: { textAlign: 'center', marginTop: 12 },
  underline: { textDecorationLine: 'underline', fontFamily: Fonts.semibold },
  bold: { fontFamily: Fonts.semibold },
  footer: { marginTop: 20, paddingTop: 18, borderTopWidth: 1, borderTopColor: Colors.divider },
});
