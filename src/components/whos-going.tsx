import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { AppText, Avatar, Button, initialsOf, Pill } from '@/components/ui';
import { Colors, Fonts, Radius } from '@/constants/theme';
import type { DepartureTraveller } from '@/data/types';
import { startAuth } from '@/lib/auth-flow';
import { plural } from '@/lib/format';
import { errorMessage } from '@/services/api';
import { useDepartureTravellers } from '@/services/queries';
import { useApp } from '@/store/app-store';

/** People shown before "See all". */
const PREVIEW = 5;

/**
 * "Who's going" for one departure: short name, age, gender and photo of everyone on a confirmed booking.
 * Signed-out visitors see only how many have booked, and are asked to log in to see who.
 */
export function WhosGoing({ departureId, going, returnTo }: { departureId: string; going?: number; returnTo: string }) {
  const { user } = useApp();
  return (
    <View>
      <AppText variant="heading">Who&apos;s going</AppText>
      {user ? (
        <TravellerList departureId={departureId} viewerId={user.id} />
      ) : (
        <View style={styles.locked}>
          <View style={styles.lockedIcon}>
            <Icon name="users" size={20} color={Colors.blue} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="subheading">
              {going ? `${plural(going, 'traveller')} booked on this date` : 'Be the first to book this date'}
            </AppText>
            <AppText variant="small">Log in to see their names, ages and photos.</AppText>
          </View>
          <Button title="Log in" variant="outlineBlue" size="sm" onPress={() => startAuth({ returnTo })} />
        </View>
      )}
    </View>
  );
}

function TravellerList({ departureId, viewerId }: { departureId: string; viewerId: string }) {
  const query = useDepartureTravellers(departureId, viewerId);
  const [expanded, setExpanded] = useState(false);

  if (query.isPending) {
    return (
      <AppText variant="small" style={styles.note}>
        Loading travellers…
      </AppText>
    );
  }
  if (query.isError) {
    return (
      <AppText variant="small" style={styles.note}>
        {errorMessage(query.error)}{' '}
        <AppText variant="link" onPress={() => void query.refetch()}>
          Try again
        </AppText>
      </AppText>
    );
  }
  const people = query.data;
  if (people.length === 0) {
    return (
      <AppText variant="small" style={styles.note}>
        No one has booked this date yet. Be the first.
      </AppText>
    );
  }

  const shown = expanded ? people : people.slice(0, PREVIEW);
  return (
    <View>
      <AppText variant="small" style={styles.note}>
        {summary(people)}
      </AppText>
      <View style={styles.list}>
        {shown.map((p) => (
          <TravellerRow key={p.id} person={p} />
        ))}
      </View>
      {people.length > PREVIEW && (
        <Pressable onPress={() => setExpanded((v) => !v)} style={styles.more} accessibilityRole="button" hitSlop={6}>
          <AppText variant="link">{expanded ? 'Show less' : `See all ${people.length} travellers`}</AppText>
          <View style={expanded ? { transform: [{ rotate: '180deg' }] } : undefined}>
            <Icon name="chevron-down" size={16} color={Colors.blue} />
          </View>
        </Pressable>
      )}
    </View>
  );
}

function TravellerRow({ person }: { person: DepartureTraveller }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${person.name}, ${person.age}, ${person.gender}${person.you ? ', you' : ''}`}>
      <Avatar initials={initialsOf(person.name.replace('.', ''))} uri={person.avatarUrl} size={40} />
      <View style={{ flex: 1 }}>
        <AppText variant="body" style={{ fontFamily: Fonts.semibold }}>
          {person.name}
        </AppText>
        <AppText variant="small">
          {person.age} · {person.gender}
        </AppText>
      </View>
      {person.you ? (
        <Pill label="You" tone="info" style={styles.pill} />
      ) : person.withYou ? (
        <Pill label="With you" style={styles.pill} />
      ) : null}
    </View>
  );
}

/** "12 travellers · 7 women, 5 men · ages 22–31" */
function summary(people: DepartureTraveller[]) {
  const women = people.filter((p) => p.gender === 'Female').length;
  const men = people.filter((p) => p.gender === 'Male').length;
  const others = people.length - women - men;
  const mix = [women && plural(women, 'woman', 'women'), men && plural(men, 'man', 'men'), others && `${others} other`]
    .filter(Boolean)
    .join(', ');
  const ages = people.map((p) => p.age);
  const [low, high] = [Math.min(...ages), Math.max(...ages)];
  return [plural(people.length, 'traveller'), mix, low === high ? `age ${low}` : `ages ${low}–${high}`].join(' · ');
}

const styles = StyleSheet.create({
  note: { marginTop: 4 },
  list: { marginTop: 12, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pill: { alignSelf: 'center' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 14, alignSelf: 'flex-start' },
  locked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.blueTint,
  },
  lockedIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
