import { memo } from 'react';
import { Image, View } from 'react-native';
import { orbAppearance, orbFamilies, orbPalette } from '@/core/map/orbAppearance';
import { dreamSealAtlas } from './dreamSealAtlas';

/** One cropped local texture per thumbnail keeps journal rows independent of GL. */
export const MoodSeal = memo(function MoodSeal({ dreamId, size = 36 }: { dreamId: string; size?: number }) {
  const shape = orbAppearance(dreamId);
  const row = orbFamilies.indexOf(shape.family);
  return (
    <View accessible={false} pointerEvents="none" style={{ width: size, height: size, flexShrink: 0,
      overflow: 'hidden', transform: [{ rotate: `${-shape.tilt}rad` }, { scaleX: shape.spread }, { scaleY: shape.stretch }] }}>
      <Image accessible={false} source={dreamSealAtlas} resizeMode="stretch" fadeDuration={0}
        style={{ position: 'absolute', width: size * orbPalette.length, height: size * orbFamilies.length,
          left: -size * shape.paletteIndex, top: -size * row }} />
    </View>
  );
});
