import { Platform, useWindowDimensions } from 'react-native';

/** Web windows at least this wide get the desktop layout (sidebar, full width). */
export const DESKTOP_MIN_WIDTH = 1024;

export function useLayout() {
    const { width } = useWindowDimensions();
    const isDesktop = Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH;
    // Side padding that keeps content at most `max` px wide; `used` = space already taken (e.g. the sidebar).
    const gutter = (max: number, used = 0) => Math.max(24, (width - used - max) / 2);
    return { isDesktop, gutter };
}