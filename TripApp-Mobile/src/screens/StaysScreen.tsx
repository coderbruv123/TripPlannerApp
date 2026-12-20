import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { searchDestinations } from '../api/destinations';
import { searchHotels, type HotelResult } from '../api/hotels';
import { FoxLoader } from '../components/FoxLoader';
import { FoxState } from '../components/FoxState';
import FoxMascot from '../components/FoxMascot';
import { fontFamilies, radii, spacing, useAppTheme, type ThemeColors } from '../theme';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';

type Filter = 'All' | 'Hotels' | 'Guesthouses' | 'Lodges' | 'Top rated';
const FILTERS: Filter[] = ['All', 'Hotels', 'Guesthouses', 'Lodges', 'Top rated'];
type Nav = NativeStackNavigationProp<RootStackParamList>;

function matchesFilter(hotel: HotelResult, filter: Filter): boolean {
  const type = (hotel.type ?? '').toLowerCase();
  switch (filter) {
    case 'Hotels':
      return type.includes('hotel') || type.includes('motel');
    case 'Guesthouses':
      return type.includes('guest') || type.includes('apartment') || type.includes('hostel');
    case 'Lodges':
      return type.includes('lodge') || type.includes('resort') || type.includes('chalet');
    case 'Top rated':
      return (hotel.stars ?? 0) >= 4;
    default:
      return true;
  }
}

