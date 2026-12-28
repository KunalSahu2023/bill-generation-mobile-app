import { Platform, View, ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../theme';

/**
 * Fixed action bar at the bottom of a screen (Save / Cancel …).
 * Adds the phone's bottom safe area so Android's navigation buttons
 * (3-button bar or gesture handle) and the iPhone home indicator never cover it.
 * Web builds also reserve extra bottom space for browser or hosting banners.
 */
export default function BottomBar({ style, ...rest }: ViewProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === 'web'
    ? 72
    : 12 + insets.bottom;

  return (
    <View
      style={[{
        flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12,
        paddingBottom: bottomPadding,
        backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border,
      }, style]}
      {...rest}
    />
  );
}
