import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, RadioDot } from '@/components/ui';
import { Colors, Fonts, Radius } from '@/constants/theme';
import type { Gender } from '@/data/types';

const OPTIONS: Gender[] = ['Female', 'Male', 'Other'];

export function GenderPicker({
  value,
  onChange,
  compact,
}: {
  value: Gender | null;
  onChange: (g: Gender) => void;
  compact?: boolean;
}) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {OPTIONS.map((option) => {
        const selected = value === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option)}
            style={[styles.option, compact && styles.compact, selected && styles.selected]}>
            <RadioDot selected={selected} />
            <AppText variant="small" style={styles.label} color={selected ? Colors.blue : Colors.text}>
              {option}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  option: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  compact: { height: 40 },
  selected: { borderColor: Colors.blue, backgroundColor: Colors.blueTint },
  label: { fontFamily: Fonts.semibold },
});
