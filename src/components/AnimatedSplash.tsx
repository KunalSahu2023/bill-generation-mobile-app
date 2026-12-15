import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Text } from './Themed';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { brand } from '../theme';
import { DEVELOPER_CREDIT } from '../config/brand';

const MIN_DURATION = 6000; // ms — the animated intro runs ~6 s
const MESSAGES = ['Preparing your workspace…', 'Loading your bills…', 'Securing your data…', 'Almost ready…'];

/**
 * Branded intro shown on every cold start.
 * It begins exactly like the native splash (same green, same receipt, same size), hides the
 * native splash once drawn, animates for ~6 s, waits until `ready`, then fades out and calls onDone.
 */
export default function AnimatedSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState(0);
  const [minElapsed, setMinElapsed] = useState(false);

  // Animated values live in state (created once). With the React Compiler, reading ref.current during render is not allowed.
  const [logoScale] = useState(() => new Animated.Value(1));
  const [lift] = useState(() => new Animated.Value(0));
  const [lines] = useState(() => [0, 1, 2].map(() => new Animated.Value(0)));
  const [title] = useState(() => new Animated.Value(0));
  const [progress] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));
  const [fadeOut] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    Animated.parallel([
      // logo "pops", then moves up to make room for the text
      Animated.sequence([
        Animated.spring(logoScale, { toValue: 1.15, friction: 4, tension: 80, useNativeDriver: true }),
        Animated.spring(logoScale, { toValue: 1, friction: 5, useNativeDriver: true }),
        Animated.timing(lift, { toValue: 1, duration: 700, easing: ease, useNativeDriver: true }),
      ]),
      // receipt lines "print" one by one
      Animated.sequence([
        Animated.delay(900),
        Animated.stagger(260, lines.map(v => Animated.timing(v, { toValue: 1, duration: 420, easing: ease, useNativeDriver: true }))),
      ]),
      // app name + tagline
      Animated.sequence([Animated.delay(1500), Animated.timing(title, { toValue: 1, duration: 800, easing: ease, useNativeDriver: true })]),
      // progress bar fills over the whole intro
      Animated.timing(progress, { toValue: 1, duration: MIN_DURATION - 300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]).start();

    // soft glow pulsing behind the logo
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ])).start();

    const msgTimer = setInterval(() => setMsg(m => Math.min(m + 1, MESSAGES.length - 1)), MIN_DURATION / MESSAGES.length);
    const doneTimer = setTimeout(() => setMinElapsed(true), MIN_DURATION);
    return () => { clearInterval(msgTimer); clearTimeout(doneTimer); };
  }, [lift, lines, logoScale, progress, pulse, title]);

  // finish only when the intro has played AND the app data/login are loaded
  useEffect(() => {
    if (!minElapsed || !ready) return;
    Animated.timing(fadeOut, { toValue: 0, duration: 450, useNativeDriver: true }).start(() => onDone());
  }, [minElapsed, ready, fadeOut, onDone]);

  const translateY = lift.interpolate({ inputRange: [0, 1], outputRange: [0, -70] });
  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0.05] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: fadeOut }]}
      // the native splash is still on top until our first frame is drawn — then swap seamlessly
      onLayout={() => { SplashScreen.hideAsync().catch(() => {}); }}>
      <Animated.View style={{ alignItems: 'center', transform: [{ translateY }] }}>
        <View style={{ width: 120, height: 120, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[styles.glow, { opacity: glowOpacity, transform: [{ scale: glowScale }] }]} />
          <Animated.Image source={require('../../assets/images/splash-icon.png')}
            style={{ width: 120, height: 120, transform: [{ scale: logoScale }] }} />
        </View>

        {/* printed lines under the receipt */}
        <View style={{ marginTop: 14, gap: 6, alignItems: 'center' }}>
          {lines.map((v, i) => (
            <Animated.View key={i} style={{
              width: [72, 56, 40][i], height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.75)',
              opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }, { scaleX: v }],
            }} />
          ))}
        </View>

        <Animated.View style={{ marginTop: 26, alignItems: 'center', opacity: title,
          transform: [{ translateY: title.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
          <Text style={styles.name}>GramConnect Bills</Text>
          <Text style={styles.tagline}>Billing · Reminders · Notes</Text>
        </Animated.View>
      </Animated.View>

      <View style={[styles.footer, { bottom: 40 + insets.bottom }]}>
        <View style={styles.track}>
          <Animated.View style={[styles.bar, { transform: [{ scaleX: progress }] }]} />
        </View>
        <Text style={styles.msg}>{MESSAGES[msg]}</Text>
        <Text style={styles.secure}>🔒 Your data stays on this phone</Text>
        <Text style={styles.credit}>{DEVELOPER_CREDIT}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: brand, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  glow: { position: 'absolute', width: 170, height: 170, borderRadius: 85, backgroundColor: '#FFFFFF' },
  name: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', letterSpacing: 0.3 },
  tagline: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: '500', marginTop: 6, letterSpacing: 0.5 },
  footer: { position: 'absolute', left: 40, right: 40, alignItems: 'center', gap: 10 },
  track: { width: '100%', height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  // scaleX from the left edge (transformOrigin) so the bar fills left → right
  bar: { width: '100%', height: 4, borderRadius: 2, backgroundColor: '#FFFFFF', transformOrigin: 'left' },
  msg: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  secure: { color: 'rgba(255,255,255,0.75)', fontSize: 11 },
  credit: { color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '600', marginTop: 2, letterSpacing: 0.3 },
});
