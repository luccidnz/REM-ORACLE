import { Image, StyleSheet, Text, View } from 'react-native';
import { colours, spacing, typography } from '@/theme/tokens';
import { OracleButton } from './OracleButton';

export function EmptyState({ title, body, action, onAction }: { title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.orb}><Image accessible={false} source={require('../../../assets/branding/seal.png')} style={styles.seal} /></View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {action && onAction ? <OracleButton label={action} onPress={onAction} style={styles.button} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 30, width: '100%', maxWidth: 500, alignSelf: 'center' },
  orb: { width: 96, height: 96, borderRadius: 48, borderWidth: 1, borderColor: '#584769', backgroundColor: '#171727', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  seal: { width: 74, height: 74 },
  title: { ...typography.h2, color: colours.text, textAlign: 'center' },
  body: { ...typography.body, color: colours.textMuted, textAlign: 'center', marginTop: spacing.sm },
  button: { marginTop: spacing.lg, width: '100%' },
});
