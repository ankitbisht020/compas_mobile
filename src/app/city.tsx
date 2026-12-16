import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ErrorView, LoadingView } from '@/components/query-state';
import { AppText, ScreenHeader } from '@/components/ui';
import { Colors, Fonts, PagePadding } from '@/constants/theme';
import { plural } from '@/lib/format';
import { useCities } from '@/services/queries';
import { useApp } from '@/store/app-store';

/**
 * Pick the city trips leave from; Explore and search show trips from there.
 * Explore opens it with `first=1` the first time the app is used, to ask instead of assuming.
 */
export default function CityScreen() {
  const { first } = useLocalSearchParams<{ first?: string }>();
  const isFirst = first === '1';
  const { city, setCity } = useApp();
  const query = useCities();
  const cities = query.data ?? [];
  const total = cities.reduce((sum, c) => sum + c.trips, 0);

  const choose = (next: string | null) => {
    setCity(next);
    if (router.canGoBack()) router.back();
    else router.replace('/explore');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScreenHeader title={isFirst ? 'Where will you start from?' : 'Where are you leaving from?'} />
      {query.isPending ? (
        <LoadingView style={{ flex: 1 }} />
      ) : query.isError ? (
        <ErrorView error={query.error} onRetry={() => void query.refetch()} style={{ flex: 1 }} />
      ) : (
        <ScrollView>
          {isFirst && (
            <AppText variant="bodySecondary" style={styles.intro}>
              Pick the city you&apos;ll join the group from, and we&apos;ll show trips that pick up there.
            </AppText>
          )}
          <CityRow
            label="All cities"
            detail={`${plural(total, 'trip')} across India`}
            selected={!isFirst && city === null}
            onPress={() => choose(null)}
          />
          {cities.map((c) => (
            <CityRow
              key={c.name}
              label={c.name}
              detail={plural(c.trips, 'trip')}
              selected={city === c.name}
              onPress={() => choose(c.name)}
            />
          ))}
          <AppText variant="small" style={styles.note}>
            This is the city where the group meets. You can change it any time.
          </AppText>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function CityRow({ label, detail, selected, onPress }: { label: string; detail: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: Colors.mist }]}
      accessibilityRole="radio"
      accessibilityState={{ selected }}>
      <Icon name="map-pin" size={19} color={selected ? Colors.blue : Colors.textSecondary} />
      <View style={{ flex: 1 }}>
        <AppText variant="body" style={{ fontFamily: Fonts.semibold }} color={selected ? Colors.blue : Colors.text}>
          {label}
        </AppText>
        <AppText variant="small">{detail}</AppText>
      </View>
      {selected && <Icon name="check" size={18} color={Colors.blue} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: PagePadding,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  note: { paddingHorizontal: PagePadding, paddingTop: 16 },
  intro: { paddingHorizontal: PagePadding, paddingTop: 4, paddingBottom: 12 },
});
