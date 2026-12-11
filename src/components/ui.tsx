import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import { mediaUrl } from '@/lib/media';

/* ------------------------------------------------------------------ Text */

const TEXT_VARIANTS = StyleSheet.create({
  display: { fontFamily: Fonts.bold, fontSize: 26, lineHeight: 32, letterSpacing: -0.6, color: Colors.text },
  title: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.4, color: Colors.text },
  heading: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, letterSpacing: -0.2, color: Colors.text },
  subheading: { fontFamily: Fonts.semibold, fontSize: 15, lineHeight: 21, color: Colors.text },
  body: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20, color: Colors.text },
  bodySecondary: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, color: Colors.textSecondary },
  label: { fontFamily: Fonts.semibold, fontSize: 13, lineHeight: 18, color: Colors.textSecondary },
  small: { fontFamily: Fonts.medium, fontSize: 12, lineHeight: 17, color: Colors.textSecondary },
  caption: { fontFamily: Fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 0.8, color: Colors.textSecondary },
  price: { fontFamily: Fonts.bold, fontSize: 16, lineHeight: 22, color: Colors.text },
  link: { fontFamily: Fonts.semibold, fontSize: 14, lineHeight: 20, color: Colors.blue },
});

export type TextVariant = keyof typeof TEXT_VARIANTS;

export function AppText({
  variant = 'body',
  color,
  style,
  ...rest
}: TextProps & { variant?: TextVariant; color?: string }) {
  return <Text style={[TEXT_VARIANTS[variant], color ? { color } : null, style]} {...rest} />;
}

/* ---------------------------------------------------------------- Button */

type ButtonVariant = 'primary' | 'outline' | 'outlineBlue' | 'danger' | 'link';

type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  title: string;
  variant?: ButtonVariant;
  icon?: IconName;
  size?: 'md' | 'sm';
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  title,
  variant = 'primary',
  icon,
  size = 'md',
  loading,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  const v = BUTTON_VARIANTS[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' && styles.buttonSm,
        v.container,
        isDisabled && variant === 'primary' && styles.buttonDisabled,
        pressed && styles.pressed,
        style,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={v.textColor} />
      ) : (
        <>
          {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} color={v.textColor} />}
          <Text style={[styles.buttonText, size === 'sm' && styles.buttonTextSm, { color: v.textColor }]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const BUTTON_VARIANTS: Record<ButtonVariant, { container: ViewStyle; textColor: string }> = {
  primary: { container: { backgroundColor: Colors.blue }, textColor: Colors.white },
  outline: {
    container: { backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
    textColor: Colors.text,
  },
  outlineBlue: {
    container: { backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.blue },
    textColor: Colors.blue,
  },
  danger: {
    container: { backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.danger },
    textColor: Colors.danger,
  },
  link: { container: { backgroundColor: 'transparent', height: 40 }, textColor: Colors.blue },
};

/* ------------------------------------------------------------------ Pill */

type PillTone = 'warn' | 'success' | 'info' | 'neutral' | 'white';

const PILL_TONES: Record<PillTone, { bg: string; fg: string }> = {
  warn: { bg: Colors.sunriseTint, fg: Colors.warnText },
  success: { bg: Colors.greenTint, fg: Colors.green },
  info: { bg: Colors.blueTint, fg: Colors.blue },
  neutral: { bg: Colors.mist, fg: Colors.textSecondary },
  white: { bg: Colors.white, fg: Colors.text },
};

export function Pill({ label, tone = 'neutral', style }: { label: string; tone?: PillTone; style?: StyleProp<ViewStyle> }) {
  const t = PILL_TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }, style]}>
      <Text style={[styles.pillText, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

/* ---------------------------------------------------------------- Avatar */

/** A round photo when `uri` is set (a link from the API), otherwise initials. */
export function Avatar({ initials, uri, size = 44, dark }: { initials: string; uri?: string; size?: number; dark?: boolean }) {
  const src = mediaUrl(uri);
  if (src) {
    return (
      <Image
        source={src}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: Colors.blueTint }}
        contentFit="cover"
        transition={150}
        accessibilityIgnoresInvertColors
      />
    );
  }
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: dark ? Colors.navy : Colors.blueTint },
      ]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.36, color: dark ? Colors.white : Colors.blue }]}>
        {initials}
      </Text>
    </View>
  );
}

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

