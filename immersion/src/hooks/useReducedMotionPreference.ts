import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useSettingsStore } from '@/stores/useSettingsStore';

/** The vault preference can reduce motion further than the operating system. */
export function useReducedMotionPreference() {
  const local = useSettingsStore((settings) => settings.reduceMotion);
  const [system, setSystem] = useState(false);
  useEffect(() => {
    let current = true;
    const update = (value: boolean) => { if (current) setSystem(value); };
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    void AccessibilityInfo.isReduceMotionEnabled().then(update).catch(() => undefined);
    return () => { current = false; listener?.remove(); };
  }, []);
  return local || system;
}
