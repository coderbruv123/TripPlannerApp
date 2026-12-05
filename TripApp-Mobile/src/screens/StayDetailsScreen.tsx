import { useMemo, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import FoxMascot from '../components/FoxMascot';
import { fontFamilies, radii, spacing, useAppTheme, type ThemeColors } from '../theme';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'StayDetails'>;

export function StayDetailsScreen({ navigation, route }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { hotel, destinationName } = route.params;
  const [fav, setFav] = useState(false);

  const price = hotel.estimatedPricePerNight != null ? Math.round(hotel.estimatedPricePerNight) : null;
  const nights = 6;
  const total = price != null ? price * nights : null;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} bounces={false}>
        <View style={styles.heroWrap}>
          {hotel.imageUrl ? (
            <Image source={{ uri: hotel.imageUrl }} style={styles.hero} resizeMode="cover" />
          ) : (
            <View style={[styles.hero, styles.heroFallback]}><Ionicons name="bed-outline" size={42} color="#fff" /></View>
          )}
          <SafeAreaView edges={['top']} style={styles.heroTop}>
            <View style={styles.heroTopRow}>
              <Pressable onPress={() => navigation.goBack()} style={styles.roundBtn} accessibilityRole="button" accessibilityLabel="Back">
                <Ionicons name="arrow-back" size={20} color={colors.ink} />
              </Pressable>
              <Pressable onPress={() => setFav((v) => !v)} style={styles.roundBtn} accessibilityRole="button" accessibilityLabel="Favorite">
                <Ionicons name={fav ? 'heart' : 'heart-outline'} size={20} color={fav ? '#F28A3C' : colors.ink} />
              </Pressable>
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.sheet}>
          <View style={styles.fennPeek}><FoxMascot pose="idle" size={78} decorative /></View>
          <View style={{ paddingRight: 72, gap: 6 }}>
            <Text style={styles.name}>{hotel.name}</Text>
            <Text style={styles.meta}>
              {[hotel.type || 'Stay', hotel.stars ? `${hotel.stars} star` : null, destinationName || null].filter(Boolean).join(' · ')}
            </Text>
            <Text style={styles.metaSmall}>{hotel.address || formatDistance(hotel.distanceKm)}</Text>
          </View>

          <View style={styles.chips}>
            {destinationName ? <Chip icon="location-outline" label={destinationName} styles={styles} colors={colors} /> : null}
            <Chip icon="navigate-outline" label={formatDistance(hotel.distanceKm)} styles={styles} colors={colors} />
            {hotel.stars ? <Chip icon="star-outline" label={`${hotel.stars} star`} styles={styles} colors={colors} /> : null}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About this stay</Text>
            <Text style={styles.body}>
              {hotel.address ? `Located at ${hotel.address}. ` : ''}This stay was found near {destinationName || 'your destination'} from live map data.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Details</Text>
            {hotel.phone ? <InfoRow icon="call-outline" text={hotel.phone} styles={styles} /> : null}
            {hotel.website ? (
              <Pressable onPress={() => hotel.website && Linking.openURL(hotel.website)} style={({ pressed }) => [styles.infoRow, pressed && { opacity: 0.7 }]}>
                <Ionicons name="globe-outline" size={18} color={colors.brand} />
                <Text style={[styles.infoText, { color: colors.brand }]} numberOfLines={1}>Visit website</Text>
              </Pressable>
            ) : null}
            {!hotel.phone && !hotel.website ? <Text style={styles.body}>Contact details are not available for this stay.</Text> : null}
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <SafeAreaView edges={['bottom']} style={styles.bottomSafe}>
          <View style={styles.bottomInner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomLabel}>{total != null ? `Total · ${nights} nights` : 'Price'}</Text>
              <Text style={styles.bottomPrice}>{total != null ? `$${total}` : 'Not available'}</Text>
            </View>
            <Pressable
              onPress={() => navigation.navigate('BookingConfirmation', {
                hotelName: hotel.name,
                hotelAddress: hotel.address,
                imageUrl: hotel.imageUrl,
                destinationName,
                travelers: 2,
                nights,
                totalPrice: total,
                pricePerNight: price,
              })}
              style={({ pressed }) => [styles.cta, pressed && { backgroundColor: colors.brandStrong }]}
              accessibilityRole="button"
            >
              <Text style={styles.ctaText}>Check availability</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </View>
  );
}

function formatDistance(km: number) {
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km.toFixed(1)} km away`;
}

function Chip({ icon, label, styles, colors }: { icon: keyof typeof Ionicons.glyphMap; label: string; styles: ReturnType<typeof createStyles>; colors: ThemeColors }) {
  return (
    <View style={styles.chip}><Ionicons name={icon} size={14} color={colors.brand} /><Text style={styles.chipText}>{label}</Text></View>
  );
}
function InfoRow({ icon, text, styles }: { icon: keyof typeof Ionicons.glyphMap; text: string; styles: ReturnType<typeof createStyles> }) {
  return <View style={styles.infoRow}><Ionicons name={icon} size={18} color="#00685D" /><Text style={styles.infoText}>{text}</Text></View>;
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    heroWrap: { height: 300, backgroundColor: colors.navy },
    hero: { width: '100%', height: '100%' },
    heroFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#3D4946' },
    heroTop: { position: 'absolute', top: 0, left: 0, right: 0 },
    heroTopRow: { paddingHorizontal: spacing.screenX, paddingTop: 8, flexDirection: 'row', justifyContent: 'space-between' },
    roundBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center' },
    sheet: { marginTop: -24, backgroundColor: colors.canvas, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: spacing.screenX, paddingTop: 24, gap: 20 },
    fennPeek: { position: 'absolute', right: 20, top: -34 },
    name: { color: colors.ink, fontSize: 24, lineHeight: 30, fontFamily: fontFamilies.display },
    meta: { color: colors.muted, fontSize: 14, lineHeight: 20, fontFamily: fontFamilies.body },
    metaSmall: { color: colors.muted, fontSize: 13, lineHeight: 18, fontFamily: fontFamilies.body },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: '#F0F5F2', borderWidth: 1, borderColor: colors.lineSoft },
    chipText: { color: colors.ink, fontSize: 13, fontFamily: fontFamilies.label },
    section: { gap: 8 },
    sectionTitle: { color: colors.ink, fontSize: 16, fontFamily: fontFamilies.title },
    body: { color: colors.body, fontSize: 15, lineHeight: 24, fontFamily: fontFamilies.body },
    infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
    infoText: { color: colors.ink, fontSize: 15, fontFamily: fontFamilies.body, flex: 1 },
    bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: 'rgba(188,201,197,0.6)' },
    bottomSafe: { backgroundColor: colors.surface },
    bottomInner: { paddingHorizontal: spacing.screenX, paddingTop: 14, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 16 },
    bottomLabel: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body },
    bottomPrice: { color: colors.ink, fontSize: 24, lineHeight: 30, fontFamily: fontFamilies.display },
    cta: { minHeight: 52, paddingHorizontal: 24, borderRadius: radii.md, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
    ctaText: { color: '#FFFFFF', fontSize: 15, fontFamily: fontFamilies.label },
  });
}
