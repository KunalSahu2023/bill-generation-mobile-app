import { Pressable, View } from 'react-native';
import { Text } from './Themed';
import { router } from 'expo-router';
import { Bill } from '../types';
import { getStatus, total } from '../domain/bill';
import { money, shortDate } from '../utils/format';
import StatusBadge from './StatusBadge';
import { radius, useColors } from '../theme';

export default function BillCard({ bill }: { bill: Bill }) {
  const colors = useColors();
  return (
    <Pressable onPress={() => router.push(`/bill/${bill.id}`)}
      style={({ pressed }) => ({ backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
        borderRadius: radius.lg, padding: 12, gap: 8, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 14, fontWeight: '600' }}>{bill.contactName}</Text>
        <Text style={{ fontSize: 14, fontWeight: '600' }}>{money(total(bill))}</Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontSize: 11, color: colors.textMuted }}>{bill.billNo} · Due {shortDate(bill.dueDate)}</Text>
        <StatusBadge status={getStatus(bill)} />
      </View>
    </Pressable>
  );
}