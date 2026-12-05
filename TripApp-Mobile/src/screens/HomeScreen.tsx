import { useEffect, useMemo, useState } from 'react';
import { ImageBackground, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { searchDestinations } from '../api/destinations';
import FoxMascot from '../components/FoxMascot';
import HummingbirdLoader from '../components/HummingbirdLoader';
import { fontFamilies, radii, spacing, useAppTheme, type ThemeColors } from '../theme';
import type { Destination } from '../types/trip';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

const HERO = 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80';

function destinationLabel(d: Destination) {
  const code = d.code || d.iata || d.iataCode;
  const kind = (d.type || d.kind || '').toLowerCase();
  return kind === 'airport' && code ? `${d.name} (${String(code).toUpperCase()}), ${d.country}` : `${d.name}, ${d.country}`;
}

const POPULAR = [
  { name: 'Chitwan', country: 'Nepal', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80', meta: '25 min flight · 3 nights', lat: 27.5291, lng: 84.3542 },
  { name: 'Nagarkot', country: 'Nepal', image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80', meta: '1 h drive · 2 nights', lat: 27.7172, lng: 85.5241 },
];

export function HomeScreen({ navigation }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [originLabel, setOriginLabel] = useState('Kathmandu (KTM), Nepal');
  const [destinationQuery, setDestinationQuery] = useState('Pokhara, Nepal');
  const [suggestions, setSuggestions] = useState<Destination[]>([]);
  const [selected, setSelected] = useState<Destination | null>({ name: 'Pokhara', country: 'Nepal', latitude: 28.2096, longitude: 83.9856, type: 'city' });
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [fromDate, setFromDate] = useState('2027-01-10');
  const [toDate, setToDate] = useState('2027-01-16');
  const [travelers, setTravelers] = useState('2');
  const [budget, setBudget] = useState('2000');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = destinationQuery.trim();
    if (q.length < 2 || (selected && destinationLabel(selected) === q)) {
      setSuggestions([]);
      return;
    }
    const handle = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchDestinations(q);
        setSuggestions(results.slice(0, 6));
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 280);
    return () => clearTimeout(handle);
  }, [destinationQuery, selected]);

  const onSelect = (d: Destination) => {
    setSelected(d);
    setDestinationQuery(destinationLabel(d));
    setShowSuggestions(false);
    setSuggestions([]);
    setError(null);
  };

  const swapRoute = () => {
    const oldOrigin = originLabel;
    setOriginLabel(destinationQuery || 'Destination');
    setDestinationQuery(oldOrigin);
    setSelected(null);
  };

  const submit = () => {
    if (!selected) {
      setError('Choose a destination from the suggestions.');
      setShowSuggestions(true);
      return;
    }
    setError(null);
    navigation.navigate('TripResults', {
      title: selected.name,
      country: selected.country,
      from: fromDate || undefined,
      to: toDate || undefined,
      travelers: Number.parseInt(travelers || '1', 10) || 1,
      budget: budget || undefined,
      originLabel,
      destinationName: selected.name,
      destinationCountry: selected.country,
      destinationLat: selected.latitude,
      destinationLng: selected.longitude,
    });
  };

  const openPopular = (p: typeof POPULAR[number]) => {
    const d: Destination = { name: p.name, country: p.country, latitude: p.lat, longitude: p.lng, type: 'city' };
    setSelected(d);
    setDestinationQuery(destinationLabel(d));
    navigation.navigate('TripResults', {
      title: p.name,
      country: p.country,
      travelers: Number.parseInt(travelers || '1', 10) || 1,
      budget: budget || undefined,
      originLabel,
      destinationName: p.name,
      destinationCountry: p.country,
      destinationLat: p.lat,
      destinationLng: p.lng,
    });
  };

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
          <ImageBackground source={{ uri: HERO }} style={styles.hero} resizeMode="cover">
            <View style={styles.heroOverlay} />
            <SafeAreaView edges={['top']} style={styles.heroSafe}>
              <View style={styles.heroTopRow}>
                <View style={{ flex: 1 }} />
                <FoxMascot pose="idle" size={84} decorative />
              </View>
            </SafeAreaView>
          </ImageBackground>

          <View style={styles.cardWrap}>
            <View style={styles.card}>
              <Text style={styles.eyebrow}>TRIP PLANNER</Text>
              <Text style={styles.title}>Where to next?</Text>

              <Field label="From" colors={colors} styles={styles} icon="airplane-outline">
                <TextInput style={styles.input} value={originLabel} onChangeText={setOriginLabel} placeholder="Origin city or airport" placeholderTextColor={colors.muted} />
              </Field>

              <View style={styles.swapRow}>
                <Pressable onPress={swapRoute} style={({ pressed }) => [styles.swapBtn, pressed && { opacity: 0.8 }]} accessibilityRole="button" accessibilityLabel="Swap origin and destination">
                  <Ionicons name="swap-vertical" size={18} color={colors.brand} />
                </Pressable>
              </View>

              <Field label="Destination" colors={colors} styles={styles} icon="location-outline">
                <TextInput
                  style={styles.input}
                  value={destinationQuery}
                  onChangeText={(v) => { setDestinationQuery(v); setSelected(null); setShowSuggestions(true); }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="Search city or region"
                  placeholderTextColor={colors.muted}
                />
              </Field>
              {showSuggestions && (searching || suggestions.length > 0) ? (
                <View style={styles.suggestions}>
                  {searching ? <View style={styles.suggestionRow}><HummingbirdLoader size={16} /><Text style={styles.suggestionMeta}>Searching places...</Text></View> : null}
                  {suggestions.map((item, idx) => (
                    <Pressable key={`${item.name}-${item.country}-${idx}`} style={({ pressed }) => [styles.suggestionRow, pressed && { backgroundColor: colors.brand50 }]} onPress={() => onSelect(item)}>
                      <Text style={styles.suggestionName}>{item.name}</Text>
                      <Text style={styles.suggestionMeta}>{item.country}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <View style={styles.grid2}>
                <Field label="From date" colors={colors} styles={styles} half>
                  <TextInput style={styles.inputPlain} value={fromDate} onChangeText={setFromDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} />
                </Field>
                <Field label="To date" colors={colors} styles={styles} half>
                  <TextInput style={styles.inputPlain} value={toDate} onChangeText={setToDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} />
                </Field>
              </View>

              <View style={styles.grid2}>
                <Field label="Travelers" colors={colors} styles={styles} half>
                  <TextInput style={styles.inputPlain} value={travelers} onChangeText={setTravelers} keyboardType="number-pad" placeholder="2" placeholderTextColor={colors.muted} />
                </Field>
                <Field label="Budget (USD)" colors={colors} styles={styles} half>
                  <TextInput style={styles.inputPlain} value={budget} onChangeText={setBudget} keyboardType="number-pad" placeholder="2000" placeholderTextColor={colors.muted} />
                </Field>
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Pressable style={({ pressed }) => [styles.cta, pressed && { backgroundColor: colors.brandStrong, transform: [{ scale: 0.98 }] }]} onPress={submit} accessibilityRole="button">
                <Text style={styles.ctaText}>Search routes</Text>
              </Pressable>
              <Text style={styles.helper}>Live flight, bus, and stay availability loads on the next step.</Text>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Popular escapes</Text>
              <Text style={styles.sectionLink}>From KTM</Text>
            </View>
            <View style={styles.popularGrid}>
              {POPULAR.map((p) => (
                <Pressable key={p.name} style={({ pressed }) => [styles.popCard, pressed && { opacity: 0.92 }]} onPress={() => openPopular(p)}>
                  <ImageBackground source={{ uri: p.image }} style={styles.popImage} imageStyle={styles.popImageInner}>
                    <View style={styles.popImageOverlay} />
                  </ImageBackground>
                  <View style={styles.popBody}>
                    <Text style={styles.popName}>{p.name}</Text>
                    <Text style={styles.popMeta}>{p.meta}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field({ label, children, styles, icon, half }: { label: string; children: React.ReactNode; styles: ReturnType<typeof createStyles>; colors: ThemeColors; icon?: keyof typeof Ionicons.glyphMap; half?: boolean }) {
  return (
    <View style={[styles.field, half && { flex: 1 }]}>
      <Text style={styles.label}>{label}</Text>
      {icon ? (
        <View style={styles.inputWrap}>
          <Ionicons name={icon} size={18} color="#515F7A" style={styles.inputIcon} />
          {children}
        </View>
      ) : children}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    flex: { flex: 1 },
    scroll: { paddingBottom: 24 },
    hero: { height: 220, backgroundColor: colors.navy },
    heroOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(12,27,51,0.08)' },
    heroSafe: { flex: 1 },
    heroTopRow: { paddingHorizontal: spacing.screenX, paddingTop: 8, flexDirection: 'row', justifyContent: 'flex-end' },
    cardWrap: { paddingHorizontal: spacing.screenX, marginTop: -40 },
    card: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.xl, borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)', gap: 12, shadowColor: '#0C1B33', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
    eyebrow: { color: colors.brand, fontSize: 11, fontFamily: fontFamilies.label, letterSpacing: 0.8 },
    title: { color: colors.ink, fontSize: 30, lineHeight: 36, fontFamily: fontFamilies.display, letterSpacing: -0.25, marginBottom: 4 },
    field: { gap: 6 },
    label: { color: colors.ink, fontSize: 13, fontFamily: fontFamilies.label },
    inputWrap: { position: 'relative', justifyContent: 'center' },
    inputIcon: { position: 'absolute', left: 12, zIndex: 1 },
    input: { minHeight: 52, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: '#F0F5F2', paddingLeft: 40, paddingRight: 14, color: colors.ink, fontSize: 16, fontFamily: fontFamilies.body },
    inputPlain: { minHeight: 52, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: '#F0F5F2', paddingHorizontal: 14, color: colors.ink, fontSize: 15, fontFamily: fontFamilies.body },
    swapRow: { alignItems: 'flex-end', marginVertical: -4 },
    swapBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
    suggestions: { borderRadius: radii.md, borderWidth: 1, borderColor: colors.lineSoft, backgroundColor: colors.surface, overflow: 'hidden' },
    suggestionRow: { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.lineSoft, flexDirection: 'row', alignItems: 'center', gap: 8 },
    suggestionName: { color: colors.ink, fontSize: 14, fontFamily: fontFamilies.label },
    suggestionMeta: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body },
    grid2: { flexDirection: 'row', gap: 12 },
    error: { color: colors.danger, fontSize: 13, fontFamily: fontFamilies.body },
    cta: { minHeight: 52, borderRadius: radii.md, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
    ctaText: { color: colors.onBrand, fontSize: 15, fontFamily: fontFamilies.label },
    helper: { color: colors.muted, fontSize: 13, lineHeight: 18, fontFamily: fontFamilies.body, textAlign: 'center' },
    section: { paddingHorizontal: spacing.screenX, paddingTop: 24, gap: 14 },
    sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
    sectionTitle: { color: colors.ink, fontSize: 20, lineHeight: 28, fontFamily: fontFamilies.headline },
    sectionLink: { color: colors.brand, fontSize: 13, fontFamily: fontFamilies.label },
    popularGrid: { flexDirection: 'row', gap: 12 },
    popCard: { flex: 1, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)', overflow: 'hidden' },
    popImage: { aspectRatio: 4 / 3 },
    popImageInner: { width: '100%', height: '100%' },
    popImageOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.18)' },
    popBody: { padding: 12, gap: 4 },
    popName: { color: colors.ink, fontSize: 16, fontFamily: fontFamilies.title },
    popMeta: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body },
  });
}
