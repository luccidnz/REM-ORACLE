import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { orbAppearance } from '@/core/map/orbAppearance';

/** Static miniature of the mapped orb, suitable for recycled journal rows. */
export function MoodSeal({ dreamId, size = 36 }: { dreamId: string; size?: number }) {
  const { primary, glow, surface, tilt } = orbAppearance(dreamId);
  const diameter = size * 0.68;
  return (
    <View accessible={false} pointerEvents="none" style={[styles.orbit, {
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: primary + '18', borderColor: glow + '55',
    }]}>
      <LinearGradient colors={[glow, primary, '#17122A']} locations={[0, 0.42, 1]}
        start={{ x: 0.26, y: 0.06 }} end={{ x: 0.8, y: 0.94 }}
        style={{ width: diameter, height: diameter, borderRadius: surface === 'faceted' ? diameter * .32 : diameter / 2,
          overflow: 'hidden', transform: [{ rotate: `${tilt}rad` }] }}>
        {surface === 'cratered'
          ? [[.16,.33,.34],[.62,.21,.19],[.57,.70,.25]].map(([x,y,d], index) => (
            <View key={index} style={{ position: 'absolute', left: x! * diameter, top: y! * diameter,
              width: d! * diameter, height: d! * diameter, borderRadius: diameter,
              backgroundColor: '#16132670', borderColor: glow + '77', borderWidth: .7 }} />
          ))
          : surface === 'faceted'
            ? <View style={{ position: 'absolute', width: diameter * .68, height: diameter,
              left: diameter * .48, backgroundColor: '#18132955', borderLeftWidth: 1,
              borderColor: glow + 'AA', transform: [{ rotate: '32deg' }] }} />
            : [0.28, 0.6].map(top => <View key={top} style={{ position: 'absolute', left: -diameter * .2,
              top: diameter * top, width: diameter * 1.4, height: surface === 'banded' ? diameter * .13 : 1.5,
              backgroundColor: glow + (surface === 'banded' ? '88' : 'BC'),
              transform: [{ rotate: surface === 'banded' ? '-9deg' : top < .5 ? '-32deg' : '24deg' }] }} />)}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  orbit: { flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
