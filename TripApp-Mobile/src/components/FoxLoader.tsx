import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { spacing, typography, useAppTheme, type ThemeColors } from '../theme';
import { FoxMascot } from './FoxMascot';

type Props = {
  label?: string;
  size?: number;
  /** Fill the whole screen and center (use for app/screen-level loading). */
  fullScreen?: boolean;
};

/**
 * Running-fox loader for screen-level waits. Keep HummingbirdLoader for tiny
 * in-button spinners where a fox would be unreadable.
 */
export function FoxLoader({ label = 'Loading…', size = 120, fullScreen = false }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View
      style={[styles.wrap, fullScreen && styles.full]}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <FoxMascot pose="running" size={size} decorative />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    wrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xl },
    full: { flex: 1, backgroundColor: colors.canvas },
    label: { ...typography.caption, color: colors.muted, marginTop: spacing.sm },
  });
}
