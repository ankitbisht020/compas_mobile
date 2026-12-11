import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';

/**
 * Flat mountain illustrations used as trip imagery until real photos come from the API.
 * Each palette matches one of the cards in the Traveller app designs.
 */
export type ArtPalette = 'sky' | 'peach' | 'snow' | 'forest' | 'meadow' | 'lilac';

const PALETTES: Record<
  ArtPalette,
  { sky: string; far: string; mid: string; near: string; sun?: string; peak?: boolean; trees?: string }
> = {
  sky: { sky: '#BFE0FF', far: '#93B8EA', mid: '#5F8FD8', near: '#1E3A5F', sun: '#FFFFFF', peak: true, trees: '#14263D' },
  peach: { sky: '#FFD9B5', far: '#F2A77C', mid: '#D9876A', near: '#4B2D4A', sun: '#FF8A3D' },
  snow: { sky: '#DCE6FF', far: '#C3D3F7', mid: '#FFFFFF', near: '#2E3F6B' },
  forest: { sky: '#CDEEDF', far: '#93D3B4', mid: '#5DAE88', near: '#1C5A40', trees: '#123D2B' },
  meadow: { sky: '#FFE8BE', far: '#9CC27A', mid: '#6E9F52', near: '#2F5E33', sun: '#FFA826' },
  lilac: { sky: '#E5DEFF', far: '#BFB0EE', mid: '#9886D9', near: '#3E2F6B' },
};

type Props = {
  palette: ArtPalette;
  style?: StyleProp<ViewStyle>;
  /** Wide hero crop: keeps the sun clear of overlaid header buttons. */
  hero?: boolean;
};

export function MountainArt({ palette, style, hero }: Props) {
  const p = PALETTES[palette];
  return (
    <View style={[styles.wrap, { backgroundColor: p.sky }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        <Rect x={0} y={0} width={100} height={100} fill={p.sky} />
        {p.sun && <Circle cx={hero ? 60 : 74} cy={hero ? 38 : 26} r={hero ? 7 : 10} fill={p.sun} />}
        <Polygon points="0,62 26,34 46,54 64,30 100,62 100,100 0,100" fill={p.far} />
        {p.peak && <Polygon points="58,36 64,30 70,36 66,34 64,37 61,34" fill="#FFFFFF" />}
        {palette === 'snow' ? (
          <Path d="M0 54 L44 30 L60 70 L100 56 L100 100 L0 100 Z" fill={p.mid} />
        ) : (
          <Polygon points="0,74 22,58 40,72 62,52 100,76 100,100 0,100" fill={p.mid} />
        )}
        <Polygon points="0,84 30,70 52,82 76,68 100,80 100,100 0,100" fill={p.near} />
        {p.trees && (
          <>
            <Polygon points="12,88 17,74 22,88" fill={p.trees} />
            <Polygon points="76,88 81,72 86,88" fill={p.trees} />
          </>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
});
