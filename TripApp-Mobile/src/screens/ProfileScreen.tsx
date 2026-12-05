import { useEffect, useMemo, useState } from 'react';
import { ImageBackground, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as authApi from '../api/auth';
import { useAuth } from '../auth/AuthContext';
import FoxMascot from '../components/FoxMascot';
import HummingbirdLoader from '../components/HummingbirdLoader';
import { fontFamilies, radii, spacing, useAppTheme, type ThemeColors } from '../theme';

const HERO = 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80';

type ProfileForm = { fullName: string; nickname: string; email: string; phone: string; address: string; occupation: string; location: string };
const EMPTY_FORM: ProfileForm = { fullName: '', nickname: '', email: '', phone: '', address: '', occupation: '', location: '' };

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function mapUserToForm(user: authApi.AuthUser | { username: string; email: string; nickname?: string | null; phone?: string | null; address?: string | null; occupation?: string | null; location?: string | null }): ProfileForm {
  return {
    fullName: user.username ?? '',
    nickname: user.nickname ?? '',
    email: user.email ?? '',
    phone: user.phone ?? '',
    address: user.address ?? '',
    occupation: user.occupation ?? '',
    location: user.location ?? '',
  };
}

export function ProfileScreen() {
  const { colors, mode, toggleMode } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { user, logout, refreshUser } = useAuth();
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showAccount, setShowAccount] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingProfile(true);
      setError(null);
      try {
        const me = await authApi.getMe();
        if (!cancelled) setForm(mapUserToForm(me));
      } catch {
        if (!cancelled) {
          if (user) setForm(mapUserToForm(user));
          else setError('Could not load your profile.');
        }
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  const initials = useMemo(() => getInitials(form.fullName || user?.username || 'Traveler'), [form.fullName, user?.username]);

  const onSaveProfile = async () => {
    setSavingProfile(true);
    setError(null);
    setSuccess(null);
    try {
      const result = await authApi.updateProfile({
        username: form.fullName.trim() || undefined,
        email: form.email.trim() || undefined,
        nickname: form.nickname.trim() || undefined,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
        occupation: form.occupation.trim() || undefined,
        location: form.location.trim() || undefined,
      });
      if (!result.success) { setError(result.message || 'Could not save profile.'); return; }
      if (result.data) setForm(mapUserToForm(result.data));
      await refreshUser();
      setSuccess('Profile saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const onChangePassword = async () => {
    setPasswordError(null);
    setPasswordSuccess(null);
    if (!currentPassword || !newPassword || !confirmNewPassword) { setPasswordError('Fill in all password fields.'); return; }
    if (newPassword.length < 8) { setPasswordError('New password must be at least 8 characters.'); return; }
    if (newPassword !== confirmNewPassword) { setPasswordError('New passwords do not match.'); return; }
    setChangingPassword(true);
    try {
      const result = await authApi.changePassword({ currentPassword, newPassword, confirmNewPassword });
      if (!result.success) { setPasswordError(result.message || 'Could not change password.'); return; }
      setCurrentPassword(''); setNewPassword(''); setConfirmNewPassword('');
      setPasswordSuccess(result.message || 'Password changed.');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Could not change password.');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} bounces={false}>
        <ImageBackground source={{ uri: HERO }} style={styles.hero} resizeMode="cover">
          <View style={styles.heroOverlay} />
          <View style={styles.heroFenn}><FoxMascot pose="idle" size={84} decorative /></View>
        </ImageBackground>

        <View style={styles.content}>
          <View style={styles.identityCard}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.name}>{form.fullName || user?.username || 'Traveler'}</Text>
              <Text style={styles.email}>{form.email || user?.email || ''}</Text>
              <Text style={styles.role}>{user?.role || 'Explorer'}</Text>
            </View>
          </View>

          <View style={styles.group}>
            <Row label="Dark mode" subtitle="Switch the app theme">
              <Switch value={mode === 'dark'} onValueChange={toggleMode} trackColor={{ false: '#D6DBD9', true: colors.brand }} thumbColor="#FFFFFF" />
            </Row>
            <Pressable style={styles.row} onPress={() => setShowAccount((v) => !v)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>Account details</Text>
                <Text style={styles.rowSub}>Edit your profile information</Text>
              </View>
              <Ionicons name={showAccount ? 'chevron-up' : 'chevron-down'} size={20} color={colors.muted} />
            </Pressable>
          </View>

          {showAccount ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Profile</Text>
              {loadingProfile ? <HummingbirdLoader size={20} /> : null}
              {error ? <Text style={styles.error}>{error}</Text> : null}
              {success ? <Text style={styles.success}>{success}</Text> : null}
              {(['fullName', 'nickname', 'email', 'phone', 'location', 'occupation', 'address'] as const).map((key) => (
                <View key={key} style={styles.field}>
                  <Text style={styles.label}>{key === 'fullName' ? 'Full name' : key.charAt(0).toUpperCase() + key.slice(1)}</Text>
                  <TextInput
                    style={styles.input}
                    value={form[key]}
                    onChangeText={(v) => setForm((p) => ({ ...p, [key]: v }))}
                    placeholder={key === 'fullName' ? 'Your name' : `Your ${key}`}
                    placeholderTextColor={colors.muted}
                    autoCapitalize={key === 'email' ? 'none' : 'words'}
                    keyboardType={key === 'email' ? 'email-address' : key === 'phone' ? 'phone-pad' : 'default'}
                  />
                </View>
              ))}
              <Pressable onPress={onSaveProfile} disabled={savingProfile} style={({ pressed }) => [styles.primaryBtn, pressed && { backgroundColor: colors.brandStrong }, savingProfile && { opacity: 0.7 }]}>
                <Text style={styles.primaryBtnText}>{savingProfile ? 'Saving...' : 'Save profile'}</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Password</Text>
            {passwordError ? <Text style={styles.error}>{passwordError}</Text> : null}
            {passwordSuccess ? <Text style={styles.success}>{passwordSuccess}</Text> : null}
            <Field label="Current password" value={currentPassword} onChangeText={setCurrentPassword} placeholder="Current password" secure colors={colors} styles={styles} />
            <Field label="New password" value={newPassword} onChangeText={setNewPassword} placeholder="At least 8 characters" secure colors={colors} styles={styles} />
            <Field label="Confirm new password" value={confirmNewPassword} onChangeText={setConfirmNewPassword} placeholder="Repeat new password" secure colors={colors} styles={styles} />
            <Pressable onPress={onChangePassword} disabled={changingPassword} style={({ pressed }) => [styles.secondaryBtn, pressed && { backgroundColor: '#F0F5F2' }, changingPassword && { opacity: 0.7 }]}>
              <Text style={styles.secondaryBtnText}>{changingPassword ? 'Changing...' : 'Change password'}</Text>
            </Pressable>
          </View>

          <View style={styles.group}>
            <Pressable style={styles.row} onPress={() => void logout()} accessibilityRole="button">
              <Text style={[styles.rowLabel, { color: colors.danger }]}>Sign out</Text>
              <Ionicons name="log-out-outline" size={20} color={colors.danger} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Row({ label, subtitle, children }: { label: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#171D1B', fontSize: 15, fontFamily: fontFamilies.label }}>{label}</Text>
        {subtitle ? <Text style={{ color: '#6D7A76', fontSize: 13, fontFamily: fontFamilies.body, marginTop: 2 }}>{subtitle}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function Field({ label, value, onChangeText, placeholder, secure, colors, styles }: { label: string; value: string; onChangeText: (v: string) => void; placeholder: string; secure?: boolean; colors: ThemeColors; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} secureTextEntry={secure} autoCapitalize="none" />
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    hero: { height: 210, backgroundColor: colors.navy, justifyContent: 'flex-end' },
    heroOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(12,27,51,0.15)' },
    heroFenn: { position: 'absolute', top: 40, right: 20 },
    content: { paddingHorizontal: spacing.screenX, marginTop: -28, gap: 16 },
    identityCard: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: 16, borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)', flexDirection: 'row', alignItems: 'center', gap: 14, shadowColor: '#0C1B33', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
    avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(45,212,191,0.2)', alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: colors.brand, fontSize: 18, fontFamily: fontFamilies.title },
    name: { color: colors.ink, fontSize: 16, fontFamily: fontFamilies.title },
    email: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body },
    role: { color: colors.brand, fontSize: 12, fontFamily: fontFamilies.label, marginTop: 2 },
    group: { backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)', overflow: 'hidden' },
    row: { paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: colors.lineSoft },
    rowLabel: { color: colors.ink, fontSize: 15, fontFamily: fontFamilies.label },
    rowSub: { color: colors.muted, fontSize: 13, fontFamily: fontFamilies.body, marginTop: 2 },
    card: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: 16, borderWidth: 1, borderColor: 'rgba(188,201,197,0.6)', gap: 12 },
    cardTitle: { color: colors.ink, fontSize: 16, fontFamily: fontFamilies.title },
    field: { gap: 6 },
    label: { color: colors.ink, fontSize: 13, fontFamily: fontFamilies.label },
    input: { minHeight: 48, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: '#F0F5F2', paddingHorizontal: 14, color: colors.ink, fontSize: 15, fontFamily: fontFamilies.body },
    primaryBtn: { minHeight: 48, borderRadius: radii.md, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
    primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontFamily: fontFamilies.label },
    secondaryBtn: { minHeight: 48, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
    secondaryBtnText: { color: colors.ink, fontSize: 15, fontFamily: fontFamilies.label },
    error: { color: colors.danger, fontSize: 13, fontFamily: fontFamilies.body },
    success: { color: colors.brand, fontSize: 13, fontFamily: fontFamilies.body },
  });
}
