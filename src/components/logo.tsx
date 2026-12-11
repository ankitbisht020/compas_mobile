import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';

import { Colors, Fonts } from '@/constants/theme';

type Tone = 'color' | 'light';

const TONES = {
  // Navy line work with a terracotta needle, for light backgrounds.
  color: { line: Colors.navy, accent: Colors.terracotta, fill: Colors.white },
  // White line work with a peach needle, for Compass Blue / navy backgrounds.
  light: { line: Colors.white, accent: '#FFAE8C', fill: 'transparent' },
} as const;

/** The Monogram mark: compass points, a "C" arc and a diagonal needle. */
export function LogoMark({ size = 40, tone = 'color' }: { size?: number; tone?: Tone }) {
  const c = TONES[tone];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Outer C */}
      <Path
        d="M66.7 32.1A26 26 0 1 0 66.7 71.9"
        fill="none"
        stroke={c.line}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {/* Inner C */}
      <Path
        d="M62 40A17 17 0 1 0 62 64"
        fill="none"
        stroke={c.accent}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {/* Compass points */}
      <Polygon points="50,6 55,26 45,26" fill={c.fill} stroke={c.line} strokeWidth={3.5} strokeLinejoin="round" />
      <Polygon points="50,98 55,78 45,78" fill={c.fill} stroke={c.line} strokeWidth={3.5} strokeLinejoin="round" />
      <Polygon points="4,52 24,47 24,57" fill={c.fill} stroke={c.line} strokeWidth={3.5} strokeLinejoin="round" />
      {/* Needle */}
      <Polygon points="24,81 52.6,54.4 47.4,49.6" fill={c.line} />
      <Polygon points="80,20 52.6,54.4 47.4,49.6" fill={c.accent} stroke={c.line} strokeWidth={2.5} strokeLinejoin="round" />
      <Circle cx={50} cy={52} r={4.5} fill={tone === 'color' ? Colors.white : Colors.blue} stroke={c.line} strokeWidth={3} />
    </Svg>
  );
}

type LogoProps = {
  tone?: Tone;
  /** Height of the mark; the wordmark scales with it. */
  size?: number;
  layout?: 'inline' | 'stacked';
  tagline?: boolean;
};

/** Mark plus the Libre Caslon wordmark. */
export function Logo({ tone = 'color', size = 32, layout = 'inline', tagline = false }: LogoProps) {
  const color = tone === 'color' ? Colors.navy : Colors.white;
  const stacked = layout === 'stacked';
  return (
    <View style={stacked ? styles.stacked : styles.inline}>
      <LogoMark size={size} tone={tone} />
      <View style={stacked && styles.stackedText}>
        <Text
          style={[
            styles.wordmark,
            { color, fontSize: stacked ? size * 0.42 : size * 0.62, marginLeft: stacked ? 0 : size * 0.25 },
          ]}>
          COMPASS
        </Text>
        {tagline && (
          <Text style={[styles.tagline, { color, fontSize: stacked ? size * 0.13 : size * 0.22 }]}>
            TRAVEL ORGANIZER
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center' },
  stacked: { alignItems: 'center' },
  stackedText: { alignItems: 'center', marginTop: 12 },
  wordmark: { fontFamily: Fonts.wordmark, letterSpacing: 1 },
  tagline: { fontFamily: Fonts.medium, letterSpacing: 3, marginTop: 6, textAlign: 'center' },
});
