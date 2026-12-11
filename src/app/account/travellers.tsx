import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { SignInPrompt } from '@/components/sign-in-prompt';
import { AppText, Avatar, Button, initialsOf, ScreenHeader } from '@/components/ui';
import { Colors, Fonts, PagePadding } from '@/constants/theme';
import { ageFromDob, maskPhone } from '@/lib/format';
import { useApp } from '@/store/app-store';

/** People the traveller often books for; picked in checkout to fill in their details. */
export default function SavedTravellersScreen() {
  const { user, travellers } = useApp();
  const open = (id?: string) => router.push({ pathname: '/account/traveller', params: id ? { id } : {} });

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScreenHeader title="Saved travellers" />
      {!user ? (
        <SignInPrompt icon="users" title="Saved travellers" body="Log in to save the people you travel with." />
      ) : (
        <>
          <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
            <AppText variant="bodySecondary" style={styles.intro}>
              Save friends and family once, then add them to a booking with one tap.
            </AppText>
            {travellers.length === 0 ? (
              <View style={styles.empty}>
                <Icon name="users" size={36} color={Colors.textMuted} />
                <AppText variant="bodySecondary">No saved travellers yet.</AppText>
              </View>
            ) : (
              travellers.map((t) => (
                <Pressable
                  key={t.id}
                  onPress={() => open(t.id)}
                  style={({ pressed }) => [styles.row, pressed && { backgroundColor: Colors.mist }]}
                  accessibilityRole="button"
                  accessibilityHint="Edit this traveller">
                  <Avatar initials={initialsOf(t.name)} size={40} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="body" style={{ fontFamily: Fonts.semibold }}>
                      {t.name}
                    </AppText>
                    <AppText variant="small">
                      {ageFromDob(t.dob) ?? '–'} · {t.gender} · {maskPhone(t.phone)}
                    </AppText>
                  </View>
                  <Icon name="chevron-right" size={18} color={Colors.textMuted} />
                </Pressable>
              ))
            )}
          </ScrollView>
          <View style={styles.bar}>
            <Button title="Add a traveller" icon="plus" onPress={() => open()} />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  intro: { paddingHorizontal: PagePadding, paddingVertical: 8 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 48 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: PagePadding,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  bar: { paddingHorizontal: PagePadding, paddingVertical: 12, borderTopWidth: 1, borderTopColor: Colors.divider },
});
