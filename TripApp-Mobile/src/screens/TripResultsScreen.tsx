import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { searchTrips } from '../api/trips';
import { saveTrip } from '../api/savedTrips';
import { BudgetBreakdown } from '../components/BudgetBreakdown';
import { FoxLoader } from '../components/FoxLoader';
import { FoxState } from '../components/FoxState';
import { ItinerarySection } from '../components/ItinerarySection';
import { RouteMap } from '../components/RouteMap';
import { fontFamilies, radii, spacing, useAppTheme, type ThemeColors } from '../theme';
import type { FlightOption, RouteOption, TripSearchResult } from '../types/trip';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'TripResults'>;

function fmtDate(value?: string) {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function formatDuration(minutes?: number | null) {
  if (minutes == null) return 'Duration unavailable';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs <= 0) return `${mins} min`;
  if (mins === 0) return `${hrs} h`;
  return `${hrs} h ${mins} min`;
}

function routeIcon(type: string): keyof typeof Ionicons.glyphMap {
  const t = type.toLowerCase();
  if (t.includes('flight') || t.includes('air')) return 'airplane';
  if (t.includes('bus')) return 'bus';
  if (t.includes('train') || t.includes('rail')) return 'train';
  if (t.includes('car') || t.includes('drive')) return 'car';
  return 'navigate';
}

