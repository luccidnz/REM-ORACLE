import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
if (!root) throw new Error('Expected REM ORACLE source root');

function edit(rel, edits) {
  const file = path.join(root, rel);
  let src = fs.readFileSync(file, 'utf8');
  for (const [from, to, label] of edits) {
    if (!src.includes(from)) throw new Error(\`web mobile polish: missing \${label} in \${rel}\`);
    src = src.replace(from, to);
  }
  fs.writeFileSync(file, src);
}

edit('app/onboarding.tsx', [
  [
    "];\\n\\nexport default function OnboardingScreen()",
    \`];

const WEB_PAGE_GLYPHS: Partial<Record<keyof typeof Ionicons.glyphMap, string>> = {
  'shield-checkmark-outline': '◇',
  'sparkles-outline': '✦',
  'planet-outline': '◎',
};

function OnboardingGlyph({ name }: { name: keyof typeof Ionicons.glyphMap }) {
  if (Platform.OS === 'web') {
    return <Text style={styles.webGlyph}>{WEB_PAGE_GLYPHS[name] ?? '✦'}</Text>;
  }
  return <Ionicons name={name} size={58} color={colours.violetBright} />;
}

export default function OnboardingScreen()\`,
    'onboarding web glyph helper',
  ],
  [
    "<View style={styles.iconShell}><Ionicons name={page.icon} size={72} color={colours.violetBright} /></View>",
    "<View style={styles.iconShell}><OnboardingGlyph name={page.icon} /></View>",
    'onboarding icon renderer',
  ],
  [
    "  root: { flex: 1, paddingHorizontal: 24, paddingTop: 56, paddingBottom: 34 },",
    "  root: { flex: 1, paddingHorizontal: 24, paddingTop: 42, paddingBottom: 24 },",
    'onboarding root spacing',
  ],
  [
    "  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },",
    "  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 30 },",
    'onboarding top row',
  ],
  [
    "  content: { flex: 1, justifyContent: 'center', alignItems: 'center' },",
    "  content: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 14 },",
    'onboarding content spacing',
  ],
  [
    "  brandShell: { width: 224, height: 224, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },",
    "  brandShell: { width: 188, height: 188, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },",
    'onboarding brand shell',
  ],
  [
    "  brandImage: { width: 224, height: 224 },",
    "  brandImage: { width: 188, height: 188 },",
    'onboarding brand image',
  ],
  [
    "  iconShell: { width: 156, height: 156, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(157,92,255,0.12)', borderWidth: 1, borderColor: colours.borderStrong, marginBottom: spacing.xl },",
    "  iconShell: { width: 118, height: 118, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(157,92,255,0.10)', borderWidth: 1, borderColor: colours.borderStrong, marginBottom: 22 },\\n  webGlyph: { color: colours.violetBright, fontSize: 58, lineHeight: 64, fontWeight: '700', textAlign: 'center' },",
    'onboarding icon shell',
  ],
  [
    "  title: { ...typography.display, fontSize: 38, color: colours.text, textAlign: 'center' },",
    "  title: { ...typography.display, fontSize: 34, lineHeight: 40, color: colours.text, textAlign: 'center' },",
    'onboarding title',
  ],
  [
    "  body: { ...typography.body, fontSize: 17, lineHeight: 27, color: colours.textMuted, textAlign: 'center', marginTop: spacing.lg },",
    "  body: { ...typography.body, fontSize: 16, lineHeight: 24, color: colours.textMuted, textAlign: 'center', marginTop: 14 },",
    'onboarding body',
  ],
  [
    "  dots: { flexDirection: 'row', gap: 8, marginTop: spacing.xl },",
    "  dots: { flexDirection: 'row', gap: 8, marginTop: 18 },",
    'onboarding dots',
  ],
  [
    "  note: { ...typography.caption, color: colours.textFaint, textAlign: 'center', marginTop: spacing.md },",
    "  note: { ...typography.caption, color: colours.textFaint, textAlign: 'center', marginTop: 10, lineHeight: 18 },",
    'onboarding note',
  ],
]);

edit('app/(tabs)/map.tsx', [
  [
    "import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';",
    "import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';",
    'map Platform import',
  ],
  [
    \`const WINDOWS = [
  { label: 'All', value: null },
  { label: '30D', value: 30 },
  { label: '90D', value: 90 },
  { label: '1Y', value: 365 },
] as const;\`,
    \`const WINDOWS = [
  { label: 'All', value: null },
  { label: '30D', value: 30 },
  { label: '90D', value: 90 },
  { label: '1Y', value: 365 },
] as const;

const WEB_ICON_GLYPHS: Partial<Record<keyof typeof Ionicons.glyphMap, string>> = {
  'bug-outline': '•',
  'volume-medium': '◖',
  'volume-mute-outline': '◌',
  add: '+',
  'planet-outline': '◎',
  'git-network-outline': '✧',
  'time-outline': '◷',
  'lock-closed-outline': '◇',
  sparkles: '✦',
  close: '×',
  'arrow-forward': '→',
  'finger-print-outline': '◉',
};

function MapIcon({ name, size, color }: { name: keyof typeof Ionicons.glyphMap; size: number; color: string }) {
  if (Platform.OS === 'web') {
    return <Text style={{ color, fontSize: Math.max(13, size * 0.92), lineHeight: size + 2, fontWeight: '700', textAlign: 'center' }}>{WEB_ICON_GLYPHS[name] ?? '•'}</Text>;
  }
  return <Ionicons name={name} size={size} color={color} />;
}\`,
    'map web icon helper',
  ],
  ['<Ionicons name="bug-outline" size={20} color={diagnosticsOpen ? colours.amber : colours.textMuted} />', '<MapIcon name="bug-outline" size={20} color={diagnosticsOpen ? colours.amber : colours.textMuted} />', 'map diagnostics icon'],
  ["<Ionicons name={soundEnabled ? 'volume-medium' : 'volume-mute-outline'} size={21} color={soundEnabled ? colours.cyan : colours.textMuted} />", "<MapIcon name={soundEnabled ? 'volume-medium' : 'volume-mute-outline'} size={21} color={soundEnabled ? colours.cyan : colours.textMuted} />", 'map sound icon'],
  ['<Ionicons name="add" size={34} color={colours.white} />', '<MapIcon name="add" size={34} color={colours.white} />', 'map add icon'],
  ["<Ionicons name={locked ? 'lock-closed-outline' : entry.icon} size={15} color={active ? colours.violetBright : colours.textMuted} />", "<MapIcon name={locked ? 'lock-closed-outline' : entry.icon} size={15} color={active ? colours.violetBright : colours.textMuted} />", 'map mode icon'],
  ['<Ionicons name="sparkles" size={15} color={colours.amber} />', '<MapIcon name="sparkles" size={15} color={colours.amber} />', 'map sparkles icon'],
  ['<Ionicons name="close" size={18} color={colours.textMuted} />', '<MapIcon name="close" size={18} color={colours.textMuted} />', 'map close icon'],
  ['<Ionicons name="arrow-forward" size={20} color={colours.white} />', '<MapIcon name="arrow-forward" size={20} color={colours.white} />', 'map forward icon'],
  ['<Ionicons name="finger-print-outline" size={16} color={colours.textMuted} />', '<MapIcon name="finger-print-outline" size={16} color={colours.textMuted} />', 'map hint icon'],
  ["  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 22, paddingTop: 12 },", "  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 18, paddingTop: 10, minHeight: 92 },", 'map header'],
  ["  headerCopy: { flex: 1, paddingRight: 12 },", "  headerCopy: { flex: 1, minWidth: 0, paddingRight: 8, paddingTop: 2 },", 'map header copy'],
  ["  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },", "  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },", 'map header actions'],
  ["  title: { ...typography.h1, color: colours.text, textShadowColor: '#000', textShadowRadius: 18 },", "  title: { ...typography.h1, fontSize: 30, lineHeight: 34, color: colours.text, textShadowColor: '#000', textShadowRadius: 18 },", 'map title'],
  ["  subtitle: { ...typography.caption, color: colours.textMuted, marginTop: 4 },", "  subtitle: { ...typography.caption, color: colours.textMuted, marginTop: 3, maxWidth: 170, lineHeight: 16 },", 'map subtitle'],
  ["  sound: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,8,22,0.78)', borderWidth: 1, borderColor: colours.border },", "  sound: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,8,22,0.78)', borderWidth: 1, borderColor: colours.border },", 'map small action'],
  ["  add: { width: 58, height: 58, borderRadius: 29, backgroundColor: colours.violet, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', ...shadows.glow },", "  add: { width: 48, height: 48, borderRadius: 24, backgroundColor: colours.violet, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', ...shadows.glow },", 'map add action'],
  ["  diagnostics: { position: 'absolute', top: 92, right: 18, zIndex: 20, width: 250, padding: 12, borderRadius: radius.md, backgroundColor: 'rgba(4,4,14,0.94)', borderWidth: 1, borderColor: colours.borderStrong },", "  diagnostics: { position: 'absolute', top: 154, right: 18, zIndex: 20, width: 250, padding: 12, borderRadius: radius.md, backgroundColor: 'rgba(4,4,14,0.94)', borderWidth: 1, borderColor: colours.borderStrong },", 'map diagnostics position'],
  ["  modeScroller: { position: 'absolute', left: 0, right: 0, top: 90, maxHeight: 48 },", "  modeScroller: { position: 'absolute', left: 0, right: 0, top: 104, maxHeight: 46 },", 'map mode scroller'],
  ["  modeRow: { paddingHorizontal: 20, gap: 8, alignItems: 'center' },", "  modeRow: { paddingHorizontal: 18, gap: 7, alignItems: 'center' },", 'map mode row'],
  ["  mode: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 37, paddingHorizontal: 13, borderRadius: radius.pill, backgroundColor: 'rgba(5,5,15,0.76)', borderWidth: 1, borderColor: colours.border },", "  mode: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: 'rgba(5,5,15,0.76)', borderWidth: 1, borderColor: colours.border },", 'map mode pill'],
  ["  windowRow: { position: 'absolute', top: 138, left: 20, flexDirection: 'row', gap: 6, padding: 5, borderRadius: radius.pill, backgroundColor: 'rgba(5,5,15,0.76)', borderWidth: 1, borderColor: colours.border },", "  windowRow: { position: 'absolute', top: 151, left: 18, flexDirection: 'row', gap: 6, padding: 5, borderRadius: radius.pill, backgroundColor: 'rgba(5,5,15,0.76)', borderWidth: 1, borderColor: colours.border },", 'map window row'],
]);

edit('app/(tabs)/_layout.tsx', [
  [
    "import { StyleSheet } from 'react-native';",
    "import { Platform, StyleSheet, Text } from 'react-native';",
    'tabs Platform import',
  ],
  [
    \`const icons = {
  map: ['map-outline', 'map'] as const,
  journal: ['moon-outline', 'moon'] as const,
  insights: ['sparkles-outline', 'sparkles'] as const,
  profile: ['person-circle-outline', 'person-circle'] as const,
};\`,
    \`const icons = {
  map: ['map-outline', 'map'] as const,
  journal: ['moon-outline', 'moon'] as const,
  insights: ['sparkles-outline', 'sparkles'] as const,
  profile: ['person-circle-outline', 'person-circle'] as const,
};

const webGlyphs: Record<keyof typeof icons, string> = {
  map: '◎',
  journal: '◐',
  insights: '✦',
  profile: '◉',
};\`,
    'tabs web glyphs',
  ],
  [
    "tabBarIcon: ({ focused, color, size }) => <Ionicons name={focused ? pair[1] : pair[0]} color={color} size={size + 1} />,",
    "tabBarIcon: ({ focused, color, size }) => Platform.OS === 'web' ? <Text style={{ color, fontSize: size, lineHeight: size + 3, fontWeight: focused ? '700' : '500' }}>{webGlyphs[name as keyof typeof icons]}</Text> : <Ionicons name={focused ? pair[1] : pair[0]} color={color} size={size + 1} />,",
    'tabs web-safe icons',
  ],
]);

console.log('REM ORACLE web mobile polish applied');
