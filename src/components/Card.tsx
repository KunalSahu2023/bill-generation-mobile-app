import { View, ViewProps } from 'react-native';
import { radius, useColors } from '../theme';

export default function Card({ style, ...rest }: ViewProps) {
  const colors = useColors();
  return <View style={[{ backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, padding: 14 }, style]} {...rest} />;
}