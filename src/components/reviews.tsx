import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { AppText, Avatar, initialsOf } from '@/components/ui';
import { Colors, Fonts } from '@/constants/theme';
import type { Review } from '@/data/types';
import { formatIsoDay, monthYear } from '@/lib/format';

/** Five stars, filled up to `rating` (whole stars). */
export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <View style={styles.stars} accessible accessibilityLabel={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" size={size} color={n <= Math.round(rating) ? Colors.sunrise : Colors.border} filled />
      ))}
    </View>
  );
}

/** Tappable stars for writing a review. */
export function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <View style={[styles.stars, { gap: 10 }]} accessibilityRole="radiogroup">
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          onPress={() => onChange(n)}
          hitSlop={6}
          accessibilityRole="radio"
          accessibilityLabel={`${n} ${n === 1 ? 'star' : 'stars'}`}
          accessibilityState={{ selected: value === n }}>
          <Icon name="star" size={32} color={n <= value ? Colors.sunrise : Colors.border} filled />
        </Pressable>
      ))}
    </View>
  );
}

export function ReviewCard({ review }: { review: Review }) {
  const when = review.tripDate ? `Travelled ${monthYear(review.tripDate)}` : `Reviewed ${formatIsoDay(review.date)}`;
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Avatar initials={initialsOf(review.authorName)} size={34} />
        <View style={{ flex: 1 }}>
          <AppText variant="body" style={{ fontFamily: Fonts.semibold }}>
            {review.authorName}
            {review.authorCity ? <AppText variant="bodySecondary"> · {review.authorCity}</AppText> : null}
          </AppText>
          <AppText variant="small">{when}</AppText>
        </View>
        <Stars rating={review.rating} size={13} />
      </View>
      {review.body ? (
        <AppText variant="body" style={styles.body}>
          {review.body}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stars: { flexDirection: 'row', gap: 2 },
  card: { paddingVertical: 14, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  body: { fontSize: 14, lineHeight: 20 },
});
