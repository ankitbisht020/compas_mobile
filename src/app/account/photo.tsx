import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SignInPrompt } from '@/components/sign-in-prompt';
import { AppText, Avatar, Button, initialsOf, ScreenHeader } from '@/components/ui';
import { Colors, PagePadding } from '@/constants/theme';
import { confirmAction, showAlert } from '@/lib/dialog';
import { errorMessage } from '@/services/api';
import { useApp, type Profile } from '@/store/app-store';

/** The API accepts up to 10 MB; phones' full-size photos can be bigger, so the picker shrinks them. */
const PICK_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.8,
};

export default function ProfilePhotoScreen() {
  const { user } = useApp();
  if (!user) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <ScreenHeader title="Profile photo" />
        <SignInPrompt icon="user" title="Profile photo" body="Log in to add a profile photo." />
      </SafeAreaView>
    );
  }
  return <ProfilePhoto user={user} />;
}

function ProfilePhoto({ user }: { user: Profile }) {
  const { setAvatar } = useApp();
  const [busy, setBusy] = useState<'upload' | 'remove' | null>(null);

  const choose = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAlert('Allow access to your photos', 'Compass needs access to your photos to set a profile picture. You can allow it in Settings.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync(PICK_OPTIONS);
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    setBusy('upload');
    try {
      await setAvatar(asset);
    } catch (e) {
      showAlert("Couldn't update your photo", errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const remove = () =>
    confirmAction({
      title: 'Remove your photo?',
      message: 'Your initials will show instead.',
      confirmText: 'Remove',
      destructive: true,
      onConfirm: async () => {
        setBusy('remove');
        try {
          await setAvatar(null);
        } catch (e) {
          showAlert("Couldn't remove your photo", errorMessage(e));
        } finally {
          setBusy(null);
        }
      },
    });

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScreenHeader title="Profile photo" />
      <View style={styles.content}>
        <Avatar initials={initialsOf(user.name)} uri={user.avatarUrl} size={160} />
        <AppText variant="bodySecondary" style={styles.note}>
          Organisers and trip leaders see this photo on the traveller list of trips you book, so they can recognise you
          at pickup. Use a clear photo of your face.
        </AppText>
      </View>
      <View style={styles.footer}>
        <Button
          title={user.avatarUrl ? 'Choose a new photo' : 'Choose a photo'}
          onPress={choose}
          loading={busy === 'upload'}
          disabled={busy !== null}
        />
        {user.avatarUrl && (
          <Button title="Remove photo" variant="danger" onPress={remove} loading={busy === 'remove'} disabled={busy !== null} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: PagePadding, paddingTop: 32 },
  note: { textAlign: 'center', marginTop: 20, maxWidth: 320 },
  footer: { paddingHorizontal: PagePadding, paddingBottom: 8, gap: 10 },
});
