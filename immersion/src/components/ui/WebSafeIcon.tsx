import { Platform, Text, type ColorValue } from 'react-native';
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

export function WebSafeIcon({ name, size, color }: { name: IoniconName; size: number; color: ColorValue }) {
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
