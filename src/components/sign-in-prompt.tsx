import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { AppText, Button } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { startAuth } from '@/lib/auth-flow';

/** Empty state shown on account-only tabs when browsing as a guest. */
export function SignInPrompt({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.icon}>
        <Icon name={icon} size={24} color={Colors.blue} />
      </View>
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      <AppText variant="bodySecondary" style={styles.center}>
        {body}
      </AppText>
      <Button title="Log in or sign up" onPress={() => startAuth()} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 8 },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.blueTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  center: { textAlign: 'center' },
  button: { marginTop: 14, alignSelf: 'stretch' },
});
