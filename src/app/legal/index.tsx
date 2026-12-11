import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PolicyMenu } from '@/components/legal-document';
import { AppText, ScreenHeader } from '@/components/ui';
import { Colors, PagePadding } from '@/constants/theme';
import { useCompany } from '@/services/queries';

export default function LegalIndexScreen() {
  const brand = useCompany().data?.brand;
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title="Terms and policies" />
      <ScrollView>
        <AppText variant="bodySecondary" style={styles.intro}>
          The rules for using {brand ?? 'the app'} and booking trips, written to be read.
        </AppText>
        <PolicyMenu detailed />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  intro: { paddingHorizontal: PagePadding, paddingTop: 8 },
});
