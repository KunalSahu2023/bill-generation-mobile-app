import { Pressable, View } from 'react-native';
import { Text } from './Themed';
import { useColors } from '../theme';

/** Two-or-more option switch, e.g. Receivable / Payable. */
export default function Segmented<T extends string>({ options, value, onChange }:
  { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.control, borderRadius: 10, padding: 3 }}>
      {options.map(o => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="button"
          accessibilityState={{ selected: value === o.value }}
          style={{ flex: 1, padding: 8, borderRadius: 8, alignItems: 'center',
            backgroundColor: value === o.value ? colors.card : 'transparent' }}>
          <Text style={{ fontWeight: '600', color: value === o.value ? colors.text : colors.textMuted }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