/* ----------------------------------------------------------------- Field */

type FieldProps = TextInputProps & {
  label?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
};

export function Field({ label, error, containerStyle, style, ...rest }: FieldProps) {
  return (
    <View style={[styles.fieldWrap, containerStyle]}>
      {label && <AppText variant="label">{label}</AppText>}
      <TextInput
        placeholderTextColor={Colors.textMuted}
        style={[styles.field, error ? styles.fieldError : null, style]}
        {...rest}
      />
      {error && (
        <AppText variant="small" color={Colors.danger}>
          {error}
        </AppText>
      )}
    </View>
  );
}

/* -------------------------------------------------------- Checkbox/Radio */

export function Checkbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={styles.checkRow}>
      <View style={[styles.checkbox, checked && styles.checkboxOn]}>
        {checked && <Icon name="check" size={14} color={Colors.white} strokeWidth={3} />}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

export function RadioDot({ selected }: { selected: boolean }) {
  return (
    <View style={[styles.radio, selected && styles.radioOn]}>{selected && <View style={styles.radioInner} />}</View>
  );
}

/* --------------------------------------------------------------- Layout */

/** Mist-coloured gap between white content sections. */
export function SectionBreak() {
  return <View style={styles.sectionBreak} />;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

export function Section({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.section, style]}>{children}</View>;
}

export function BackButton({ color = Colors.text, onPress }: { color?: string; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      hitSlop={12}
      onPress={onPress ?? (() => (router.canGoBack() ? router.back() : router.replace('/explore')))}
      style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
      <Icon name="chevron-left" size={22} color={color} />
    </Pressable>
  );
}

/** Simple header row: back chevron, title, optional right-hand action. */
export function ScreenHeader({ title, right }: { title?: string; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      <BackButton />
      {title ? (
        <AppText variant="subheading" style={styles.headerTitle} numberOfLines={1}>
          {title}
        </AppText>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      {right}
    </View>
  );
}

/** A label / value row used in price and booking summaries. */
export function Row({
  label,
  value,
  bold,
  valueColor,
  labelStyle,
}: {
  label: ReactNode;
  value: ReactNode;
  bold?: boolean;
  valueColor?: string;
  labelStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View style={styles.row}>
      <AppText variant={bold ? 'subheading' : 'bodySecondary'} style={[{ flex: 1 }, labelStyle]}>
        {label}
      </AppText>
      <AppText variant={bold ? 'subheading' : 'body'} style={styles.rowValue} color={valueColor ?? Colors.text}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  button: {
    height: 48,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  buttonSm: { height: 36, paddingHorizontal: 14 },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { fontFamily: Fonts.semibold, fontSize: 15 },
  buttonTextSm: { fontSize: 13 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.sm, alignSelf: 'flex-start' },
  pillText: { fontFamily: Fonts.semibold, fontSize: 11.5 },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: Fonts.bold },
  fieldWrap: { gap: 6 },
  field: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.field,
    paddingHorizontal: 14,
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: Colors.text,
  },
  fieldError: { borderWidth: 1, borderColor: Colors.danger },
  checkRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxOn: { backgroundColor: Colors.blue, borderColor: Colors.blue },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: Colors.blue, borderWidth: 2 },
  radioInner: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: Colors.blue },
  sectionBreak: { height: 8, backgroundColor: Colors.mist },
  divider: { height: 1, backgroundColor: Colors.divider },
  section: { paddingHorizontal: PagePadding, paddingVertical: 16, backgroundColor: Colors.white },
  backButton: { width: 36, height: 36, justifyContent: 'center', marginLeft: -6 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: PagePadding,
    height: 50,
    gap: 6,
  },
  headerTitle: { flex: 1, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, gap: 12 },
  rowValue: { fontFamily: Fonts.semibold, textAlign: 'right', flexShrink: 1 },
});
