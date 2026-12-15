import { View } from 'react-native';
import { Text } from './Themed';
import { useColors } from '../theme';

/**
 * Tiny Markdown renderer for notes (no library needed). Supports:
 *  # Heading   ## Sub-heading   - bullet   1. numbered   **bold**   _italic_   blank line = gap
 */

function Inline({ text, size = 14 }: { text: string; size?: number }) {
  const colors = useColors();
  // split into **bold**, _italic_ and plain parts
  const parts = text.split(/(\*\*[^*]+\*\*|_[^_]+_)/g).filter(Boolean);
  return (
    <Text style={{ fontSize: size, lineHeight: size * 1.5, color: colors.text }}>
      {parts.map((p, i) => {
        if (p.startsWith('**') && p.endsWith('**')) return <Text key={i} style={{ fontWeight: '700' }}>{p.slice(2, -2)}</Text>;
        if (p.startsWith('_') && p.endsWith('_') && p.length > 2) return <Text key={i} style={{ fontStyle: 'italic' }}>{p.slice(1, -1)}</Text>;
        return p;
      })}
    </Text>
  );
}

export default function Markdown({ text }: { text: string }) {
  const colors = useColors();
  const lines = text.split('\n');
  if (!text.trim()) return <Text style={{ color: colors.textMuted, fontSize: 14 }}>Empty note — tap Edit to write.</Text>;
  return (
    <View style={{ gap: 4 }}>
      {lines.map((raw, i) => {
        const line = raw.trimEnd();
        if (!line.trim()) return <View key={i} style={{ height: 6 }} />;
        if (line.startsWith('## ')) {
          return <Text key={i} style={{ fontSize: 15, fontWeight: '700', marginTop: 4 }}>{line.slice(3)}</Text>;
        }
        if (line.startsWith('# ')) {
          return <Text key={i} style={{ fontSize: 18, fontWeight: '700', marginTop: 6 }}>{line.slice(2)}</Text>;
        }
        const bullet = line.match(/^\s*[-*]\s+(.*)$/);
        if (bullet) {
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 8, paddingLeft: 4 }}>
              <Text style={{ fontSize: 14, lineHeight: 21 }}>•</Text>
              <View style={{ flex: 1 }}><Inline text={bullet[1]} /></View>
            </View>
          );
        }
        const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
        if (numbered) {
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 6, paddingLeft: 4 }}>
              <Text style={{ fontSize: 14, lineHeight: 21, minWidth: 18 }}>{numbered[1]}.</Text>
              <View style={{ flex: 1 }}><Inline text={numbered[2]} /></View>
            </View>
          );
        }
        return <Inline key={i} text={line} />;
      })}
    </View>
  );
}
