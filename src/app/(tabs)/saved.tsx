import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ErrorView, LoadingView } from '@/components/query-state';
import { SignInPrompt } from '@/components/sign-in-prompt';
import { TripRow } from '@/components/trip-cards';
import { AppText, Button } from '@/components/ui';
import { Colors, PagePadding } from '@/constants/theme';
import type { Trip } from '@/data/types';
import { useTrips } from '@/services/queries';
import { useApp } from '@/store/app-store';

export default function SavedScreen() {
  const { user, saved } = useApp();
  const tripsQuery = useTrips();
  const byId = new Map((tripsQuery.data ?? []).map((t) => [t.id, t]));
  const trips = saved.map((id) => byId.get(id)).filter((t): t is Trip => !!t);

  if (!user) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <AppText variant="display" style={styles.title}>
          Saved
        </AppText>
        <SignInPrompt icon="heart" title="Keep trips for later" body="Log in to save trips and compare them on any device." />
      </SafeAreaView>
    );
  }

  if (saved.length > 0 && (tripsQuery.isPending || tripsQuery.isError)) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <AppText variant="display" style={styles.title}>
          Saved
        </AppText>
        {tripsQuery.isPending ? (
          <LoadingView style={{ flex: 1 }} />
        ) : (
          <ErrorView error={tripsQuery.error} onRetry={() => void tripsQuery.refetch()} style={{ flex: 1 }} />
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <AppText variant="display" style={styles.title}>
        Saved
      </AppText>
      <FlatList
        data={trips}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => <TripRow trip={item} />}
        contentContainerStyle={trips.length === 0 && { flexGrow: 1 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.icon}>
              <Icon name="heart" size={24} color={Colors.blue} />
            </View>
            <AppText variant="heading">No saved trips yet</AppText>
            <AppText variant="bodySecondary" style={{ textAlign: 'center' }}>
              Tap the heart on any trip to keep it here and compare later.
            </AppText>
            <Button title="Explore trips" size="sm" variant="outlineBlue" onPress={() => router.navigate('/explore')} style={{ marginTop: 8 }} />
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  title: { paddingHorizontal: PagePadding, paddingTop: 16, paddingBottom: 8 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 32 },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.blueTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
});
