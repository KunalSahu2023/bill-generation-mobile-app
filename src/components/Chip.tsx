import { Pressable } from 'react-native';
import { Text } from './Themed';
import { radius, useColors } from '../theme';

export default function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} style={{ paddingHorizontal: 14, height: 34, justifyContent: 'center',
      borderRadius: radius.pill, backgroundColor: active ? colors.primaryTint : colors.control }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: active ? colors.primary : colors.textMuted }}>{label}</Text>
    </Pressable>
  );
}