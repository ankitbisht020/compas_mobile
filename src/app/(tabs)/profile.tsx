import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { LogoMark } from '@/components/logo';
import { MenuItem, MenuSection } from '@/components/menu';
import { SignInPrompt } from '@/components/sign-in-prompt';
import { AppText, Avatar, initialsOf, SectionBreak } from '@/components/ui';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import { useContactAsOrganiser } from '@/lib/organisers';
import { confirmAction } from '@/lib/dialog';
import { formatPhone } from '@/lib/format';
import { useApp } from '@/store/app-store';

export default function ProfileScreen() {
  const { user, signOut } = useApp();
  const contactAsOrganiser = useContactAsOrganiser();

  const logOut = () =>
    confirmAction({
      title: 'Log out?',
      message: 'You can log back in with your mobile number.',
      confirmText: 'Log out',
      destructive: true,
      onConfirm: async () => {
        await signOut();
        if (router.canDismiss()) router.dismissAll();
        router.replace('/');
      },
    });

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32, flexGrow: 1 }}>
        {user ? (
          <View style={styles.header}>
            <Pressable
              onPress={() => router.push('/account/photo')}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={user.avatarUrl ? 'Change profile photo' : 'Add profile photo'}>
              <Avatar initials={initialsOf(user.name)} uri={user.avatarUrl} size={56} />
              <View style={styles.cameraBadge}>
                <Icon name="camera" size={12} color={Colors.white} strokeWidth={2.2} />
              </View>
            </Pressable>
            <View style={{ flex: 1 }}>
              <AppText variant="heading" style={{ fontSize: 19 }}>{user.name}</AppText>
              <AppText variant="bodySecondary">
                +91 {formatPhone(user.phone)} · {user.city}
              </AppText>
            </View>
            <Pressable onPress={() => router.push('/account/edit')} hitSlop={8}>
              <AppText variant="link">Edit</AppText>
            </Pressable>
          </View>
        ) : (
          <View style={{ minHeight: 360 }}>
            <SignInPrompt
              icon="user"
              title="Your Compass account"
              body="Log in to manage your details, saved travellers and payments."
            />
          </View>
        )}
        <SectionBreak />

        {user && (
          <MenuSection title="ACCOUNT">
            <MenuItem icon="user" label="Personal details" onPress={() => router.push('/account/edit')} />
            <MenuItem
              icon="phone"
              label="Emergency contact"
              detail={user.emergencyName ?? 'Not added yet'}
              onPress={() => router.push('/account/emergency')}
            />
            <MenuItem icon="users" label="Saved travellers" onPress={() => router.push('/account/travellers')} />
            <MenuItem icon="card" label="Payments and refunds" onPress={() => router.push('/account/payments')} />
          </MenuSection>
        )}
        <MenuSection title="SUPPORT">
          <MenuItem icon="help" label="Help and FAQs" onPress={() => router.push('/help')} />
          <MenuItem icon="shield" label="Terms and policies" onPress={() => router.push('/legal')} />
          <MenuItem icon="compass" label="About Compass" onPress={() => router.push('/about')} />
          <MenuItem icon="sliders" label="Settings" onPress={() => router.push('/settings')} />
        </MenuSection>

        <Pressable style={styles.organiser} onPress={contactAsOrganiser} accessibilityRole="button">
          <LogoMark size={36} tone="light" />
          <View style={{ flex: 1 }}>
            <AppText variant="subheading" color={Colors.white}>
              Run group trips?
            </AppText>
            <AppText variant="small" color="rgba(255,255,255,0.75)">
              List them on Compass for Organisers
            </AppText>
          </View>
          <Icon name="chevron-right" size={18} color={Colors.white} />
        </Pressable>

        {user && (
          <Pressable onPress={logOut} style={styles.logout} hitSlop={8}>
            <AppText variant="body" color={Colors.danger} style={{ fontFamily: Fonts.semibold }}>
              Log out
            </AppText>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: PagePadding, paddingVertical: 20 },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.blue,
    borderWidth: 2,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  organiser: {
    marginHorizontal: PagePadding,
    marginTop: 20,
    borderRadius: Radius.xl,
    backgroundColor: Colors.navy,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logout: { paddingHorizontal: PagePadding, paddingTop: 24, alignSelf: 'flex-start' },
});
