import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { searchDestinations } from '../api/destinations';
import HummingbirdLoader from '../components/HummingbirdLoader';
import { radii, shadows, spacing, typography, useAppTheme, type ThemeColors } from '../theme';
import type { Destination } from '../types/trip';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

function destinationLabel(d: Destination) {
  const code = d.code || d.iata || d.iataCode;
  const kind = (d.type || d.kind || '').toLowerCase();
  return kind === 'airport' && code
    ? `${d.name} (${String(code).toUpperCase()}), ${d.country}`
    : `${d.name}, ${d.country}`;
}

function useDestinationSearch(query: string) {
  const [results, setResults] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); setLoading(false); setError(null); return; }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const t = setTimeout(async () => {
      try {
        const data = await searchDestinations(q, controller.signal);
        if (!controller.signal.aborted) setResults(data.slice(0, 6));
      } catch (err) {
        if (!controller.signal.aborted)
          setError(err instanceof Error ? err.message : 'Could not search places.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => { clearTimeout(t); controller.abort(); };
  }, [query]);

  return { results, loading, error, clear: () => setResults([]) };
}

export function HomeScreen({ navigation }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [originQuery, setOriginQuery] = useState('');
  const [destinationQuery, setDestinationQuery] = useState('');
  const [origin, setOrigin] = useState<Destination | null>(null);
  const [destination, setDestination] = useState<Destination | null>(null);
  const [activeField, setActiveField] = useState<'origin' | 'destination' | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [travelers, setTravelers] = useState('2');
  const [budget, setBudget] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const originSearch = useDestinationSearch(activeField === 'origin' ? originQuery : '');
  const destSearch = useDestinationSearch(activeField === 'destination' ? destinationQuery : '');

  const pickOrigin = (d: Destination) => {
    setOrigin(d); setOriginQuery(destinationLabel(d)); setActiveField(null); originSearch.clear();
  };
  const pickDestination = (d: Destination) => {
    setDestination(d); setDestinationQuery(destinationLabel(d)); setActiveField(null); destSearch.clear();
  };

  const onSubmit = () => {
    setFormError(null);
    if (!origin) { setFormError('Select an origin from suggestions.'); return; }
    if (!destination) { setFormError('Select a destination from suggestions.'); return; }
    const t = Math.max(1, Number(travelers) || 1);
    navigation.navigate('TripResults', {
      originLabel: destinationLabel(origin),
      originLat: origin.latitude,
      originLng: origin.longitude,
      destinationName: destination.name,
      destinationCountry: destination.country,
      destinationLat: destination.latitude,
      destinationLng: destination.longitude,
      from: fromDate.trim() || undefined,
      to: toDate.trim() || undefined,
      travelers: t,
      budget: budget.trim() || undefined,
      title: `${origin.name} → ${destination.name}`,
      country: destination.country,
    });
  };

  const renderSuggestions = (
    items: Destination[],
    isLoading: boolean,
    err: string | null,
    onPick: (d: Destination) => void,
  ) => {
    if (isLoading) return <View style={styles.suggestBox}><HummingbirdLoader size={30} color={colors.brand} /></View>;
    if (err) return <View style={styles.suggestBox}><Text style={styles.suggestError}>{err}</Text></View>;
    if (items.length === 0) return null;
    return (
      <View style={styles.suggestBox}>
        {items.map((d, i) => (
          <Pressable
            key={`${d.name}-${d.country}-${d.latitude}-${i}`}
            style={styles.suggestItem}
            onPress={() => onPick(d)}
          >
            <Text style={styles.suggestName}>{d.name}</Text>
            <Text style={styles.suggestMeta}>{destinationLabel(d)}</Text>
          </Pressable>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Hero — Nepal-inspired layered gradient */}
          <View style={styles.heroWrapper}>
            <View style={styles.heroBase} />
            <View style={styles.heroMidLayer} />
            {/* Distant ridge */}
            <View style={styles.ridgeBack} />
            {/* Foreground ridge */}
            <View style={styles.ridgeFront} />

            <SafeAreaView edges={['top']} style={styles.heroSafe}>
              <View style={styles.hero}>
                <View style={styles.eyebrowBadge}>
                  <Text style={styles.eyebrowText}>TRIP PLANNER</Text>
                </View>
                <Text style={styles.title}>Where to next?</Text>
                <Text style={styles.subtitle}>
                  Search destinations, compare routes, and save your journey.
                </Text>
              </View>
            </SafeAreaView>
          </View>

          {/* Search card */}
          <View style={styles.card}>
            {formError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{formError}</Text>
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.label}>From</Text>
              <TextInput
                value={originQuery}
                onChangeText={(v) => { setOriginQuery(v); setOrigin(null); setActiveField('origin'); }}
                onFocus={() => setActiveField('origin')}
                placeholder="Search city or airport"
                placeholderTextColor={colors.placeholder}
                style={styles.input}
              />
              {activeField === 'origin'
                ? renderSuggestions(originSearch.results, originSearch.loading, originSearch.error, pickOrigin)
                : null}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Destination</Text>
              <TextInput
                value={destinationQuery}
                onChangeText={(v) => { setDestinationQuery(v); setDestination(null); setActiveField('destination'); }}
                onFocus={() => setActiveField('destination')}
                placeholder="Where do you want to go?"
                placeholderTextColor={colors.placeholder}
                style={styles.input}
              />
              {activeField === 'destination'
                ? renderSuggestions(destSearch.results, destSearch.loading, destSearch.error, pickDestination)
                : null}
            </View>

            <View style={styles.row}>
              <View style={[styles.field, styles.halfField]}>
                <Text style={styles.label}>From date</Text>
                <TextInput
                  value={fromDate}
                  onChangeText={setFromDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.placeholder}
                  style={styles.input}
                  autoCapitalize="none"
                />
              </View>
              <View style={[styles.field, styles.halfField]}>
                <Text style={styles.label}>To date</Text>
                <TextInput
                  value={toDate}
                  onChangeText={setToDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.placeholder}
                  style={styles.input}
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.field, styles.halfField]}>
                <Text style={styles.label}>Travelers</Text>
                <TextInput
                  value={travelers}
                  onChangeText={setTravelers}
                  placeholder="2"
                  placeholderTextColor={colors.placeholder}
                  style={styles.input}
                  keyboardType="number-pad"
                />
              </View>
              <View style={[styles.field, styles.halfField]}>
                <Text style={styles.label}>Budget</Text>
                <TextInput
                  value={budget}
                  onChangeText={setBudget}
                  placeholder="e.g. 2000"
                  placeholderTextColor={colors.placeholder}
                  style={styles.input}
                />
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]}
              onPress={onSubmit}
            >
              <Text style={styles.primaryButtonText}>Search routes</Text>
            </Pressable>

            <Text style={styles.disclaimer}>
              Destination search uses live API. Routes are fetched on the next screen.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.canvas },
    flex: { flex: 1, backgroundColor: colors.canvas },
    container: { flex: 1 },
    content: { paddingBottom: spacing.xxxl },

    // Hero
    heroWrapper: { minHeight: 300, position: 'relative', overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
    heroBase: {
      position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
      backgroundColor: colors.heroStart,
    },
    heroMidLayer: {
      position: 'absolute', bottom: 0, left: 0, right: 0, height: '65%',
      backgroundColor: colors.heroEnd,
      opacity: 0.5,
      borderTopLeftRadius: 999,
      borderTopRightRadius: 999,
    },
    ridgeBack: {
      position: 'absolute', bottom: 50, left: -40, right: -40,
      height: 110,
      backgroundColor: 'rgba(0,104,93,0.45)',
      borderTopLeftRadius: 80,
      borderTopRightRadius: 120,
    },
    ridgeFront: {
      position: 'absolute', bottom: 0, left: -20, right: -20,
      height: 70,
      backgroundColor: colors.heroStart,
      borderTopLeftRadius: 50,
      borderTopRightRadius: 80,
      opacity: 0.9,
    },
    heroSafe: { flex: 1 },
    hero: {
      paddingHorizontal: spacing.screenX,
      paddingTop: spacing.xl,
      paddingBottom: spacing.xxl + 24,
    },
    eyebrowBadge: {
      alignSelf: 'flex-start',
      backgroundColor: 'rgba(255,255,255,0.14)',
      borderColor: 'rgba(255,255,255,0.22)',
      borderWidth: 1,
      paddingHorizontal: 14,
      paddingVertical: 5,
      borderRadius: radii.pill,
      marginBottom: spacing.lg,
    },
    eyebrowText: { ...typography.overline, color: '#FFFFFF' },
    title: { fontSize: 36, lineHeight: 44, fontWeight: '700', color: '#FFFFFF', marginBottom: spacing.sm },
    subtitle: { ...typography.body, color: 'rgba(255,255,255,0.80)' },

    // Card
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.xl,
      padding: spacing.xl,
      borderWidth: 1,
      borderColor: colors.lineSoft,
      marginHorizontal: spacing.screenX,
      marginTop: -24,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 1,
      shadowRadius: 24,
      elevation: 8,
    },
    errorBox: {
      backgroundColor: 'rgba(217,45,32,0.08)',
      borderColor: 'rgba(217,45,32,0.28)',
      borderWidth: 1,
      borderRadius: radii.md,
      padding: spacing.md,
      marginBottom: spacing.lg,
    },
    errorText: { ...typography.caption, color: colors.danger },
    field: { marginBottom: spacing.lg },
    row: { flexDirection: 'row', gap: spacing.md },
    halfField: { flex: 1 },
    label: { ...typography.label, color: colors.ink, marginBottom: spacing.sm },
    input: {
      backgroundColor: colors.canvas,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: radii.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: 14,
      fontSize: 16,
      color: colors.ink,
    },
    suggestBox: {
      marginTop: spacing.xs,
      backgroundColor: colors.canvas,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: radii.md,
      overflow: 'hidden',
    },
    suggestItem: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.lineSoft,
    },
    suggestName: { ...typography.label, color: colors.ink },
    suggestMeta: { ...typography.caption, color: colors.muted, marginTop: 2 },
    suggestError: { ...typography.caption, color: colors.danger, padding: spacing.md },
    primaryButton: {
      backgroundColor: colors.brand,
      borderRadius: radii.md,
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryButtonPressed: { backgroundColor: colors.brandStrong },
    primaryButtonText: { ...typography.bodyStrong, color: colors.onBrand },
    disclaimer: {
      ...typography.caption,
      color: colors.muted,
      textAlign: 'center',
      marginTop: spacing.lg,
    },
  });
}
