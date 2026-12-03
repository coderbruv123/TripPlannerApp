import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, LinearGradient, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import HummingbirdLoader from '../components/HummingbirdLoader';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { radii, shadows, spacing, typography, useAppTheme, type ThemeColors } from '../theme';
import type { RootStackParamList } from '../navigation/types';

// LinearGradient isn't a RN core component — use View with a gradient simulation via style.
// If expo-linear-gradient is installed it can be swapped in; for now we use a layered View approach.
import { StyleSheet as RNStyleSheet } from 'react-native';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await login(trimmedEmail, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        {/* Hero — layered gradient simulation */}
        <View style={styles.hero}>
          {/* Deep navy base */}
          <View style={styles.heroBase} />
          {/* Teal glow at bottom */}
          <View style={styles.heroGlow} />
          {/* Mountain silhouette SVG-style shapes */}
          <View style={styles.mountainBack} />
          <View style={styles.mountainFront} />

          <SafeAreaView edges={['top']} style={styles.heroSafeArea}>
            <View style={styles.heroContent}>
              <View style={styles.brandBadge}>
                <Text style={styles.brandBadgeText}>TRIPPLANNER</Text>
              </View>
              <Text style={styles.heroTitle}>Your next{'\n'}journey starts{'\n'}here</Text>
              <Text style={styles.heroSubtitle}>
                Discover places, compare routes,{'\n'}and travel beautifully.
              </Text>
            </View>
          </SafeAreaView>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.formWrap}
        >
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSubtitle}>Sign in to pick up where you left off.</Text>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={colors.placeholder}
                autoCapitalize="none"
                keyboardType="email-address"
                textContentType="emailAddress"
                autoComplete="email"
                style={styles.input}
                editable={!loading}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor={colors.placeholder}
                secureTextEntry
                textContentType="password"
                autoComplete="password"
                style={styles.input}
                editable={!loading}
                onSubmitEditing={handleLogin}
                returnKeyType="go"
              />
            </View>

            <Pressable style={styles.forgotAction} onPress={() => {}} disabled={loading}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && !loading && styles.primaryButtonPressed,
                loading && styles.buttonDisabled,
              ]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <HummingbirdLoader size={26} color={colors.onBrand} />
              ) : (
                <Text style={styles.primaryButtonText}>Sign in</Text>
              )}
            </Pressable>
          </View>

          <Pressable
            style={styles.secondaryAction}
            onPress={() => navigation.navigate('Register')}
            disabled={loading}
          >
            <Text style={styles.secondaryActionText}>
              New to TripPlanner?{' '}
              <Text style={styles.secondaryActionLink}>Create an account</Text>
            </Text>
          </Pressable>
        </KeyboardAvoidingView>
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    scrollContent: { flexGrow: 1 },

    // Hero
    hero: { minHeight: 320, position: 'relative', overflow: 'hidden' },
    heroBase: {
      position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
      backgroundColor: colors.heroStart,
    },
    heroGlow: {
      position: 'absolute', bottom: 0, left: 0, right: 0, height: '60%',
      backgroundColor: colors.heroEnd,
      opacity: 0.55,
    },
    mountainBack: {
      position: 'absolute', bottom: 30, left: -20, right: -20,
      height: 120,
      backgroundColor: colors.heroStart,
      opacity: 0.7,
      borderTopLeftRadius: 90,
      borderTopRightRadius: 60,
      transform: [{ scaleX: 1.3 }],
    },
    mountainFront: {
      position: 'absolute', bottom: 0, left: -10, right: -10,
      height: 80,
      backgroundColor: colors.heroStart,
      borderTopLeftRadius: 60,
      borderTopRightRadius: 100,
      transform: [{ scaleX: 1.1 }],
    },
    heroSafeArea: { flex: 1 },
    heroContent: {
      paddingHorizontal: spacing.screenX,
      paddingTop: spacing.xl,
      paddingBottom: 56,
    },
    brandBadge: {
      alignSelf: 'flex-start',
      backgroundColor: 'rgba(255,255,255,0.14)',
      borderColor: 'rgba(255,255,255,0.22)',
      borderWidth: 1,
      paddingHorizontal: 14,
      paddingVertical: 5,
      borderRadius: radii.pill,
      marginBottom: spacing.lg,
    },
    brandBadgeText: { ...typography.overline, color: '#FFFFFF' },
    heroTitle: {
      fontSize: 36,
      lineHeight: 44,
      fontWeight: '700',
      color: '#FFFFFF',
      marginBottom: spacing.sm,
    },
    heroSubtitle: {
      ...typography.body,
      color: 'rgba(255,255,255,0.80)',
    },

    // Form
    formWrap: {
      paddingHorizontal: spacing.screenX,
      marginTop: -28,
      paddingBottom: spacing.xxxl,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.xl,
      padding: spacing.xl,
      borderWidth: 1,
      borderColor: colors.lineSoft,
      shadowColor: colors.cardShadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 1,
      shadowRadius: 24,
      elevation: 8,
    },
    cardTitle: {
      fontSize: 24,
      lineHeight: 30,
      fontWeight: '700',
      color: colors.ink,
      marginBottom: spacing.xs,
    },
    cardSubtitle: { ...typography.body, color: colors.body, marginBottom: spacing.xl },
    errorBox: {
      backgroundColor: 'rgba(217,45,32,0.08)',
      borderColor: 'rgba(217,45,32,0.28)',
      borderWidth: 1,
      borderRadius: radii.md,
      padding: spacing.md,
      marginBottom: spacing.lg,
    },
    errorText: { ...typography.caption, color: colors.danger, lineHeight: 20 },
    field: { marginBottom: spacing.lg },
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
    forgotAction: {
      alignSelf: 'flex-end',
      marginBottom: spacing.lg,
      minHeight: 44,
      justifyContent: 'center',
    },
    forgotText: { ...typography.label, color: colors.brand },
    primaryButton: {
      backgroundColor: colors.brand,
      borderRadius: radii.md,
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryButtonPressed: { backgroundColor: colors.brandStrong },
    buttonDisabled: { opacity: 0.65 },
    primaryButtonText: { ...typography.bodyStrong, color: colors.onBrand },
    secondaryAction: {
      marginTop: spacing.xl,
      alignItems: 'center',
      minHeight: 44,
      justifyContent: 'center',
    },
    secondaryActionText: { ...typography.body, color: colors.body, fontSize: 15 },
    secondaryActionLink: { color: colors.brand, fontWeight: '700' },
  });
}
