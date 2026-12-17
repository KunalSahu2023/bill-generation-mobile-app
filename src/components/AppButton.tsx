import { Pressable } from 'react-native';
import { Text } from './Themed';
import { radius, useColors } from '../theme';

type Variant = 'primary' | 'positive' | 'outline';
export default function AppButton({ title, onPress, variant = 'primary' }:
  { title: string; onPress?: () => void; variant?: Variant }) {
  const colors = useColors();
  // primary = near-black in light mode, near-white in dark mode (buttonBg/buttonText flip with the theme)
  const bg = variant === 'primary' ? colors.buttonBg : variant === 'positive' ? colors.primary : colors.card;
  const fg = variant === 'outline' ? colors.text : variant === 'primary' ? colors.buttonText : '#FFFFFF';
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flex: 1, height: 48, borderRadius: radius.md,
      backgroundColor: bg, borderWidth: variant === 'outline' ? 1 : 0, borderColor: colors.border,
      alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
      <Text style={{ color: fg, fontWeight: '600', fontSize: 15 }}>{title}</Text>
    </Pressable>
  );
}