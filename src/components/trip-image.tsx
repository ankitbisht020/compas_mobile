import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { MountainArt, type ArtPalette } from '@/components/mountain-art';
import { mediaUrl } from '@/lib/media';

type Props = {
  /** Photo link from the API; without one the trip's illustration is shown. */
  url?: string;
  palette: ArtPalette;
  style?: StyleProp<ViewStyle>;
  hero?: boolean;
};

/**
 * A trip photo. The illustration sits underneath, so it shows while the photo loads, if the
 * photo can't be loaded, and for trips that have no photos yet.
 */
export function TripImage({ url, palette, style, hero }: Props) {
  const uri = mediaUrl(url);
  return (
    <View style={[styles.wrap, style]}>
      <MountainArt palette={palette} style={StyleSheet.absoluteFill} hero={hero} />
      {uri && (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          cachePolicy="memory-disk"
          accessibilityIgnoresInvertColors
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
});
