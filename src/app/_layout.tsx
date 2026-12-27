import { useCallback, useEffect, useRef, useState } from 'react';
import { Appearance, AppState, Platform, Pressable, View } from 'react-native';
import { Text } from '@/components/Themed';
import { DarkTheme, DefaultTheme, ErrorBoundaryProps, Stack, ThemeProvider, router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import AnimatedSplash from '@/components/AnimatedSplash';
import LockScreen from '@/components/LockScreen';
import Onboarding from '@/components/Onboarding';
import { useAppStore } from '@/store/useAppStore';
import { useHydrated } from '@/store/useHydrated';
import { useSession } from '@/store/useSession';
import { configureNotifications, onReminderTap, syncReminders } from '@/services/notifications';
import { installErrorLogging, logger, shareLogs } from '@/services/logger';
import { IS_DEMO } from '@/config/variant';
import { useColors, useIsDark } from '@/theme';
import { useLayout } from '@/hooks/useLayout';

const IS_WEB = Platform.OS === 'web';

// Record crashes and unhandled errors from the very first moment (see Settings → Help & support).
installErrorLogging();

// Keep the native splash up until our animated splash has drawn its first frame (docs: call at module scope).
SplashScreen.preventAutoHideAsync().catch(() => {});

/** Re-schedules local reminders whenever bills or reminder settings change (only after setup). */
function ReminderSync() {
  const bills = useAppStore(s => s.bills);
  const prefs = useAppStore(s => s.reminderPrefs);

  useEffect(() => {
    configureNotifications();
    return onReminderTap(billId => router.push(`/bill/${billId}`));
  }, []);

  useEffect(() => {
    // small delay so rapid edits (typing, toggling) schedule only once
    const t = setTimeout(() => {
      syncReminders(bills, prefs)
        .then(n => logger.info('reminders_synced', `scheduled=${n}`))
        .catch(e => logger.error('reminders_sync_failed', e));
    }, 800);
    return () => clearTimeout(t);
  }, [bills, prefs]);

  return null;
}

/**
 * Applies Settings → Appearance to the whole app. 'system' = follow the phone (default).
 * Appearance.setColorScheme also switches native parts (keyboard, alerts, date pickers, switches).
 */
function ThemeSync() {
  const mode = useAppStore(s => s.settings.themeMode ?? 'system');
  useEffect(() => {
    // native only: react-native-web has no setColorScheme (colours still switch via useColors)
    if (typeof Appearance.setColorScheme === 'function') {
      Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
    }
  }, [mode]);
  return null;
}

/** Locks the app after it has been in the background longer than Settings → Auto-lock. */
function AutoLock() {
  const autoLockSeconds = useAppStore(s => s.settings.autoLockSeconds);
  const lock = useSession(s => s.lock);
  const leftAt = useRef<number | null>(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background') {
        leftAt.current = Date.now();
        if (autoLockSeconds === 0) { lock(); logger.info('auto_locked'); }
      } else if (state === 'active' && leftAt.current !== null) {
        if ((Date.now() - leftAt.current) / 1000 >= autoLockSeconds) { lock(); logger.info('auto_locked'); }
        leftAt.current = null;
      }
    });
    return () => sub.remove();
  }, [autoLockSeconds, lock]);

  return null;
}

