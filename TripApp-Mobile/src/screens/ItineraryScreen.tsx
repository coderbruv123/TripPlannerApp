import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import FoxMascot from '../components/FoxMascot';
import { fontFamilies, radii, spacing, useAppTheme, type ThemeColors } from '../theme';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Itinerary'>;

export function ItineraryScreen({ navigation, route }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const params = route.params;
  const title = params?.tripTitle || params?.destinationName || params?.title || 'Your trip';

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.headerSafe}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Back">
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>DAY-BY-DAY PLAN</Text>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.meta}>{[params?.originLabel, params?.destinationName || params?.title].filter(Boolean).join(' → ') || 'Trip itinerary'}</Text>
          </View>
        </View>
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <FoxMascot pose="idle" size={110} decorative />
          <Text style={styles.cardTitle}>Itinerary details live in Trip Results</Text>
          <Text style={styles.cardBody}>Open a trip result to see route options, budget breakdown, and the generated itinerary for your destination.</Text>
          <Pressable onPress={() => navigation.goBack()} style={({ pressed }) => [styles.btn, pressed && { backgroundColor: colors.brandStrong }]}>
            <Text style={styles.btnText}>Go back</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    headerSafe: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: 'rgba(188,201,197,0.6)' },
    header: { paddingHorizontal: spacing.screenX, paddingTop: 8, paddingBottom: 14, flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F5F2', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
    eyebrow: { color: colors.brand, fontSize: 11, fontFamily: fontFamilies.label, letterSpacing: 0.8 },
    title: { color: colors.ink, fontSize: 24, lineHeight: 30, fontFamily: fontFamilies.display },
    meta: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body, marginTop: 4 },
    content: { padding: spacing.screenX, paddingBottom: 32 },
    card: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: 24, borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)', alignItems: 'center', gap: 10 },
    cardTitle: { color: colors.ink, fontSize: 18, fontFamily: fontFamilies.title, textAlign: 'center' },
    cardBody: { color: colors.muted, fontSize: 14, lineHeight: 20, fontFamily: fontFamilies.body, textAlign: 'center' },
    btn: { marginTop: 8, minHeight: 48, paddingHorizontal: 20, borderRadius: radii.md, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
    btnText: { color: '#FFFFFF', fontSize: 15, fontFamily: fontFamilies.label },
  });
}
