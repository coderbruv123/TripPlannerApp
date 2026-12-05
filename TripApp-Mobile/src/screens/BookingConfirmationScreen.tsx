import { useMemo, useState } from 'react';
import { Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import FoxMascot from '../components/FoxMascot';
import { fontFamilies, radii, spacing, useAppTheme, type ThemeColors } from '../theme';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingConfirmation'>;
const HERO = 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80';

export function BookingConfirmationScreen({ navigation, route }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const p = route.params;
  const [confirmed, setConfirmed] = useState(false);

  const ref = `TP-${(p.destinationName || 'TRIP').slice(0, 3).toUpperCase()}-${String(p.hotelName.length * 73).slice(0, 4)}`;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} bounces={false}>
        <ImageBackground source={{ uri: HERO }} style={styles.hero} resizeMode="cover">
          <View style={styles.heroOverlay} />
          <SafeAreaView edges={['top']} style={styles.heroSafe}>
            <View style={styles.heroTop}>
              <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Back">
                <Ionicons name="arrow-back" size={20} color={colors.ink} />
              </Pressable>
              <View style={styles.confirmedPill}><Text style={styles.confirmedPillText}>{confirmed ? 'CONFIRMED' : 'READY'}</Text></View>
            </View>
            <View style={styles.heroFenn}><FoxMascot pose={confirmed ? 'idle' : 'sleeping'} size={110} decorative /></View>
          </SafeAreaView>
        </ImageBackground>

        <View style={styles.content}>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.title}>{confirmed ? `Booked for ${p.destinationName || 'your trip'}` : `Confirm your stay`}</Text>
              <Text style={styles.subtitle}>{confirmed ? 'Your reservation details are below.' : 'Review the details before confirming.'}</Text>
            </View>

            <View style={styles.hotelRow}>
              {p.imageUrl ? <Image source={{ uri: p.imageUrl }} style={styles.hotelImage} /> : <View style={[styles.hotelImage, styles.hotelImageFallback]}><Ionicons name="bed-outline" size={24} color={colors.muted} /></View>}
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.placeLabel}>{(p.destinationName || 'Destination').toUpperCase()}</Text>
                <Text style={styles.hotelName}>{p.hotelName}</Text>
                <Text style={styles.ref}>Ref: {ref}</Text>
              </View>
            </View>

            <View style={styles.grid}>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>CHECK-IN</Text>
                <Text style={styles.gridValue}>{p.from || 'Flexible'}</Text>
                <Text style={styles.gridMeta}>{p.nights} nights · {p.travelers ?? 2} guests</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>CHECK-OUT</Text>
                <Text style={styles.gridValue}>{p.to || 'Flexible'}</Text>
                <Text style={styles.gridMeta}>{p.hotelAddress || 'Details on confirmation'}</Text>
              </View>
            </View>

            <View style={styles.totalRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalMeta}>{p.pricePerNight != null ? `$${Math.round(p.pricePerNight)} / night` : 'Price not available from provider'}</Text>
              </View>
              <Text style={styles.totalValue}>{p.totalPrice != null ? `$${Math.round(p.totalPrice)}` : '—'}</Text>
            </View>
          </View>

          {!confirmed ? (
            <Pressable onPress={() => setConfirmed(true)} style={({ pressed }) => [styles.primaryBtn, pressed && { backgroundColor: colors.brandStrong }]} accessibilityRole="button">
              <Text style={styles.primaryBtnText}>Confirm reservation</Text>
            </Pressable>
          ) : (
            <Pressable onPress={() => navigation.navigate('Main')} style={({ pressed }) => [styles.primaryBtn, pressed && { backgroundColor: colors.brandStrong }]} accessibilityRole="button">
              <Text style={styles.primaryBtnText}>View trip planner</Text>
            </Pressable>
          )}

          <Pressable onPress={() => navigation.navigate('Main')} style={({ pressed }) => [styles.secondaryBtn, pressed && { backgroundColor: '#F0F5F2' }]} accessibilityRole="button">
            <Text style={styles.secondaryBtnText}>Back to home</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    hero: { height: 230, backgroundColor: colors.navy },
    heroOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(12,27,51,0.2)' },
    heroSafe: { flex: 1 },
    heroTop: { paddingHorizontal: spacing.screenX, paddingTop: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center' },
    confirmedPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.brand },
    confirmedPillText: { color: '#FFFFFF', fontSize: 11, fontFamily: fontFamilies.label, letterSpacing: 0.8 },
    heroFenn: { alignItems: 'center', marginTop: 18 },
    content: { paddingHorizontal: spacing.screenX, marginTop: -28, gap: 14 },
    card: { backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)', overflow: 'hidden', shadowColor: '#0C1B33', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
    cardHeader: { padding: 16, gap: 4, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
    title: { color: colors.ink, fontSize: 24, lineHeight: 30, fontFamily: fontFamilies.display },
    subtitle: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body },
    hotelRow: { padding: 16, flexDirection: 'row', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.lineSoft, alignItems: 'center' },
    hotelImage: { width: 72, height: 72, borderRadius: 12, backgroundColor: '#EAEFEC' },
    hotelImageFallback: { alignItems: 'center', justifyContent: 'center' },
    placeLabel: { color: colors.brand, fontSize: 11, fontFamily: fontFamilies.label, letterSpacing: 0.8 },
    hotelName: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: fontFamilies.headline },
    ref: { color: colors.muted, fontSize: 12, fontFamily: fontFamilies.mono },
    grid: { padding: 16, flexDirection: 'row', gap: 16, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
    gridItem: { flex: 1, gap: 4 },
    gridLabel: { color: colors.muted, fontSize: 11, fontFamily: fontFamilies.label, letterSpacing: 0.6 },
    gridValue: { color: colors.ink, fontSize: 16, fontFamily: fontFamilies.title },
    gridMeta: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body },
    totalRow: { padding: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F5F2' },
    totalLabel: { color: colors.ink, fontSize: 14, fontFamily: fontFamilies.label },
    totalMeta: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body, marginTop: 2 },
    totalValue: { color: colors.brand, fontSize: 28, fontFamily: fontFamilies.display },
    primaryBtn: { minHeight: 52, borderRadius: radii.md, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
    primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontFamily: fontFamilies.label },
    secondaryBtn: { minHeight: 52, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
    secondaryBtnText: { color: colors.ink, fontSize: 15, fontFamily: fontFamilies.label },
  });
}