export default function RootLayout() {
  const colors = useColors();
  const isDark = useIsDark();
  // navigation headers, tab bar and screen backgrounds use the same palette
  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme : DefaultTheme).colors,
      primary: colors.primary, background: colors.bg, card: colors.card,
      text: colors.text, border: colors.border,
    },
  };
  const hydrated = useHydrated();
    // Load the icon font before the app shows. If it fails, write it ti the diagnostic log
    // instead of silently showing blank icons.
    const [iconsLoaded, iconsError] = useFonts(Ionicons.font);
    useEffect(() => {
      if(iconsError) logger.error('icon_font_load_failed', iconsError);
    }, [iconsError]);
  const appReady = hydrated && (iconsLoaded || !!iconsError);
  const onboarded = useAppStore(s => s.onboarded);
  const unlocked = useSession(s => s.unlocked);
  const [splashDone, setSplashDone] = useState(false);
  const finishSplash = useCallback(() => setSplashDone(true), []);

  const { isDesktop, gutter } = useLayout();
  // Phone-width column only for mid-size web windows; real desktops use the full window.
  const framed = IS_WEB && !isDesktop;
  // while a layer (splash / onboarding / lock) is on top, hide the app from screen readers too
  const covered = !splashDone || !hydrated || !onboarded || !unlocked;

  return (
    <ThemeProvider value={navTheme}>
    {/* Desktop browsers: show the app in a centred phone-width column instead of stretching it */}
    <View style={IS_WEB ? { flex: 1, alignItems: 'center', backgroundColor: isDark ? '#050506' : '#E9EAEC' } : { flex: 1 }}>
    <View style={[{ flex: 1, width: '100%', backgroundColor: colors.bg }, framed && {
      maxWidth: 480, borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border, overflow: 'hidden',
    }]}>

      <StatusBar style={!splashDone || isDark ? 'light' : 'dark'} />
      {hydrated && <ThemeSync />}
      {/* The app is always mounted underneath, so navigation and reminder taps work; layers cover it until allowed. */}
      {!IS_DEMO && hydrated && onboarded && unlocked && <ReminderSync />}
      {!IS_DEMO && hydrated && onboarded && <AutoLock />}
      <View style={{ flex: 1 }} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={covered}>
      <Stack screenOptions={{ headerShadowVisible: false, headerStyle: { backgroundColor: colors.card },
      contentStyle: isDesktop ? { paddingHorizontal: gutter(820) }: undefined }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, contentStyle: undefined }} />
        <Stack.Screen name="bill/[id]" options={{ title: 'Bill' }} />
        <Stack.Screen name="bill/new" options={{ title: 'New Bill', presentation: 'modal' }} />
        <Stack.Screen name="bill/payment" options={{ title: 'Record Payment', presentation: 'modal' }} />
        <Stack.Screen name="contacts/index" options={{ title: 'Contacts' }} />
        <Stack.Screen name="contacts/edit" options={{ title: 'Contact', presentation: 'modal' }} />
        <Stack.Screen name="advances/index" options={{ title: 'Advances' }} />
        <Stack.Screen name="advances/new" options={{ title: 'Record Advance', presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      </View>

      {!IS_DEMO && splashDone && hydrated && !onboarded && (
        <Onboarding onDone={() => { if (router.canDismiss()) router.dismissAll(); router.replace('/'); }} />
      )}
      {!IS_DEMO && splashDone && hydrated && onboarded && !unlocked && <LockScreen />}
      {!splashDone && <AnimatedSplash ready={appReady} onDone={finishSplash} />}
    </View>
    </View>
    </ThemeProvider>
  );
}

/**
 * Shown by Expo Router if any screen crashes. The error is written to the diagnostic log,
 * and the user can send the report to the developer.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const colors = useColors();
  useEffect(() => { logger.error('screen_crash', error); }, [error]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14, backgroundColor: colors.bg }}>
      <Ionicons name="warning-outline" size={48} color={colors.warningDark} />
      <Text style={{ fontSize: 20, fontWeight: '800', textAlign: 'center' }}>Something went wrong</Text>
      <Text style={{ fontSize: 14, color: colors.textMuted, textAlign: 'center' }}>
        Your data is safe on this phone. Please try again. If it keeps happening, send the error report to your support contact.
      </Text>
      <Pressable onPress={retry} style={{ marginTop: 8, paddingHorizontal: 28, height: 48, borderRadius: 10, justifyContent: 'center', backgroundColor: colors.primary }}>
        <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Try again</Text>
      </Pressable>
      <Pressable onPress={() => { shareLogs().catch(() => {}); }} style={{ paddingHorizontal: 20, height: 44, justifyContent: 'center' }}>
        <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>Send error report</Text>
      </Pressable>
    </View>
  );
}