export function TripResultsScreen({ navigation, route }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const params = route.params;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TripSearchResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedTripId, setSavedTripId] = useState<string | undefined>(params?.savedTripId);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'recommended' | 'fastest' | 'cheapest'>('recommended');

  const destinationName = params?.destinationName ?? params?.title ?? 'Destination';
  const destinationCountry = params?.destinationCountry ?? params?.country ?? '';
  const originLabel = params?.originLabel ?? 'Kathmandu, Nepal';
  const from = params?.from;
  const to = params?.to;
  const travelers = params?.travelers ?? 1;
  const budget = params?.budget;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (params?.destinationLat == null || params?.destinationLng == null) {
        setError('Missing destination coordinates. Please search again from Home.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await searchTrips(
          { latitude: params.originLat ?? 27.7172, longitude: params.originLng ?? 85.324, label: originLabel },
          { latitude: params.destinationLat, longitude: params.destinationLng, name: destinationName },
        );
        if (cancelled) return;
        setResult(data);
        const firstAvailable = data.routes.findIndex((r) => r.available);
        setSelectedRouteIndex(firstAvailable >= 0 ? firstAvailable : 0);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load trip results.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [destinationName, originLabel, params?.destinationLat, params?.destinationLng, params?.originLat, params?.originLng]);

  const sortedRoutes = useMemo(() => {
    const routes = (result?.routes ?? []).map((r, i) => ({ r, i }));
    if (sortBy === 'fastest') routes.sort((a, b) => (a.r.durationMinutes ?? Number.MAX_SAFE_INTEGER) - (b.r.durationMinutes ?? Number.MAX_SAFE_INTEGER));
    if (sortBy === 'cheapest') routes.sort((a, b) => (a.r.estimatedPrice ?? Number.MAX_SAFE_INTEGER) - (b.r.estimatedPrice ?? Number.MAX_SAFE_INTEGER));
    return routes;
  }, [result?.routes, sortBy]);

  const recommendedIndex = useMemo(() => {
    const routes = result?.routes ?? [];
    let best = -1;
    let bestScore = Number.POSITIVE_INFINITY;
    routes.forEach((r, i) => {
      if (!r.available) return;
      const dur = r.durationMinutes ?? 999999;
      const price = r.estimatedPrice ?? 999999;
      const score = dur * 0.7 + price * 2; // simple balance
      if (score < bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0) return best;
    return routes.findIndex((r) => r.available);
  }, [result?.routes]);

  const selectedRoute: RouteOption | undefined = result?.routes[selectedRouteIndex];
  const flight: FlightOption | null | undefined = result?.flight;

  const mapOrigin = useMemo(
    () => ({ latitude: params?.originLat ?? 27.7172, longitude: params?.originLng ?? 85.324, label: originLabel }),
    [params?.originLat, params?.originLng, originLabel],
  );
  const mapDestination = useMemo(
    () => ({ latitude: params?.destinationLat ?? 28.2096, longitude: params?.destinationLng ?? 83.9856, label: destinationName }),
    [params?.destinationLat, params?.destinationLng, destinationName],
  );

  const onSave = async () => {
    if (!params?.destinationLat || !params?.destinationLng) {
      Alert.alert('Cannot save trip', 'Missing destination details.');
      return;
    }
    setSaving(true);
    try {
      const saved = await saveTrip({
        title: destinationName,
        country: destinationCountry,
        from,
        to,
        travelers,
        budget,
        url: params?.url ?? `trip://${destinationName}`,
        originLabel,
        destinationName,
        destinationCountry,
        originLat: params?.originLat,
        originLng: params?.originLng,
        destinationLat: params.destinationLat,
        destinationLng: params.destinationLng,
      });
      setSavedTripId(saved.id);
      Alert.alert('Saved', 'Trip saved to your account. You can now plan budget and itinerary.');
    } catch (err) {
      Alert.alert('Could not save trip', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.headerSafe}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Back">
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>TRIP RESULTS</Text>
            <Text style={styles.headerTitle} numberOfLines={1}>{originLabel.split(',')[0]} to {destinationName}</Text>
            <Text style={styles.headerMeta}>{[fmtDate(from) && fmtDate(to) ? `${fmtDate(from)}–${fmtDate(to)}` : null, travelers ? `${travelers} traveler${travelers === 1 ? '' : 's'}` : null].filter(Boolean).join(' · ') || 'Plan your route'}</Text>
          </View>
          <Pressable onPress={onSave} disabled={saving || !!savedTripId} style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel={savedTripId ? 'Trip saved' : 'Save trip'}>
            <Ionicons name={saving ? 'hourglass-outline' : savedTripId ? 'bookmark' : 'bookmark-outline'} size={20} color={colors.brand} />
          </Pressable>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? <FoxLoader label="Finding the best routes..." /> : null}
        {!loading && error ? <FoxState pose="sleeping" title="Couldn't load routes" message={error} actionLabel="Go back" onAction={() => navigation.goBack()} /> : null}

        {!loading && !error && result ? (
          <>
            <View style={styles.mapCard}>
              <RouteMap
                routes={result.routes}
                selectedIndex={selectedRouteIndex}
                onSelect={setSelectedRouteIndex}
                origin={mapOrigin}
                destination={mapDestination}
              />
              <View style={styles.mapOverlay} pointerEvents="none">
                <Text style={styles.mapOverlayTitle}>{originLabel.split(',')[0]} → {destinationName}</Text>
                <Text style={styles.mapOverlayMeta}>{selectedRoute ? `${selectedRoute.name} · ${formatDuration(selectedRoute.durationMinutes)}` : 'Choose a route'}</Text>
              </View>
            </View>

            <View style={styles.chipsRow}>
              {(['recommended', 'fastest', 'cheapest'] as const).map((key) => {
                const active = sortBy === key;
                const label = key === 'recommended' ? 'Recommended' : key === 'fastest' ? 'Fastest' : 'Cheapest';
                return (
                  <Pressable key={key} onPress={() => setSortBy(key)} style={[styles.chip, active ? styles.chipActive : styles.chipIdle]}>
                    <Text style={[styles.chipText, active ? styles.chipTextActive : styles.chipTextIdle]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ gap: 12 }}>
              {sortedRoutes.map(({ r, i }) => {
                const selected = i === selectedRouteIndex;
                const isBest = i === recommendedIndex && r.available;
                return (
                  <Pressable key={`${r.type}-${r.name}-${i}`} onPress={() => r.available && setSelectedRouteIndex(i)} style={[styles.routeCard, selected ? styles.routeCardSelected : styles.routeCardIdle, !r.available && { opacity: 0.65 }]}>
                    <View style={styles.routeTop}>
                      <View style={styles.routeTitleRow}>
                        <Ionicons name={routeIcon(r.type)} size={20} color={selected ? colors.brand : colors.muted} />
                        <Text style={styles.routeName}>{r.name || r.type}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                        {isBest ? <Text style={styles.bestBadge}>BEST OVERALL</Text> : null}
                        {selected ? <Text style={styles.selectedBadge}>SELECTED</Text> : null}
                        {!r.available ? <Text style={styles.unavailableBadge}>Unavailable</Text> : null}
                      </View>
                    </View>
                    <Text style={styles.routeMeta}>
                      {[
                        formatDuration(r.durationMinutes),
                        r.distanceKm != null ? `${Math.round(r.distanceKm)} km` : null,
                        r.estimatedPrice != null ? `about $${Math.round(r.estimatedPrice)}` : 'Price unavailable',
                        r.provider ?? null,
                      ].filter(Boolean).join(' · ')}
                    </Text>
                    {r.message ? <Text style={styles.routeMessage}>{r.message}</Text> : null}
                  </Pressable>
                );
              })}
            </View>

            {flight ? (
              <View style={styles.infoCard}>
                <View style={styles.routeTitleRow}>
                  <Ionicons name="airplane" size={20} color={colors.brand} />
                  <Text style={styles.routeName}>Flight option</Text>
                </View>
                <Text style={styles.routeMeta}>
                  {flight.available
                    ? [flight.airline, formatDuration(flight.durationMinutes ?? flight.duration), flight.estimatedPrice != null ? `about $${Math.round(flight.estimatedPrice)}` : null].filter(Boolean).join(' · ') || 'Flight details available'
                    : (flight.message || 'No flight option available for this route.')}
                </Text>
              </View>
            ) : null}

            {savedTripId ? <BudgetBreakdown tripId={savedTripId} /> : (
              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>Save this trip to plan your budget</Text>
                <Text style={styles.routeMeta}>Save the trip to track spending by category and build an itinerary.</Text>
              </View>
            )}

            <ItinerarySection savedTripId={savedTripId ?? null} />

            <Pressable
              style={({ pressed }) => [styles.secondaryCta, pressed && { opacity: 0.9 }]}
              onPress={() =>
                navigation.navigate('Main', {
                  screen: 'Stays',
                  params: {
                    destinationName,
                    destinationCountry,
                    latitude: params?.destinationLat,
                    longitude: params?.destinationLng,
                    from,
                    to,
                    travelers,
                  },
                } as never)
              }
            >
              <Text style={styles.secondaryCtaText}>Browse stays in {destinationName}</Text>
              <Ionicons name="arrow-forward" size={18} color={colors.brand} />
            </Pressable>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    headerSafe: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: 'rgba(188,201,197,0.6)' },
    header: { paddingHorizontal: spacing.screenX, paddingTop: 8, paddingBottom: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F5F2', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
    eyebrow: { color: colors.brand, fontSize: 11, fontFamily: fontFamilies.label, letterSpacing: 0.8, marginBottom: 2 },
    headerTitle: { color: colors.ink, fontSize: 20, lineHeight: 28, fontFamily: fontFamilies.headline },
    headerMeta: { color: colors.muted, fontSize: 13, lineHeight: 18, fontFamily: fontFamilies.body, marginTop: 2 },
    saveBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0F5F2', marginTop: 2 },
    content: { padding: spacing.screenX, gap: 16, paddingBottom: 32 },
    mapCard: { borderRadius: radii.xl, overflow: 'hidden', backgroundColor: colors.navy, minHeight: 210, borderWidth: 1, borderColor: 'rgba(188,201,197,0.3)' },
    mapOverlay: { position: 'absolute', top: 12, left: 12, backgroundColor: 'rgba(255,255,255,0.95)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
    mapOverlayTitle: { color: colors.ink, fontSize: 13, fontFamily: fontFamilies.label },
    mapOverlayMeta: { color: colors.muted, fontSize: 12, fontFamily: fontFamilies.body, marginTop: 2 },
    chipsRow: { flexDirection: 'row', gap: 8 },
    chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
    chipActive: { backgroundColor: colors.brand },
    chipIdle: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
    chipText: { fontSize: 13, fontFamily: fontFamilies.label },
    chipTextActive: { color: '#FFFFFF' },
    chipTextIdle: { color: colors.body },
    routeCard: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: 16, gap: 6, shadowColor: '#0C1B33', shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
    routeCardSelected: { borderWidth: 2, borderColor: colors.brand },
    routeCardIdle: { borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)' },
    routeTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    routeTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
    routeName: { color: colors.ink, fontSize: 16, fontFamily: fontFamilies.title, flexShrink: 1 },
    bestBadge: { color: '#934700', fontSize: 10, fontFamily: fontFamilies.label, letterSpacing: 0.5, backgroundColor: 'rgba(242,138,60,0.15)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: 'hidden' },
    selectedBadge: { color: colors.brand, fontSize: 10, fontFamily: fontFamilies.label, letterSpacing: 0.5, backgroundColor: 'rgba(0,104,93,0.10)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: 'hidden' },
    unavailableBadge: { color: colors.muted, fontSize: 10, fontFamily: fontFamilies.label, backgroundColor: '#F0F5F2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: 'hidden' },
    routeMeta: { color: colors.muted, fontSize: 13, lineHeight: 18, fontFamily: fontFamilies.body },
    routeMessage: { color: colors.body, fontSize: 12, lineHeight: 18, fontFamily: fontFamilies.body },
    infoCard: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: 16, gap: 8, borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)' },
    infoTitle: { color: colors.ink, fontSize: 16, fontFamily: fontFamilies.title },
    secondaryCta: { minHeight: 52, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
    secondaryCtaText: { color: colors.brand, fontSize: 15, fontFamily: fontFamilies.label },
  });
}
