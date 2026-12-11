import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PolicyMenu } from '@/components/legal-document';
import { MenuItem, MenuSection } from '@/components/menu';
import { AppText, ScreenHeader, SectionBreak } from '@/components/ui';
import { APP_VERSION } from '@/constants/app';
import { Colors, PagePadding } from '@/constants/theme';
import { confirmAction, showAlert } from '@/lib/dialog';
import { errorMessage } from '@/services/api';
import { useCompany } from '@/services/queries';
import { useApp } from '@/store/app-store';

export default function SettingsScreen() {
  const { user, updateProfile, deleteAccount } = useApp();
  const brand = useCompany().data?.brand;
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const setWhatsapp = async (on: boolean) => {
    setSavingWhatsapp(true);
    try {
      await updateProfile({ whatsappOptIn: on });
    } catch (e) {
      showAlert("Couldn't update your settings", errorMessage(e));
    } finally {
      setSavingWhatsapp(false);
    }
  };

  const confirmDelete = () =>
    confirmAction({
      title: 'Delete your account?',
      message:
        'Your profile, saved trips and contact details will be erased and you will be signed out on every device. Records of past bookings and payments are kept as tax law requires. This can’t be undone.',
      confirmText: 'Delete account',
      destructive: true,
      onConfirm: async () => {
        setDeleting(true);
        try {
          await deleteAccount();
          if (router.canDismiss()) router.dismissAll();
          router.replace('/');
        } catch (e) {
          setDeleting(false);
          showAlert("Couldn't delete your account", errorMessage(e));
        }
      },
    });

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title="Settings" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {user && (
          <>
            <MenuSection title="NOTIFICATIONS">
              <MenuItem
                icon="message"
                label="Trip updates on WhatsApp"
                detail="Booking reminders, trip leader details and offers"
                right={
                  <Switch
                    value={user.whatsappOptIn}
                    onValueChange={(on) => void setWhatsapp(on)}
                    disabled={savingWhatsapp}
                    trackColor={{ true: Colors.blue, false: Colors.border }}
                    thumbColor={Colors.white}
                    accessibilityLabel="Trip updates on WhatsApp"
                  />
                }
              />
              <AppText variant="small" style={styles.note}>
                Sign-in codes and booking confirmations are always sent by SMS.
              </AppText>
            </MenuSection>
            <SectionBreak />
            <MenuSection title="ACCOUNT">
              <MenuItem icon="user" label="Personal details" onPress={() => router.push('/account/edit')} />
              <MenuItem icon="card" label="Payments and refunds" onPress={() => router.push('/account/payments')} />
            </MenuSection>
            <SectionBreak />
          </>
        )}

        <PolicyMenu title="LEGAL" />
        <SectionBreak />

        <MenuSection title="ABOUT">
          <MenuItem label={brand ? `About ${brand}` : 'About'} onPress={() => router.push('/about')} />
          <MenuItem label="App version" value={APP_VERSION} />
        </MenuSection>

        {user && (
          <>
            <SectionBreak />
            <MenuSection>
              <MenuItem
                icon="logout"
                label={deleting ? 'Deleting account…' : 'Delete account'}
                detail="Erase your personal data from Compass"
                danger
                onPress={deleting ? undefined : confirmDelete}
              />
            </MenuSection>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  note: { paddingBottom: 4, paddingRight: PagePadding },
});
