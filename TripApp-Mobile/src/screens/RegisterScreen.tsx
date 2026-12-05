import { useMemo, useState } from 'react';
import { ImageBackground, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import FoxMascot from '../components/FoxMascot';
import HummingbirdLoader from '../components/HummingbirdLoader';
import { fontFamilies, radii, spacing, useAppTheme, type ThemeColors } from '../theme';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;
const BG = 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80';

export function RegisterScreen({ navigation }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName || !trimmedEmail || !password || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreed) {
      setError('Please agree to the Terms and Privacy Policy.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await register(trimmedName, trimmedEmail, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <ImageBackground source={{ uri: BG }} style={styles.bg} resizeMode="cover">
        <View style={styles.overlay} />
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bounces={false}>
              <View style={styles.topBar}>
                <Pressable onPress={() => navigation.navigate('GetStarted')} style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel="Back">
                  <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
                </Pressable>
                <Text style={styles.brand}>TripPlanner</Text>
              </View>

              <View style={styles.heroBlock}>
                <View style={styles.heroRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>Create account</Text>
                    <Text style={styles.subtitle}>Start planning with Fenn.</Text>
                  </View>
                  <FoxMascot pose="idle" size={84} decorative />
                </View>
              </View>

              <View style={styles.card}>
                <Field label="Full name" styles={styles} colors={colors}>
                  <TextInput style={styles.inputPlain} value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={colors.muted} autoCapitalize="words" textContentType="name" />
                </Field>

                <Field label="Email" styles={styles} colors={colors}>
                  <View style={styles.inputWrap}>
                    <Ionicons name="mail-outline" size={18} color={colors.muted} style={styles.inputIcon} />
                    <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="you@email.com" placeholderTextColor={colors.muted} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" />
                  </View>
                </Field>

                <Field label="Password" styles={styles} colors={colors}>
                  <View style={styles.inputWrap}>
                    <Ionicons name="lock-closed-outline" size={18} color={colors.muted} style={styles.inputIcon} />
                    <TextInput style={[styles.input, { paddingRight: 44 }]} value={password} onChangeText={setPassword} placeholder="At least 8 characters" placeholderTextColor={colors.muted} secureTextEntry={!showPassword} textContentType="newPassword" />
                    <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn} accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
                      <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
                    </Pressable>
                  </View>
                </Field>

                <Field label="Confirm password" styles={styles} colors={colors}>
                  <View style={styles.inputWrap}>
                    <Ionicons name="shield-checkmark-outline" size={18} color={colors.muted} style={styles.inputIcon} />
                    <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Repeat password" placeholderTextColor={colors.muted} secureTextEntry={!showPassword} textContentType="newPassword" />
                  </View>
                </Field>

                <Pressable style={styles.termsRow} onPress={() => setAgreed((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
                  <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
                    {agreed ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
                  </View>
                  <Text style={styles.termsText}>I agree to the Terms and Privacy Policy</Text>
                </Pressable>

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <Pressable
                  style={({ pressed }) => [styles.primaryButton, pressed && !loading && { backgroundColor: colors.brandStrong, transform: [{ scale: 0.98 }] }, loading && styles.primaryButtonDisabled]}
                  onPress={handleRegister}
                  disabled={loading}
                  accessibilityRole="button"
                >
                  {loading ? <HummingbirdLoader size={20} /> : <Text style={styles.primaryButtonText}>Create account</Text>}
                </Pressable>
              </View>

              <Pressable onPress={() => navigation.navigate('Login')} style={styles.footerLink} accessibilityRole="button">
                <Text style={styles.footerText}>Have an account? <Text style={styles.footerAccent}>Sign in</Text></Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </ImageBackground>
    </View>
  );
}

function Field({ label, children, styles }: { label: string; children: React.ReactNode; styles: ReturnType<typeof createStyles>; colors: ThemeColors }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: '#0C1B33' },
    bg: { flex: 1 },
    overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(12,27,51,0.45)' },
    safe: { flex: 1 },
    flex: { flex: 1 },
    content: { paddingHorizontal: spacing.screenX, paddingTop: spacing.md, paddingBottom: spacing.xl, gap: 16, flexGrow: 1 },
    topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(12,27,51,0.65)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    brand: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontFamily: fontFamilies.label },
    heroBlock: { paddingTop: 4 },
    heroRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
    title: { color: '#FFFFFF', fontSize: 30, lineHeight: 36, fontFamily: fontFamilies.display },
    subtitle: { color: 'rgba(255,255,255,0.9)', fontSize: 16, lineHeight: 24, fontFamily: fontFamilies.body, marginTop: 4 },
    card: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.xl, gap: spacing.md, borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
    field: { gap: 6 },
    label: { color: colors.ink, fontSize: 13, fontFamily: fontFamilies.label },
    inputWrap: { position: 'relative', justifyContent: 'center' },
    inputIcon: { position: 'absolute', left: 12, zIndex: 1 },
    input: { minHeight: 52, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: '#F0F5F2', paddingLeft: 40, paddingRight: 14, color: colors.ink, fontSize: 16, fontFamily: fontFamilies.body },
    inputPlain: { minHeight: 52, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: '#F0F5F2', paddingHorizontal: 14, color: colors.ink, fontSize: 16, fontFamily: fontFamilies.body },
    eyeBtn: { position: 'absolute', right: 10, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
    termsRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
    checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
    checkboxChecked: { backgroundColor: colors.brand, borderColor: colors.brand },
    termsText: { flex: 1, color: colors.body, fontSize: 13, fontFamily: fontFamilies.body },
    error: { color: colors.danger, fontSize: 13, fontFamily: fontFamilies.body },
    primaryButton: { marginTop: 4, minHeight: 52, borderRadius: radii.md, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
    primaryButtonDisabled: { opacity: 0.65 },
    primaryButtonText: { color: colors.onBrand, fontSize: 15, fontFamily: fontFamilies.label },
    footerLink: { alignItems: 'center', paddingVertical: 8 },
    footerText: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontFamily: fontFamilies.body },
    footerAccent: { color: colors.mint, fontFamily: fontFamilies.label },
  });
}
