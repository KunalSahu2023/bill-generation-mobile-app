import { TextInputProps, View } from 'react-native';
import { Text, TextInput } from './Themed';
import { useColors } from '../theme';

/** Standard input box style for the current theme. */
export function useInputStyle() {
  const colors = useColors();
  return {
    borderWidth: 1, borderColor: colors.border, borderRadius: 8, minWidth: 0,
    paddingHorizontal: 12, height: 44, backgroundColor: colors.card, color: colors.text,
  } as const;
}

/** Label + text input. `error` shows a red message under the box. */
export default function Field({ label, error, style, ...rest }: TextInputProps & { label: string; error?: string }) {
  const colors = useColors();
  const inputStyle = useInputStyle();
  return (
    <View style={{ gap: 6, flex: (style as { flex?: number } | undefined)?.flex, minWidth: 0 }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: error ? colors.dangerDark : colors.text }}>{label}</Text>
      <TextInput placeholderTextColor={colors.textMuted}
        style={[inputStyle, error ? { borderColor: colors.danger } : null, rest.multiline ? { height: 88, paddingTop: 10, textAlignVertical: 'top' } : null]}
        {...rest} />
      {error ? <Text style={{ fontSize: 12, color: colors.dangerDark }}>{error}</Text> : null}
    </View>
  );
}
