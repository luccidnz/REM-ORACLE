import { Tabs } from 'expo-router';
import { useState } from 'react';
import { ImmersiveMapContext } from '@/components/map/ImmersiveMapContext';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { colours, typography } from '@/theme/tokens';

const icons = {
  map: ['map-outline', 'map'] as const,
  journal: ['moon-outline', 'moon'] as const,
  insights: ['sparkles-outline', 'sparkles'] as const,
  profile: ['person-circle-outline', 'person-circle'] as const,
};

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  const [immersive,setImmersive]=useState(false);
  const inset = Math.max(8, bottom);
  const {width,height,fontScale}=useWindowDimensions();
  const compactTabs=fontScale<=1.2;
  const landscape=width>height&&(height<560||width>=860);
  const portraitHeight=Math.max(60,Math.ceil(36+14*Math.max(1,fontScale)+8));
  return (
    <ImmersiveMapContext.Provider value={setImmersive}>
    <Tabs screenOptions={{
      headerShown: false,
      sceneStyle: { backgroundColor: colours.void },
      tabBarStyle: [styles.tab, { height: (landscape&&compactTabs?44:portraitHeight) + inset, paddingTop:landscape&&compactTabs?0:4, paddingBottom: inset }],
      tabBarLabelPosition:landscape&&compactTabs?'beside-icon':'below-icon',
      tabBarActiveTintColor: colours.text,
      tabBarInactiveTintColor: colours.textFaint,
      tabBarLabelStyle: styles.label,
      tabBarHideOnKeyboard: true,
    }}>
      {Object.entries(icons).map(([name, pair]) => (
        <Tabs.Screen key={name} name={name} options={{
          title: name[0]!.toUpperCase() + name.slice(1),
          tabBarLabel: ({color,children}) => <Text testID={'main-tab-label-'+name} style={[styles.label,{color}]}>{children}</Text>,
          ...(name==='map'?(immersive?{tabBarStyle:{display:'none' as const}}:compactTabs?{tabBarStyle:[styles.tab,{height:(landscape?44:56)+inset,paddingTop:landscape?0:3,paddingBottom:inset}],tabBarLabelPosition:landscape?'beside-icon' as const:'below-icon' as const}:{}):{}),
          tabBarIcon: ({ focused, color, size }) => (
            <View style={[styles.icon,(name==='map'||landscape)&&compactTabs&&styles.compactIcon, focused && styles.selected]}>
              <WebSafeIcon name={focused ? pair[1] : pair[0]} color={focused ? colours.cyan : color} size={size - 1} />
            </View>
          ),
        }} />
      ))}
    </Tabs>
    </ImmersiveMapContext.Provider>
  );
}

const styles = StyleSheet.create({
  tab: { paddingTop: 4, backgroundColor: '#0E101F', borderTopColor: colours.borderStrong, borderTopWidth: 1 },
  icon: { alignItems: 'center', justifyContent: 'center', width: 44, height: 27, borderRadius: 15 },
  compactIcon:{height:23},
  selected: { backgroundColor: '#20303F' },
  label: { ...typography.caption, fontSize: 11, lineHeight:14, letterSpacing: 0.3, textAlign:'center' },
});
