import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { Logo } from '@/components/logo';
import { PolicyMenu } from '@/components/legal-document';
import { AppText, ScreenHeader, SectionBreak } from '@/components/ui';
import { APP_VERSION } from '@/constants/app';
import { Colors, PagePadding, Radius } from '@/constants/theme';
import { useCompany } from '@/services/queries';

const PROMISES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'badge-check', title: 'Verified organisers', body: 'Every organiser is checked before they can list a trip.' },
  { icon: 'shield-check', title: 'Your money is held safely', body: 'Organisers are paid only as the trip happens.' },
  { icon: 'timer', title: 'Clear refunds', body: 'You always see exactly what you get back before you cancel.' },
];

export default function AboutScreen() {
  const company = useCompany().data;
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title={company ? `About ${company.brand}` : 'About'} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.hero}>
          <Logo size={56} layout="stacked" tagline />
        </View>

        <View style={styles.section}>
          <AppText variant="caption" color={Colors.sunrise}>
            OUR VISION
          </AppText>
          <AppText variant="heading" style={{ marginTop: 6 }}>
            Make group travel in India easy, safe and trusted.
          </AppText>
          <AppText variant="bodySecondary" style={{ marginTop: 6, lineHeight: 21 }}>
            Travelling with a group is the best way to see the mountains and meet people like you. We bring
            the best local organisers into one place, with honest prices, real reviews and money that stays protected
            until your trip happens.
          </AppText>
        </View>

        <View style={styles.promises}>
          {PROMISES.map((p) => (
            <View key={p.title} style={styles.promise}>
              <View style={styles.promiseIcon}>
                <Icon name={p.icon} size={18} color={Colors.blue} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="subheading">{p.title}</AppText>
                <AppText variant="small">{p.body}</AppText>
              </View>
            </View>
          ))}
        </View>

        <SectionBreak />
        <PolicyMenu title="POLICIES" />

        <AppText variant="small" style={styles.footer}>
          Version {APP_VERSION}
          {company && `\n© ${new Date().getFullYear()} ${company.legalName}`}
        </AppText>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  hero: { alignItems: 'center', paddingVertical: 24 },
  section: { paddingHorizontal: PagePadding },
  promises: { paddingHorizontal: PagePadding, paddingVertical: 20, gap: 14 },
  promise: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  promiseIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    backgroundColor: Colors.blueTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { textAlign: 'center', marginTop: 28, lineHeight: 18 },
});
