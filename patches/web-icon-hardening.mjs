import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
if (!root) throw new Error('Expected REM ORACLE source root');

const componentPath = path.join(root, 'src/components/ui/WebSafeIcon.tsx');
fs.mkdirSync(path.dirname(componentPath), { recursive: true });
fs.writeFileSync(componentPath, `import { Platform, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const WEB_GLYPHS: Partial<Record<IoniconName, string>> = {
  add: '+',
  'search-outline': '⌕',
  'close-circle': '×',
  'albums-outline': '◎',
  'eye-outline': '◉',
  'star-outline': '☆',
  star: '★',
  pin: '◆',
  'pin-outline': '◇',
  'chevron-forward': '›',
  'chevron-back': '‹',
  sparkles: '✦',
  'sparkles-outline': '✦',
  'time-outline': '◷',
  'git-compare-outline': '⇄',
  'lock-closed': '◆',
  'lock-closed-outline': '◇',
  'arrow-forward': '→',
  'settings-outline': '⚙',
  'shield-checkmark-outline': '◇',
  'cloud-offline-outline': '◌',
  'information-circle-outline': 'ⓘ',
  'business-outline': '⌂',
  close: '×',
  'calendar-outline': '▣',
  'mic-outline': '◉',
  mic: '●',
  stop: '■',
  'hardware-chip-outline': '◇',
  'phone-portrait-outline': '▯',
  'accessibility-outline': '◌',
  'volume-high-outline': '◖',
  'checkmark-circle': '●',
  'ellipse-outline': '○',
  'trash-outline': '×',
  'locate-outline': '◎',
  pause: 'Ⅱ',
  play: '▶',
  'warning-outline': '!',
  'map-outline': '◎',
  map: '◎',
  'moon-outline': '◐',
  moon: '◐',
  'person-circle-outline': '◉',
  'person-circle': '◉',
  'volume-medium': '◖',
  'volume-mute-outline': '◌',
  'bug-outline': '•',
  'planet-outline': '◎',
  'git-network-outline': '✧',
  'finger-print-outline': '◉',
};

export function WebSafeIcon({ name, size, color }: { name: IoniconName; size: number; color: string }) {
  if (Platform.OS !== 'web') {
    return <Ionicons name={name} size={size} color={color} />;
  }
  return (
    <Text
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{
        color,
        fontSize: Math.max(13, Math.round(size * 0.9)),
        lineHeight: size + 3,
        minWidth: size,
        textAlign: 'center',
        fontWeight: '700',
      }}
    >
      {WEB_GLYPHS[name] ?? '•'}
    </Text>
  );
}
`);

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.tsx$/.test(entry.name)) {
      let src = fs.readFileSync(full, 'utf8');
      if (!src.includes('<Ionicons ')) continue;
      src = src.replaceAll('<Ionicons ', '<WebSafeIcon ');
      if (!src.includes("from '@/components/ui/WebSafeIcon'")) {
        const ionImport = "import { Ionicons } from '@expo/vector-icons';";
        if (!src.includes(ionImport)) throw new Error('Ionicons import missing in ' + full);
        src = src.replace(ionImport, ionImport + "\nimport { WebSafeIcon } from '@/components/ui/WebSafeIcon';");
      }
      fs.writeFileSync(full, src);
    }
  }
}

walk(path.join(root, 'app'));

const journal = path.join(root, 'app/(tabs)/journal.tsx');
let journalSrc = fs.readFileSync(journal, 'utf8');
journalSrc = journalSrc.replace(
  "  emptyList: { flexGrow: 1, justifyContent: 'center' },",
  "  emptyList: { flexGrow: 1, justifyContent: 'center', paddingBottom: 110 },",
);
fs.writeFileSync(journal, journalSrc);

console.log('REM ORACLE global web icon hardening applied');