function formatDistance(km: number) {
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km.toFixed(1)} km away`;
}

export function StaysScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<MainTabParamList, 'Stays'>>();
  const params = route.params;
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ name: string; country: string; latitude: number; longitude: number }>>([]);
  const [selected, setSelected] = useState<{ name: string; country: string; latitude: number; longitude: number } | null>(null);
  const [hotels, setHotels] = useState<HotelResult[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [activeFilter, setActiveFilter] = useState<Filter>('All');
  const [favorites, setFavorites] = useState<Record<number, boolean>>({});
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tripContext = useMemo(() => {
    const from = params?.from;
    const to = params?.to;
    let nights: number | undefined;
    if (from && to) {
      const a = new Date(from).getTime();
      const b = new Date(to).getTime();
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        const d = Math.round((b - a) / (1000 * 60 * 60 * 24));
        if (d > 0) nights = d;
      }
    }
    return { from, to, travelers: params?.travelers, nights };
  }, [params?.from, params?.to, params?.travelers]);

  const onChangeQuery = (text: string) => {
    setQuery(text);
    setSelected(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (text.trim().length < 2) { setSuggestions([]); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await searchDestinations(text.trim());
        setSuggestions(res.map((d) => ({ name: d.name, country: d.country, latitude: d.latitude, longitude: d.longitude })).slice(0, 6));
      } catch {
        setSuggestions([]);
      }
    }, 280);
  };

  const onSelectDestination = async (dest: { name: string; country: string; latitude: number; longitude: number }) => {
    setSelected(dest);
    setQuery(`${dest.name}, ${dest.country}`);
    setSuggestions([]);
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const res = await searchHotels({ latitude: dest.latitude, longitude: dest.longitude, radiusKm: 12, limit: 12 });
      setHotels(res.hotels);
      setNotice(res.notice ?? null);
      setStale(res.stale === true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load stays.');
      setHotels([]);
      setNotice(null);
      setStale(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params?.latitude == null || params?.longitude == null || !params.destinationName) return;
    const dest = {
      name: params.destinationName,
      country: params.destinationCountry ?? '',
      latitude: params.latitude,
      longitude: params.longitude,
    };
    void onSelectDestination(dest);
    // only when destination params change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.destinationName, params?.destinationCountry, params?.latitude, params?.longitude]);

  const visibleHotels = useMemo(() => hotels.filter((h) => matchesFilter(h, activeFilter)), [hotels, activeFilter]);

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.headerSafe}>
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 56 }}>
            <Text style={styles.title}>Stays {selected ? `in ${selected.name}` : 'finder'}</Text>
            <Text style={styles.subtitle}>{selected ? `Find places near ${selected.name}, ${selected.country}` : 'Search a destination to find nearby stays'}</Text>
          </View>
          <View style={styles.fennBadge}><FoxMascot pose="idle" size={52} decorative /></View>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={colors.muted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={onChangeQuery}
            placeholder="Search a city or area"
            placeholderTextColor={colors.muted}
          />
          {query ? (
            <Pressable onPress={() => { setQuery(''); setSuggestions([]); setSelected(null); setHotels([]); setSearched(false); setError(null); }} style={styles.clearBtn}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>

        {suggestions.length > 0 ? (
          <View style={styles.suggestions}>
            {suggestions.map((s, idx) => (
              <Pressable key={`${s.name}-${s.country}-${idx}`} style={({ pressed }) => [styles.suggestionRow, pressed && { backgroundColor: colors.brand50 }]} onPress={() => void onSelectDestination(s)}>
                <Text style={styles.suggestionName}>{s.name}</Text>
                <Text style={styles.suggestionMeta}>{s.country}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {FILTERS.map((f) => {
            const active = f === activeFilter;
            return (
              <Pressable key={f} onPress={() => setActiveFilter(f)} style={[styles.chip, active ? styles.chipActive : styles.chipIdle]}>
                <Text style={[styles.chipText, active ? styles.chipTextActive : styles.chipTextIdle]}>{f}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {stale && notice ? (
          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        {loading ? <FoxLoader label={`Finding stays near ${selected?.name ?? 'your destination'}...`} /> : null}
        {!loading && error ? <FoxState pose="sleeping" title="Couldn't load stays" message={error} actionLabel="Try again" onAction={() => { if (selected) void onSelectDestination(selected); }} /> : null}
        {!loading && !error && searched && visibleHotels.length === 0 ? <FoxState pose="sleeping" title="No stays found" message={hotels.length > 0 ? 'Try a different filter.' : 'Try another destination or a wider area.'} /> : null}

        {!loading && !error && visibleHotels.map((hotel) => {
          const fav = !!favorites[hotel.id];
          return (
            <View key={hotel.id} style={styles.card}>
              <View style={styles.imageWrap}>
                {hotel.imageUrl ? (
                  <Image source={{ uri: hotel.imageUrl }} style={styles.image} resizeMode="cover" />
                ) : (
                  <View style={[styles.image, styles.imageFallback]}>
                    <Ionicons name="bed-outline" size={28} color={colors.muted} />
                  </View>
                )}
                <View style={styles.imageOverlay} />
                {hotel.stars ? (
                  <View style={styles.ratingBadge}>
                    <Ionicons name="star" size={12} color="#F28A3C" />
                    <Text style={styles.ratingText}>{hotel.stars.toFixed(1)}</Text>
                  </View>
                ) : null}
                <Pressable onPress={() => setFavorites((p) => ({ ...p, [hotel.id]: !p[hotel.id] }))} style={styles.favBtn} accessibilityRole="button" accessibilityLabel={fav ? 'Remove favorite' : 'Favorite'}>
                  <Ionicons name={fav ? 'heart' : 'heart-outline'} size={20} color={fav ? '#F28A3C' : colors.ink} />
                </Pressable>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.hotelName}>{hotel.name}</Text>
                <Text style={styles.hotelMeta}>{[hotel.type || 'Stay', formatDistance(hotel.distanceKm)].join(' · ')}</Text>
                {hotel.address ? <Text style={styles.hotelAddress} numberOfLines={1}>{hotel.address}</Text> : null}
                <View style={styles.cardFooter}>
                  <Text style={styles.priceText}>
                    {hotel.estimatedPricePerNight != null ? <><Text style={styles.priceValue}>${Math.round(hotel.estimatedPricePerNight)}</Text> / night</> : 'Price not available'}
                  </Text>
                  <Pressable onPress={() => navigation.navigate('StayDetails', { hotel, destinationName: selected?.name, from: tripContext.from, to: tripContext.to, travelers: tripContext.travelers, nights: tripContext.nights })} style={({ pressed }) => [styles.viewBtn, pressed && { backgroundColor: '#E4E9E7' }]}>
                    <Text style={styles.viewBtnText}>View stay</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}

        {!searched && !loading ? (
          <View style={styles.idle}>
            <FoxMascot pose="sleeping" size={140} decorative />
            <Text style={styles.idleText}>Search a place to see nearby stays.</Text>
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
    header: { paddingHorizontal: spacing.screenX, paddingTop: 10, paddingBottom: 16 },
    fennBadge: { position: 'absolute', right: spacing.screenX, top: 6 },
    title: { color: colors.ink, fontSize: 20, lineHeight: 28, fontFamily: fontFamilies.headline },
    subtitle: { color: colors.muted, fontSize: 13, lineHeight: 18, fontFamily: fontFamilies.body, marginTop: 4 },
    content: { padding: spacing.screenX, gap: 14, paddingBottom: 32 },
    searchWrap: { position: 'relative', justifyContent: 'center' },
    searchIcon: { position: 'absolute', left: 14, zIndex: 1 },
    searchInput: { minHeight: 52, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingLeft: 42, paddingRight: 40, color: colors.ink, fontSize: 16, fontFamily: fontFamilies.body },
    clearBtn: { position: 'absolute', right: 12, width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
    suggestions: { backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.lineSoft, overflow: 'hidden' },
    suggestionRow: { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.lineSoft, flexDirection: 'row', gap: 8 },
    suggestionName: { color: colors.ink, fontSize: 14, fontFamily: fontFamilies.label },
    suggestionMeta: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body },
    chips: { gap: 8, paddingVertical: 2 },
    chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
    chipActive: { backgroundColor: colors.brand },
    chipIdle: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
    chipText: { fontSize: 13, fontFamily: fontFamilies.label },
    chipTextActive: { color: '#FFFFFF' },
    chipTextIdle: { color: colors.body },
    noticeBox: { backgroundColor: '#FEF3E2', borderRadius: radii.md, padding: 12, borderWidth: 1, borderColor: '#FCD9A1' },
    noticeText: { color: '#934700', fontSize: 13, fontFamily: fontFamilies.body },
    card: { backgroundColor: colors.surface, borderRadius: radii.xl, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)', shadowColor: '#0C1B33', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
    imageWrap: { height: 190, backgroundColor: '#EAEFEC' },
    image: { width: '100%', height: '100%' },
    imageFallback: { alignItems: 'center', justifyContent: 'center' },
    imageOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.10)' },
    ratingBadge: { position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.95)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
    ratingText: { color: colors.ink, fontSize: 12, fontFamily: fontFamilies.label },
    favBtn: { position: 'absolute', top: 10, right: 10, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center' },
    cardBody: { padding: 16, gap: 4 },
    hotelName: { color: colors.ink, fontSize: 16, fontFamily: fontFamilies.title },
    hotelMeta: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body },
    hotelAddress: { color: colors.muted, fontSize: 12, fontFamily: fontFamilies.body },
    cardFooter: { marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    priceText: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body, flex: 1 },
    priceValue: { color: colors.ink, fontSize: 16, fontFamily: fontFamilies.title },
    viewBtn: { minHeight: 40, paddingHorizontal: 16, borderRadius: 10, backgroundColor: '#E4E9E7', alignItems: 'center', justifyContent: 'center' },
    viewBtnText: { color: colors.ink, fontSize: 13, fontFamily: fontFamilies.label },
    idle: { alignItems: 'center', paddingVertical: 24, gap: 8 },
    idleText: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body },
  });
}
