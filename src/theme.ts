import { useColorScheme } from 'react-native';
import { useAppStore } from './store/useAppStore';

/**
 * Light and dark palettes with the SAME keys, so every screen just reads `colors.x`.
 * Screens get the active palette from the useColors() hook (re-renders when the theme changes).
 */
export const lightColors = {
  primary: '#00AB4E', primaryDark: '#106B36', primaryTint: '#EFFEF4',
  text: '#18181B', textMuted: '#71717A', border: '#E4E4E7',
  bg: '#F9F9F9', card: '#FFFFFF', control: '#F6F6F6', hero: '#18181B',
  danger: '#DC2626', dangerDark: '#B91C1C', dangerTint: '#FEF2F2', dangerBorder: '#FECACA',
  warningDark: '#92610E', warningTint: '#FFF8EB', warningBorder: '#FDD28A',
  infoDark: '#0369A1', infoTint: '#F0F9FF',
  advanceDark: '#6D28D9', advanceTint: '#F5F3FF', advanceBorder: '#DDD6FE',
  neutralDark: '#52525B', neutralTint: '#F4F4F5',
  chartMuted: '#D4D4D8',
  // dark "primary" button (Generate bill, Continue …)
  buttonBg: '#18181B', buttonText: '#FFFFFF',
};

export type Palette = typeof lightColors;

export const darkColors: Palette = {
  primary: '#00AB4E', primaryDark: '#4ADE80', primaryTint: '#0F2A1B',
  text: '#F4F4F5', textMuted: '#A1A1AA', border: '#2E2E33',
  bg: '#0B0B0D', card: '#17171A', control: '#232327', hero: '#1E1E22',
  danger: '#F87171', dangerDark: '#FCA5A5', dangerTint: '#33141A', dangerBorder: '#5B1F26',
  warningDark: '#FBBF24', warningTint: '#2E2309', warningBorder: '#5C4510',
  infoDark: '#7DD3FC', infoTint: '#0B2230',
  advanceDark: '#C4B5FD', advanceTint: '#211A36', advanceBorder: '#3F3366',
  neutralDark: '#D4D4D8', neutralTint: '#232327',
  chartMuted: '#3F3F46',
  buttonBg: '#F4F4F5', buttonText: '#18181B',
};

/** Brand green, the same in both themes (splash, icons). */
export const brand = '#00AB4E';

/**
 * 'light' | 'dark' actually in use: Settings → Appearance (System / Light / Dark),
 * where System follows the phone. Works on every platform, including web.
 */
export function useIsDark() {
  const system = useColorScheme();
  const mode = useAppStore(s => s.settings.themeMode ?? 'system');
  return mode === 'system' ? system === 'dark' : mode === 'dark';
}

/** Active palette — re-renders the component when the theme changes. */
export function useColors(): Palette {
  return useIsDark() ? darkColors : lightColors;
}

export const radius = { sm: 8, md: 10, lg: 12, pill: 9999 };
export const spacing = (n: number) => n * 4;
