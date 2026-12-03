import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { deleteItineraryStop, fetchItineraryStops, type ItineraryStop } from '../api/itinerary';
import { radii, shadows, spacing, typography, useAppTheme, type ThemeColors } from '../theme';

type Props = {
  /** Saved trip id (GUID). Itineraries only exist for saved trips. */
  savedTripId: string | null;
};

export function ItinerarySection({ savedTripId }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [stops, setStops] = useState<ItineraryStop[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!savedTripId) return;
    setLoading(true);
    setError(null);
    try {
      setStops(await fetchItineraryStops(savedTripId));
    } catch {
      setError("Couldn't load the itinerary.");
    } finally {
      setLoading(false);
    }
  }, [savedTripId]);

  useEffect(() => {
    void load();
  }, [load]);

  const days = useMemo(() => {
    const byDay = new Map<number, ItineraryStop[]>();
    for (const stop of stops) {
      const list = byDay.get(stop.dayIndex) ?? [];
      list.push(stop);
      byDay.set(stop.dayIndex, list);
    }
    return [...byDay.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([dayIndex, list]) => ({ dayIndex, stops: [...list].sort((a, b) => a.order - b.order) }));
  }, [stops]);

  const confirmRemove = (stop: ItineraryStop) => {
    if (!savedTripId) return;
    Alert.alert('Remove stop', `Remove "${stop.name}" from the itinerary?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteItineraryStop(savedTripId, stop.id);
            setStops((current) => current.filter((s) => s.id !== stop.id));
          } catch {
            Alert.alert('Could not remove stop', 'Please try again.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.card}>
      {!savedTripId ? (
        <Text style={styles.note}>Save this trip to build a day-by-day itinerary.</Text>
      ) : loading ? (
        <ActivityIndicator color={colors.brand} />
      ) : error ? (
        <View>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={() => void load()}>
            <Text style={styles.retry}>Retry</Text>
          </Pressable>
        </View>
      ) : days.length === 0 ? (
        <Text style={styles.note}>
          No stops yet. Stops added on the web planner for this saved trip will show up here.
        </Text>
      ) : (
        days.map((day) => (
          <View key={day.dayIndex} style={styles.day}>
            <Text style={styles.dayTitle}>Day {day.dayIndex + 1}</Text>
            {day.stops.map((stop) => (
              <View key={stop.id} style={styles.stopRow}>
                <View style={styles.stopText}>
                  <Text style={styles.stopName}>{stop.name}</Text>
                  <Text style={styles.stopMeta}>
                    {[stop.kind, stop.plannedStart && stop.plannedEnd ? `${stop.plannedStart}–${stop.plannedEnd}` : stop.plannedStart]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  {stop.notes ? <Text style={styles.stopNotes}>{stop.notes}</Text> : null}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${stop.name}`}
                  hitSlop={8}
                  onPress={() => confirmRemove(stop)}
                >
                  <Text style={styles.remove}>Remove</Text>
                </Pressable>
              </View>
            ))}
          </View>
        ))
      )}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.lineSoft,
      marginHorizontal: spacing.screenX,
      marginBottom: spacing.xxl,
      ...shadows.soft,
    },
    note: { ...typography.caption, color: colors.body, lineHeight: 20 },
    errorText: { ...typography.caption, color: colors.danger },
    retry: { ...typography.label, color: colors.brandStrong, marginTop: spacing.sm, textDecorationLine: 'underline' },
    day: { marginBottom: spacing.lg },
    dayTitle: { ...typography.label, color: colors.brandStrong, marginBottom: spacing.sm },
    stopRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: spacing.md,
      paddingVertical: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.lineSoft,
    },
    stopText: { flex: 1 },
    stopName: { ...typography.bodyStrong, color: colors.ink },
    stopMeta: { ...typography.caption, color: colors.muted, marginTop: 2 },
    stopNotes: { ...typography.caption, color: colors.body, marginTop: 4 },
    remove: { ...typography.caption, color: colors.danger, fontWeight: '700' },
  });
}
