import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radii, shadows, spacing, typography, useAppTheme, type ThemeColors } from '../theme';
import { FoxMascot, type FoxPose } from './FoxMascot';

type Props = {
  /** sleeping = empty or offline, idle = welcome, running = busy. */
  pose?: FoxPose;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Drop the card chrome when the parent already provides a surface. */
  plain?: boolean;
};

/** Mascot-led empty, error and offline state. */
export function FoxState({ pose = 'sleeping', title, message, actionLabel, onAction, plain = false }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={[styles.wrap, !plain && styles.card]}>
      <FoxMascot pose={pose} size={pose === 'idle' ? 96 : 132} decorative />
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    wrap: { alignItems: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.xl },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.lineSoft,
      marginHorizontal: spacing.screenX,
      marginBottom: spacing.md,
      ...shadows.soft,
    },
    title: { ...typography.bodyStrong, fontSize: 17, color: colors.ink, marginTop: spacing.md, textAlign: 'center' },
    message: { ...typography.caption, color: colors.body, marginTop: spacing.xs, textAlign: 'center', lineHeight: 20, maxWidth: 280 },
    action: {
      marginTop: spacing.lg,
      minHeight: 44,
      paddingHorizontal: spacing.xl,
      borderRadius: radii.md,
      backgroundColor: colors.brand,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionPressed: { backgroundColor: colors.brandStrong },
    actionText: { ...typography.label, color: colors.onBrand },
  });
}
