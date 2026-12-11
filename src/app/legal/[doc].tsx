import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LegalDocumentBody } from '@/components/legal-document';
import { ErrorView, LoadingView } from '@/components/query-state';
import { AppText, Button, ScreenHeader } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { ApiError } from '@/services/http';
import { useLegalDocument } from '@/services/queries';

export default function LegalDocScreen() {
  const { doc: slug = '' } = useLocalSearchParams<{ doc: string }>();
  const query = useLegalDocument(slug);
  const doc = query.data;
  const missing = query.error instanceof ApiError && query.error.status === 404;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title={doc?.title ?? ''} />
      {query.isPending ? (
        <LoadingView style={{ flex: 1 }} />
      ) : missing ? (
        <View style={styles.missing}>
          <AppText variant="heading">Page not found</AppText>
          <Button title="All policies" variant="outlineBlue" size="sm" onPress={() => router.replace('/legal')} />
        </View>
      ) : !doc ? (
        <ErrorView error={query.error} onRetry={() => void query.refetch()} style={{ flex: 1 }} />
      ) : (
        <LegalDocumentBody doc={doc} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
});
