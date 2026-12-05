import { useCallback, useMemo, useState } from 'react';
import { Alert, ImageBackground, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { deleteSavedTrip, fetchSavedTrips, type SavedTrip } from '../api/savedTrips';
import { FoxLoader } from '../components/FoxLoader';
import { FoxState } from '../components/FoxState';
import FoxMascot from '../components/FoxMascot';
import { fontFamilies, radii, spacing, useAppTheme, type ThemeColors } from '../theme';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';

type Nav = CompositeNavigationProp<BottomTabNavigationProp<MainTabParamList, 'SavedTrips'>, NativeStackNavigationProp<RootStackParamList>>;

const COVERS = [
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80',
];

function formatDateRange(from?: string, to?: string) {
  if (!from && !to) return 'Dates not set';
  const fmt = (value?: string) => {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  };
  const a = fmt(from);
  const b = fmt(to);
  if (a && b) return `${a}–${b}`;
  return a || b || 'Dates not set';
}

export function SavedTripsScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const [trips, setTrips] = useState<SavedTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await fetchSavedTrips();
      setTrips(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load saved trips.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(true); }, [load]));

  const onDelete = (trip: SavedTrip) => {
    Alert.alert('Remove saved trip', `Remove "${trip.title}" from saved trips?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        try {
          await deleteSavedTrip(trip.id);
          setTrips((prev) => prev.filter((t) => t.id !== trip.id));
        } catch (err) {
          Alert.alert('Could not remove trip', err instanceof Error ? err.message : 'Please try again.');
        }
      } },
    ]);
  };

  const openTrip = (trip: SavedTrip) => {
    navigation.navigate('TripResults', {
      savedTripId: trip.id,
      title: trip.title,
      country: trip.country,
      from: trip.from,
      to: trip.to,
      travelers: trip.travelers,
      budget: trip.budget,
      originLabel: trip.originLabel,
      destinationName: trip.destinationName ?? trip.title,
      destinationCountry: trip.destinationCountry ?? trip.country,
      originLat: trip.originLat,
      originLng: trip.originLng,
      destinationLat: trip.destinationLat,
      destinationLng: trip.destinationLng,
      url: trip.url,
    });
  };

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.headerSafe}>
        <View style={styles.header}>
          <Text style={styles.title}>Saved Trips</Text>
          <Text style={styles.subtitle}>{trips.length} {trips.length === 1 ? 'trip' : 'trips'} on your account</Text>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(true); }} tintColor={colors.brand} />}
      >
        {loading && trips.length === 0 ? <FoxLoader label="Loading saved trips..." /> : null}
        {!loading && error && trips.length === 0 ? <FoxState pose="sleeping" title="Couldn't load saved trips" message={error} actionLabel="Try again" onAction={() => void load()} /> : null}
        {!loading && !error && trips.length === 0 ? (
          <View style={styles.emptyWrap}>
            <FoxState pose="sleeping" title="No saved trips yet" message="Save a route from Trip Results and it will show up here." actionLabel="Plan a trip" onAction={() => navigation.navigate('Home')} />
          </View>
        ) : null}

        {trips.map((trip, index) => (
          <View key={trip.id} style={styles.card}>
            <ImageBackground source={{ uri: COVERS[index % COVERS.length] }} style={styles.cover} imageStyle={styles.coverImage}>
              <View style={styles.coverOverlay} />
              <Text style={styles.coverTitle}>{trip.title}</Text>
            </ImageBackground>
            <View style={styles.cardBody}>
              <Text style={styles.meta}>{[trip.originLabel || 'Your origin', formatDateRange(trip.from, trip.to)].filter(Boolean).join(' · ')}</Text>
              <View style={styles.cardFooter}>
                <Text style={styles.budget}>Budget <Text style={styles.budgetValue}>{trip.budget ? `$${trip.budget}` : 'Not set'}</Text></Text>
                <View style={styles.actions}>
                  <Pressable onPress={() => onDelete(trip)} style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]} accessibilityRole="button" accessibilityLabel="Remove trip">
                    <Ionicons name="trash-outline" size={18} color={colors.muted} />
                  </Pressable>
                  <Pressable onPress={() => openTrip(trip)} style={({ pressed }) => [styles.openBtn, pressed && { backgroundColor: colors.brandStrong }]} accessibilityRole="button">
                    <Text style={styles.openBtnText}>Open trip</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
        ))}

        {trips.length > 0 ? (
          <View style={styles.mascotRow}>
            <FoxMascot pose="sleeping" size={140} decorative />
            <Text style={styles.mascotText}>Fenn is napping. Plan another trip?</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    headerSafe: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: 'rgba(188,201,197,0.6)' },
    header: { paddingHorizontal: spacing.screenX, paddingTop: 10, paddingBottom: 16, gap: 4 },
    title: { color: colors.ink, fontSize: 20, lineHeight: 28, fontFamily: fontFamilies.headline },
    subtitle: { color: colors.muted, fontSize: 13, lineHeight: 18, fontFamily: fontFamilies.body },
    content: { padding: spacing.screenX, gap: 16, paddingBottom: 32 },
    emptyWrap: { paddingTop: 24 },
    card: { backgroundColor: colors.surface, borderRadius: radii.xl, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)', shadowColor: '#0C1B33', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
    cover: { height: 120, justifyContent: 'flex-end' },
    coverImage: { width: '100%', height: '100%' },
    coverOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.25)' },
    coverTitle: { color: '#FFFFFF', fontSize: 16, fontFamily: fontFamilies.title, paddingHorizontal: 16, paddingVertical: 12 },
    cardBody: { padding: 16, gap: 12 },
    meta: { color: colors.muted, fontSize: 13, lineHeight: 18, fontFamily: fontFamilies.body },
    cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    budget: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body, flex: 1 },
    budgetValue: { color: colors.ink, fontFamily: fontFamilies.label },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    iconBtn: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0F5F2' },
    openBtn: { minHeight: 40, paddingHorizontal: 16, borderRadius: radii.md, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
    openBtnText: { color: '#FFFFFF', fontSize: 13, fontFamily: fontFamilies.label },
    mascotRow: { alignItems: 'center', paddingVertical: 16, gap: 8 },
    mascotText: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body, textAlign: 'center' },
  });
}
