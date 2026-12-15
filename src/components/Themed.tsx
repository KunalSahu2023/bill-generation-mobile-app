import { Text as RNText, TextInput as RNTextInput, TextInputProps, TextProps } from 'react-native';
import { useColors, useIsDark } from '../theme';

/**
 * Drop-in replacements for React Native's Text / TextInput.
 * RN text is black by default, which would be invisible in dark mode — these default to the theme colours.
 * A colour passed in `style` still wins.
 */
export function Text({ style, ...rest }: TextProps) {
  const colors = useColors();
  return <RNText style={[{ color: colors.text }, style]} {...rest} />;
}

export function TextInput({ style, ...rest }: TextInputProps) {
  const colors = useColors();
  const dark = useIsDark();
  return (
    <RNTextInput placeholderTextColor={colors.textMuted} keyboardAppearance={dark ? 'dark' : 'light'}
      style={[{ color: colors.text }, style]} {...rest} />
  );
}
