import { View, ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../theme';

/**
 * Fixed action bar at the bottom of a screen (Save / Cancel …).
 * Adds the phone's bottom safe area so Android's navigation buttons
 * (3-button bar or gesture handle) and the iPhone home indicator never cover it.
 */
export default function BottomBar({ style, ...rest }: ViewProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[{
        flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12,
        paddingBottom: 12 + insets.bottom,
        backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border,
      }, style]}
      {...rest}
    />
  );
}
