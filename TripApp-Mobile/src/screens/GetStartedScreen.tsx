import { ImageBackground, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Svg, { Circle, Defs, ClipPath, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { fontFamilies, radii, spacing, useAppTheme, type ThemeColors } from '../theme';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'GetStarted'>;

const BG = 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80';

function SleepingBoatFenn() {
  return (
    <Svg viewBox="0 0 180 120" width={230} height={150}>
      <Defs>
        <ClipPath id="lake-waterline">
          <Rect x="0" y="0" width="180" height="90" />
        </ClipPath>
      </Defs>
      <Ellipse cx="91" cy="96" rx="58" ry="8" fill="#0C1B33" opacity={0.35} />
      <Ellipse cx="91" cy="98" rx="48" ry="5" fill="#B65C0B" opacity={0.22} />
      <G clipPath="url(#lake-waterline)">
        <SvgText x="124" y="26" fill="#FFF1DE" fontFamily="Instrument Sans" fontWeight="700" fontSize="13">z</SvgText>
        <SvgText x="135" y="16" fill="#2DD4BF" fontFamily="Instrument Sans" fontWeight="700" fontSize="10">z</SvgText>
        <Path d="M24 70 L156 68 L150 78 L30 78 Z" fill="#5A250C" />
        <G>
          <Path d="M58 72 C58 55, 76 50, 98 54 C108 56, 112 64, 108 72 Z" fill="#F28A3C" />
          <Path d="M68 72 C74 66, 92 66, 102 72 Z" fill="#FFF1DE" />
          <Path d="M62 72 C44 72, 42 60, 56 58 C60 64, 64 68, 72 72 Z" fill="#F28A3C" />
          <Path d="M46 65 C46 60, 51 58, 56 58 L54 65 Z" fill="#FFF1DE" />
          <Path d="M98 54 L109 57 L105 68 L94 64 Z" fill="#2DD4BF" />
          <Path d="M102 48 L98 33 L111 45 Z" fill="#F28A3C" />
          <Path d="M102 45 L100 37 L108 44 Z" fill="#7A3412" />
          <Path d="M115 46 L120 33 L125 48 Z" fill="#D97228" />
          <Path d="M99 58 C99 46, 113 42, 124 49 L134 56 C132 62, 122 66, 110 66 C103 66, 99 63, 99 58 Z" fill="#F28A3C" />
          <Path d="M104 60 C112 58, 122 57, 134 56 C131 62, 122 66, 110 66 C106 66, 104 63, 104 60 Z" fill="#FFF1DE" />
          <Path d="M113 53 Q118 57 123 53" fill="none" stroke="#0C1B33" strokeWidth={2.2} strokeLinecap="round" />
          <Circle cx="133" cy="56" r="2.4" fill="#0C1B33" />
        </G>
        <Path d="M18 68 L164 66 C158 92, 136 102, 90 102 C44 102, 24 92, 18 68 Z" fill="#B65C0B" />
        <Path d="M21 75 L160 73 L158 79 L23 81 Z" fill="#2DD4BF" />
        <Path d="M32 90 L148 90 C138 99, 118 102, 90 102 C62 102, 42 99, 32 90 Z" fill="#7A3412" />
        <Line x1="48" y1="74" x2="108" y2="85" stroke="#FFF1DE" strokeWidth={3} strokeLinecap="round" />
        <Ellipse cx="44" cy="73" rx="8" ry="3.5" transform="rotate(10 44 73)" fill="#0C1B33" />
      </G>
      <Path d="M16 90 Q48 88 86 90 T164 90" fill="none" stroke="#2DD4BF" strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
      <Path d="M26 96 Q60 94 94 96 T152 96" fill="none" stroke="#FFF1DE" strokeWidth={1.6} strokeLinecap="round" opacity={0.45} />
    </Svg>
  );
}

export function GetStartedScreen({ navigation }: Props) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);

  return (
    <View style={styles.root}>
      <ImageBackground source={{ uri: BG }} style={styles.bg} resizeMode="cover">
        <View style={styles.overlayTop} />
        <View style={styles.overlayBottom} />
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <View style={styles.brandPill}>
              <View style={styles.brandDot}><Text style={styles.brandDotText}>◎</Text></View>
              <Text style={styles.brandText}>TripPlanner</Text>
            </View>
            <Pressable onPress={() => navigation.navigate('Login')} style={({ pressed }) => [styles.explorePill, pressed && { opacity: 0.85 }]}>
              <Text style={styles.exploreText}>Explore first</Text>
            </Pressable>
          </View>

          <View style={styles.boatWrap} pointerEvents="none">
            <SleepingBoatFenn />
          </View>

          <View style={styles.bottom}>
            <Text style={styles.title}>Plan routes and stays across Nepal</Text>
            <Text style={styles.subtitle}>Compare scenic buses, flights, and lakeside guesthouses with Fenn as your travel guide.</Text>

            <Pressable onPress={() => navigation.navigate('Register')} style={({ pressed }) => [styles.primaryBtn, pressed && { backgroundColor: colors.brandStrong, transform: [{ scale: 0.98 }] }]}>
              <Text style={styles.primaryBtnText}>Get started</Text>
            </Pressable>
            <Pressable onPress={() => navigation.navigate('Login')} style={({ pressed }) => [styles.secondaryBtn, pressed && { backgroundColor: '#F0F5F2' }]}>
              <Text style={styles.secondaryBtnText}>I already have an account</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </ImageBackground>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: '#0C1B33' },
    bg: { flex: 1 },
    overlayTop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(12,27,51,0.18)' },
    overlayBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%', backgroundColor: 'rgba(12,27,51,0.55)' },
    safe: { flex: 1, justifyContent: 'space-between' },
    header: { paddingHorizontal: spacing.screenX, paddingTop: spacing.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    brandPill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 4, paddingRight: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(12,27,51,0.70)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
    brandDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
    brandDotText: { color: '#fff', fontSize: 14, fontFamily: fontFamilies.label },
    brandText: { color: '#FFFFFF', fontSize: 16, fontFamily: fontFamilies.title },
    explorePill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(12,27,51,0.65)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
    exploreText: { color: '#FFFFFF', fontSize: 13, fontFamily: fontFamilies.label },
    boatWrap: { alignItems: 'center', marginTop: 40 },
    bottom: { paddingHorizontal: spacing.screenX, paddingBottom: spacing.xl, gap: 14 },
    title: { color: '#FFFFFF', fontSize: 30, lineHeight: 36, fontFamily: fontFamilies.display, letterSpacing: -0.25 },
    subtitle: { color: 'rgba(255,255,255,0.9)', fontSize: 16, lineHeight: 24, fontFamily: fontFamilies.body, marginBottom: 8 },
    primaryBtn: { minHeight: 52, borderRadius: radii.md, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
    primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontFamily: fontFamilies.label },
    secondaryBtn: { minHeight: 52, borderRadius: radii.md, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#BCC9C5', alignItems: 'center', justifyContent: 'center' },
    secondaryBtnText: { color: '#171D1B', fontSize: 15, fontFamily: fontFamilies.label },
  });
}
