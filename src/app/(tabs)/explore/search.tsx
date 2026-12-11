import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ErrorView, LoadingView } from '@/components/query-state';
import { TripRow } from '@/components/trip-cards';
import { AppText, BackButton, Button } from '@/components/ui';
import { CATEGORIES } from '@/constants/categories';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import type { Category } from '@/data/types';
import { dayMonth, parseDate, plural } from '@/lib/format';
import { nextDeparture, upcomingDepartures } from '@/lib/trips';
import type { TripSort } from '@/services/api';
import { useTrips } from '@/services/queries';
import { useApp } from '@/store/app-store';

const BUDGET = 10000;

const SORTS: { id: TripSort; label: string }[] = [
  { id: 'soonest', label: 'Soonest first' },
  { id: 'price_low', label: 'Lowest price' },
  { id: 'rating', label: 'Top rated' },
];

const CATEGORY_CHIP_LABEL: Record<Category, string> = {
  trek: 'Treks',
  weekend: 'Weekend',
  snow: 'Snow',
  women: 'Women-only',
  backpack: 'Backpack',
};

/** The text after the user stops typing for `ms`, so each keystroke isn't a request. */
function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

export default function SearchScreen() {
  const params = useLocalSearchParams<{ category?: Category; focus?: string }>();
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>(params.category ? [params.category] : []);
  const [underBudget, setUnderBudget] = useState(false);
  const [sort, setSort] = useState<TripSort>('soonest');
  const { city } = useApp();
  const q = useDebounced(query.trim(), 300);

  const tripsQuery = useTrips({
    q: q || undefined,
    categories: categories.length ? categories : undefined,
    maxPrice: underBudget ? BUDGET - 1 : undefined,
    from: city ?? undefined,
    sort,
  });
  // Trips without upcoming dates can't be booked, so search doesn't show them.
  const results = useMemo(() => (tripsQuery.data ?? []).filter((t) => nextDeparture(t)), [tripsQuery.data]);

  const toggleCategory = (c: Category) =>
    setCategories((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));

  const activeFilters = categories.length + (underBudget ? 1 : 0);
  const clearFilters = () => {
    setCategories([]);
    setUnderBudget(false);
  };

  const where = city ? ` from ${city}` : '';
  const title = categories.length === 1 ? `${CATEGORY_CHIP_LABEL[categories[0]!]}${where}` : city ? `Trips${where}` : 'All trips';
  const starts = results.flatMap((t) => upcomingDepartures(t).map((d) => d.start)).sort();
  const subtitle = starts.length
    ? `${dayMonth(parseDate(starts[0]!))} – ${dayMonth(parseDate(starts[starts.length - 1]!))} · 1 traveller`
    : '1 traveller';

  const cycleSort = () => setSort((s) => SORTS[(SORTS.findIndex((x) => x.id === s) + 1) % SORTS.length]!.id);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <BackButton />
        <View style={styles.queryPill}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            autoFocus={params.focus === '1'}
            placeholder={title}
            placeholderTextColor={Colors.text}
            returnKeyType="search"
            style={styles.queryInput}
            accessibilityLabel="Search trips"
          />
          <AppText variant="small" numberOfLines={1}>
            {query ? `${title} · ` : ''}
            {subtitle}
          </AppText>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipBar}>
        <Chip
          label={activeFilters ? `Clear · ${activeFilters}` : 'Filters'}
          icon
          onPress={clearFilters}
          accessibilityHint="Clears all filters"
        />
        <Chip label={city ?? 'All cities'} pin onPress={() => router.push('/city')} accessibilityHint="Changes the pickup city" />
        <Chip label="Under ₹10,000" active={underBudget} onPress={() => setUnderBudget((v) => !v)} />
        {CATEGORIES.map((c) => (
          <Chip
            key={c.id}
            label={CATEGORY_CHIP_LABEL[c.id]}
            active={categories.includes(c.id)}
            onPress={() => toggleCategory(c.id)}
          />
        ))}
      </ScrollView>

      <FlatList
        data={results}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => <TripRow trip={item} />}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.resultsHead}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AppText variant="label" color={Colors.text}>
                {tripsQuery.isPending ? 'Searching…' : plural(results.length, 'trip')}
              </AppText>
              {tripsQuery.isFetching && !tripsQuery.isPending && <ActivityIndicator size="small" color={Colors.textMuted} />}
            </View>
            <Pressable style={styles.sort} onPress={cycleSort} hitSlop={8}>
              <AppText variant="link" style={{ fontSize: 13 }}>{SORTS.find((s) => s.id === sort)!.label}</AppText>
              <Icon name="chevron-down" size={14} color={Colors.blue} />
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          tripsQuery.isPending ? (
            <LoadingView />
          ) : tripsQuery.isError ? (
            <ErrorView error={tripsQuery.error} onRetry={() => void tripsQuery.refetch()} />
          ) : (
          <View style={styles.empty}>
            <AppText variant="subheading">No trips match</AppText>
            <AppText variant="bodySecondary" style={{ textAlign: 'center' }}>
              Try a different place or remove a filter.
            </AppText>
            <Button title="Clear filters" variant="outlineBlue" size="sm" onPress={() => { clearFilters(); setQuery(''); }} />
          </View>
          )
        }
      />
    </SafeAreaView>
  );
}

function Chip({
  label,
  active,
  icon,
  pin,
  onPress,
  accessibilityHint,
}: {
  label: string;
  active?: boolean;
  icon?: boolean;
  /** Shows a map pin, for the city chip. */
  pin?: boolean;
  onPress: () => void;
  accessibilityHint?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      accessibilityHint={accessibilityHint}
      style={[styles.chip, active && styles.chipActive]}>
      {icon && <Icon name="sliders" size={15} color={Colors.text} />}
      {pin && <Icon name="map-pin" size={15} color={Colors.text} />}
      <AppText variant="body" style={styles.chipText} color={active ? Colors.blue : Colors.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: PagePadding, paddingTop: 6 },
  queryPill: {
    flex: 1,
    backgroundColor: Colors.mist,
    borderRadius: Radius.pill,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  queryInput: { fontFamily: Fonts.semibold, fontSize: 14, color: Colors.text, padding: 0, height: 20 },
  chipBar: { flexGrow: 0, flexShrink: 0 },
  chips: { gap: 6, paddingHorizontal: PagePadding, paddingVertical: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: { borderColor: Colors.blue, backgroundColor: Colors.blueTint },
  chipText: { fontFamily: Fonts.semibold },
  resultsHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: PagePadding,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  sort: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  empty: { alignItems: 'center', gap: 10, padding: 40 },
});
