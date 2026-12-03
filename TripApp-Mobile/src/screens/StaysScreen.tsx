import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { searchDestinations } from '../api/destinations';
import { FoxLoader } from '../components/FoxLoader';
import { FoxState } from '../components/FoxState';
import { searchHotels, type HotelResult } from '../api/hotels';
import { radii, shadows, spacing, typography, useAppTheme, type ThemeColors } from '../theme';

type Filter = 'All' | 'Hotels' | 'Apartments' | 'Hostels' | 'Top rated';
const FILTERS: Filter[] = ['All', 'Hotels', 'Apartments', 'Hostels', 'Top rated'];

function matchesFilter(hotel: HotelResult, filter: Filter): boolean {
  const type = (hotel.type ?? '').toLowerCase();
  switch (filter) {
    case 'Hotels':
      return type.includes('hotel') || type.includes('motel');
    case 'Apartments':
      return type.includes('apartment') || type.includes('guest');
    case 'Hostels':
      return type.includes('hostel');
    case 'Top rated':
      return (hotel.stars ?? 0) >= 4;
    default:
      return true;
  }
}

function typeLabel(type: string | null): string {
  if (!type) return 'Stay';
  const label = type.replace(/_/g, ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function StaysScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<Filter>('All');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const [hotels, setHotels] = useState<HotelResult[] | null>(null);
  // Ignore results from an older search when the user searches again quickly.
  const requestId = useRef(0);

  const onSearch = async () => {
    const text = query.trim();
    if (text.length < 2) {
      setError('Enter a city to search for stays.');
      return;
    }

    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const matches = await searchDestinations(text);
      if (id !== requestId.current) return;

      const city = matches[0];
      if (!city) {
        setHotels(null);
        setPlace(null);
        setError(`No place found for "${text}". Try another spelling.`);
        return;
      }

      const response = await searchHotels({
        latitude: city.latitude,
        longitude: city.longitude,
        radiusKm: 10,
        limit: 12,
      });
      if (id !== requestId.current) return;

      setPlace(`${city.name}${city.country ? `, ${city.country}` : ''}`);
      setHotels(response.hotels);
      setNotice(response.notice ?? (response.stale ? 'Showing saved results; live data was unavailable.' : null));
    } catch (err) {
      if (id !== requestId.current) return;
      setHotels(null);
      setError(err instanceof Error ? err.message : 'Could not load stays. Please try again.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  const visible = (hotels ?? []).filter((hotel) => matchesFilter(hotel, activeFilter));

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.eyebrowBadge}>
            <Text style={styles.eyebrowText}>STAYS</Text>
          </View>
          <Text style={styles.title}>Find your stay</Text>
          <Text style={styles.subtitle}>
            Search a city to see nearby hotels, apartments and hostels from OpenStreetMap.
          </Text>
        </View>

        <View style={styles.searchCard}>
          <Text style={styles.label}>Where are you staying?</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Try Rome, Lisbon or Kathmandu"
            placeholderTextColor={colors.faint}
            style={styles.searchInput}
            returnKeyType="search"
            onSubmitEditing={onSearch}
            autoCorrect={false}
          />
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={onSearch}
            style={({ pressed }) => [styles.searchButton, pressed && styles.searchButtonPressed, loading && styles.dim]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.onBrand} />
            ) : (
              <Text style={styles.searchButtonText}>Search stays</Text>
            )}
          </Pressable>
        </View>

        {loading ? <FoxLoader label="Looking for stays…" size={110} /> : null}
        {error ? <FoxState pose="sleeping" title="No stays to show" message={error} /> : null}
        {!loading && !error && !hotels ? (
          <FoxState
            pose="idle"
            title="Where to next?"
            message="Search a city above to see nearby hotels, apartments and hostels."
          />
        ) : null}
        {notice ? (
          <View style={styles.messageBox}>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        {hotels ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              {FILTERS.map((filter) => {
                const selected = filter === activeFilter;
                return (
                  <Pressable
                    key={filter}
                    style={[styles.filterChip, selected && styles.filterChipSelected]}
                    onPress={() => setActiveFilter(filter)}
                  >
                    <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>{filter}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.resultsCaption}>
              {visible.length} stay{visible.length === 1 ? '' : 's'} near {place}
            </Text>

            {visible.length === 0 ? (
              <FoxState
                pose="sleeping"
                title="No stays match"
                message="Try a different filter or a nearby city."
              />
            ) : null}

            <View style={styles.list}>
              {visible.map((hotel) => (
                <View key={hotel.id} style={styles.card}>
                  {hotel.imageUrl ? (
                    <ImageBackground
                      source={{ uri: hotel.imageUrl }}
                      style={styles.image}
                      imageStyle={styles.imageRadius}
                      resizeMode="cover"
                    >
                      <View style={styles.imageBadge}>
                        <Text style={styles.imageBadgeText}>{typeLabel(hotel.type)}</Text>
                      </View>
                    </ImageBackground>
                  ) : (
                    <View style={[styles.image, styles.imagePlaceholder]}>
                      <Ionicons name="bed-outline" size={36} color={colors.brandStrong} />
                      <Text style={styles.placeholderLabel}>{typeLabel(hotel.type)}</Text>
                    </View>
                  )}

                  <View style={styles.cardBody}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.cardTitleWrap}>
                        <Text style={styles.cardTitle}>{hotel.name}</Text>
                        {hotel.address ? <Text style={styles.cardLocation}>{hotel.address}</Text> : null}
                      </View>
                      {hotel.stars ? (
                        <View style={styles.ratingBadge}>
                          <Text style={styles.ratingText}>{'★'.repeat(Math.min(5, hotel.stars))}</Text>
                        </View>
                      ) : null}
                    </View>

                    <Text style={styles.reviews}>{hotel.distanceKm.toFixed(1)} km from the city center</Text>

                    <View style={styles.cardFooter}>
                      <View>
                        {/* The provider has no fares, so never show a made-up or zero price. */}
                        <Text style={styles.price}>
                          {hotel.estimatedPricePerNight && hotel.estimatedPricePerNight > 0
                            ? `~${Math.round(hotel.estimatedPricePerNight)} / night`
                            : 'Price not available'}
                        </Text>
                        <Text style={styles.priceCaption}>Check the stay's website for rates</Text>
                      </View>
                      {hotel.website ? (
                        <Pressable
                          accessibilityRole="link"
                          style={({ pressed }) => [styles.detailsButton, pressed && styles.detailsButtonPressed]}
                          onPress={() => void Linking.openURL(hotel.website!)}
                        >
                          <Text style={styles.detailsButtonText}>Website</Text>
                        </Pressable>
                      ) : hotel.phone ? (
                        <Pressable
                          accessibilityRole="link"
                          style={({ pressed }) => [styles.detailsButton, pressed && styles.detailsButtonPressed]}
                          onPress={() => void Linking.openURL(`tel:${hotel.phone}`)}
                        >
                          <Text style={styles.detailsButtonText}>Call</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.canvas },
    container: { flex: 1, backgroundColor: colors.canvas },
    content: { paddingHorizontal: spacing.screenX, paddingTop: spacing.xl, paddingBottom: spacing.xxxl },
    header: { marginBottom: spacing.xl },
    eyebrowBadge: {
      alignSelf: 'flex-start',
      backgroundColor: colors.brand50,
      borderColor: colors.brand100,
      borderWidth: 1,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs + 2,
      borderRadius: radii.pill,
      marginBottom: spacing.lg,
    },
    eyebrowText: { ...typography.overline, color: colors.brandStrong },
    title: { ...typography.title, color: colors.ink, marginBottom: spacing.sm },
    subtitle: { ...typography.body, color: colors.body },
    searchCard: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.lineSoft,
      marginBottom: spacing.lg,
      ...shadows.soft,
    },
    label: { ...typography.label, color: colors.ink, marginBottom: spacing.sm },
    searchInput: {
      backgroundColor: colors.canvas,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: radii.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: 14,
      fontSize: 16,
      color: colors.ink,
      marginBottom: spacing.md,
    },
    searchButton: {
      minHeight: 46,
      borderRadius: radii.md,
      backgroundColor: colors.brand,
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchButtonPressed: { backgroundColor: colors.brandStrong },
    searchButtonText: { ...typography.bodyStrong, color: colors.onBrand },
    dim: { opacity: 0.7 },
    messageBox: {
      backgroundColor: colors.surface,
      borderRadius: radii.md,
      borderWidth: 1,
      borderColor: colors.line,
      padding: spacing.md,
      marginBottom: spacing.md,
    },
    errorText: { ...typography.caption, color: colors.danger, lineHeight: 20 },
    noticeText: { ...typography.caption, color: colors.body, lineHeight: 20 },
    filterRow: { gap: spacing.sm, paddingBottom: spacing.lg },
    filterChip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radii.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
    },
    filterChipSelected: { backgroundColor: colors.brand50, borderColor: colors.brand100 },
    filterChipText: { ...typography.caption, color: colors.body, fontWeight: '600' },
    filterChipTextSelected: { color: colors.brandStrong },
    resultsCaption: { ...typography.caption, color: colors.muted, marginBottom: spacing.md },
    list: { gap: spacing.md },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.lineSoft,
      ...shadows.soft,
    },
    image: { height: 150, padding: spacing.md },
    imagePlaceholder: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.brand50,
      gap: spacing.xs,
    },
    placeholderLabel: { ...typography.caption, color: colors.brandStrong, fontWeight: '700' },
    imageRadius: { borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.lg },
    imageBadge: {
      alignSelf: 'flex-start',
      backgroundColor: 'rgba(11,20,25,0.45)',
      borderColor: 'rgba(255,255,255,0.25)',
      borderWidth: 1,
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: spacing.xs,
      borderRadius: radii.pill,
    },
    imageBadgeText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
    cardBody: { padding: spacing.lg },
    cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, marginBottom: spacing.xs },
    cardTitleWrap: { flex: 1 },
    cardTitle: { ...typography.bodyStrong, fontSize: 17, color: colors.ink, marginBottom: 2 },
    cardLocation: { ...typography.caption, color: colors.muted },
    ratingBadge: {
      alignSelf: 'flex-start',
      backgroundColor: colors.canvas,
      borderWidth: 1,
      borderColor: colors.line,
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: spacing.xs,
      borderRadius: radii.pill,
    },
    ratingText: { fontSize: 12, fontWeight: '700', color: colors.accent },
    reviews: { ...typography.caption, color: colors.body, marginBottom: spacing.lg },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
    price: { ...typography.bodyStrong, color: colors.ink },
    priceCaption: { ...typography.caption, color: colors.muted },
    detailsButton: {
      minHeight: 44,
      paddingHorizontal: spacing.lg,
      borderRadius: radii.md,
      backgroundColor: colors.brand50,
      borderWidth: 1,
      borderColor: colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    detailsButtonPressed: { opacity: 0.9 },
    detailsButtonText: { ...typography.label, color: colors.brandStrong },
  });
}
