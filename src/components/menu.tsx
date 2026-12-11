import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { AppText } from '@/components/ui';
import { Colors, Fonts, PagePadding } from '@/constants/theme';

/** A titled group of menu rows (Profile, Settings, policies). */
export function MenuSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      {title && (
        <AppText variant="caption" style={styles.title}>
          {title}
        </AppText>
      )}
      {children}
    </View>
  );
}

export function MenuItem({
  icon,
  label,
  detail,
  value,
  right,
  danger,
  onPress,
}: {
  icon?: IconName;
  label: string;
  /** Second line under the label. */
  detail?: string;
  /** Text on the right, e.g. "1.0.0". */
  value?: string;
  /** Replaces the chevron, e.g. a switch. */
  right?: ReactNode;
  danger?: boolean;
  onPress?: () => void;
}) {
  const color = danger ? Colors.danger : Colors.text;
  const body = (
    <>
      {icon && <Icon name={icon} size={20} color={danger ? Colors.danger : Colors.blue} />}
      <View style={{ flex: 1 }}>
        <AppText variant="body" color={color} style={{ fontFamily: Fonts.semibold }}>
          {label}
        </AppText>
        {detail && <AppText variant="small">{detail}</AppText>}
      </View>
      {value && <AppText variant="bodySecondary">{value}</AppText>}
      {right ?? (onPress && !danger && <Icon name="chevron-right" size={18} color={Colors.textMuted} />)}
    </>
  );
  if (!onPress) return <View style={styles.item}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}
      accessibilityRole="button"
      accessibilityLabel={label}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: PagePadding, paddingTop: 18 },
  title: { marginBottom: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, minHeight: 48 },
});
