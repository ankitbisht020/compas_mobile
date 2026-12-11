import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/icon';
import { AppText, Button } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { errorMessage } from '@/services/http';

export function LoadingView({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.center, style]} accessibilityLabel="Loading">
      <ActivityIndicator color={Colors.blue} />
    </View>
  );
}

/** "Couldn't load" message with a retry button, for failed queries. */
export function ErrorView({ error, onRetry, style }: { error: unknown; onRetry: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.center, styles.error, style]}>
      <Icon name="alert" size={22} color={Colors.textSecondary} />
      <AppText variant="bodySecondary" style={{ textAlign: 'center' }}>
        {errorMessage(error, "We couldn't load this. Please try again.")}
      </AppText>
      <Button title="Try again" size="sm" variant="outlineBlue" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', padding: 32 },
  error: { gap: 12 },
});
