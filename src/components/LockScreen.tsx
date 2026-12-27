import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './Themed';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import AppButton from './AppButton';
import Field from './Field';
import { useAppStore } from '@/store/useAppStore';
import { useSession } from '@/store/useSession';
import { biometricInfo, biometricUnlock, deleteAccount, getAccount, lockoutSecondsLeft, login } from '@/services/auth';
import { confirm } from '@/utils/notify';
import { logger } from '@/services/logger';
import { useColors } from '@/theme';
import { DEVELOPER_CREDIT } from '@/config/brand';

/** Shown on top of the app whenever it is locked (every cold start + after auto-lock). */
export default function LockScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const settings = useAppStore(s => s.settings);
  const eraseEverything = useAppStore(s => s.eraseEverything);
  const unlock = useSession(s => s.unlock);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [bio, setBio] = useState({ available: false, label: 'Fingerprint' });

  const tryBiometric = useCallback(async (name: string) => {
    if (await biometricUnlock()) { logger.info('unlock_biometric'); unlock(name); }
  }, [unlock]);

  useEffect(() => {
    (async () => {
      const acc = await getAccount();
      const name = acc?.username ?? '';
      setUsername(name);
      setWait(await lockoutSecondsLeft());
      const info = await biometricInfo();
      setBio(info);
      if (settings.biometricEnabled && info.available && name) tryBiometric(name);
    })();
  }, [settings.biometricEnabled, tryBiometric]);

  // count down the lockout timer
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(w => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const submit = async () => {
    if (!username.trim() || !password) return setError('Enter your username and password');
    setBusy(true);
    setError('');
    const r = await login(username, password);
    setBusy(false);
    if (r.ok) { setPassword(''); logger.info('unlock_password'); unlock(username.trim()); return; }
    logger.warn('unlock_failed', r.reason);
    setPassword('');
    if (r.reason === 'locked') { setWait(r.seconds); setError(`Too many wrong attempts. Try again in ${r.seconds} s.`); }
    else if (r.reason === 'wrong') setError(`Wrong username or password · ${r.attemptsLeft} attempt${r.attemptsLeft === 1 ? '' : 's'} left`);
    else setError('No account on this phone.');
  };

  const forgot = () =>
    confirm('Forgot your password?',
      'Your data is stored only on this phone, so the password cannot be recovered. You can erase the app and set it up again — ALL bills, contacts and notes will be permanently deleted (restore later from a backup file if you have one).',
      async () => { await deleteAccount(); eraseEverything(); },
      'Erase & start over');

  const locked = wait > 0;

  return (
    <KeyboardAvoidingView style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg, zIndex: 60 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Desktop web: keep the form phone-width in the middle; the background still fills the window */}
      <View style={{ flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 18,
        paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 10 }}>
          <View style={{ width: 84, height: 84, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Image source={require('../../assets/images/splash-icon.png')} style={{ width: 68, height: 68 }} />
          </View>
          <Text style={{ fontSize: 22, fontWeight: '800', textAlign: 'center' }}>{settings.businessName || 'GramConnect Bills'}</Text>
          <Text style={{ fontSize: 14, color: colors.textMuted }}>
            {settings.ownerName ? `Welcome back, ${settings.ownerName.split(' ')[0]}` : 'Welcome back'} · Sign in to continue
          </Text>
        </View>

        <View style={{ gap: 14, backgroundColor: colors.card, padding: 18, borderRadius: 16, borderWidth: 1, borderColor: colors.border }}>
          <Field label="Username" value={username} onChangeText={v => { setUsername(v); setError(''); }}
            autoCapitalize="none" autoCorrect={false} textContentType="username" editable={!locked} />
          <Field label="Password" value={password} onChangeText={v => { setPassword(v); setError(''); }}
            secureTextEntry={!showPw} autoCapitalize="none" textContentType="password" editable={!locked}
            onSubmitEditing={submit} returnKeyType="go" />
          <Pressable onPress={() => setShowPw(s => !s)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -4 }}>
            <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={16} color={colors.textMuted} />
            <Text style={{ fontSize: 12, color: colors.textMuted, fontWeight: '600' }}>{showPw ? 'Hide' : 'Show'} password</Text>
          </Pressable>

          {error || locked ? (
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', padding: 10, borderRadius: 8, backgroundColor: colors.dangerTint }}>
              <Ionicons name={locked ? 'time-outline' : 'alert-circle-outline'} size={16} color={colors.dangerDark} />
              <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: colors.dangerDark }}>
                {locked ? `Too many wrong attempts. Try again in ${wait} s.` : error}
              </Text>
            </View>
          ) : null}

          <View style={{ flexDirection: 'row' }}>
            {busy
              ? <View style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.primary} /></View>
              : <AppButton title={locked ? `Wait ${wait} s` : 'Unlock'} variant="positive" onPress={locked ? undefined : submit} />}
          </View>

          {settings.biometricEnabled && bio.available && !locked && (
            <Pressable onPress={() => tryBiometric(username)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 6 }}>
              <Ionicons name="finger-print" size={22} color={colors.primaryDark} />
              <Text style={{ fontWeight: '700', color: colors.primaryDark }}>Unlock with {bio.label}</Text>
            </Pressable>
          )}
        </View>

        <Pressable onPress={forgot} style={{ alignItems: 'center', padding: 8 }}>
          <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Forgot password?</Text>
        </Pressable>
        <Text style={{ textAlign: 'center', fontSize: 11, color: colors.textMuted }}>🔒 Data is stored only on this phone</Text>
        <Text style={{ textAlign: 'center', fontSize: 11, color: colors.textMuted, fontWeight: '600' }}>{DEVELOPER_CREDIT}</Text>
      </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
