import { FlatList, Pressable, View } from 'react-native';
import { Text } from '@/components/Themed';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAppStore } from '@/store/useAppStore';
import { balance, getStatus } from '@/domain/bill';
import { money, shortDate } from '@/utils/format';
import { confirm } from '@/utils/notify';
import { useColors } from '@/theme';
import { demoLocked } from '@/config/variant';

export default function Advances() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const advances = useAppStore(s => s.advances);
  const bills = useAppStore(s => s.bills);
  const deleteAdvance = useAppStore(s => s.deleteAdvance);
  const totalAdv = advances.reduce((s, a) => s + a.amount, 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{
        headerRight: () => (
          <Pressable onPress={() => router.push('/advances/new')} accessibilityLabel="Record advance" hitSlop={8} style={{ paddingHorizontal: 8 }}>
            <Ionicons name="add-circle-outline" size={24} color={colors.primaryDark} />
          </Pressable>
        ),
      }} />
      <FlatList data={advances} keyExtractor={a => a.id} contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 24 + insets.bottom }}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 4 }}>
            <View style={{ padding: 16, borderRadius: 12, backgroundColor: colors.advanceTint, borderWidth: 1, borderColor: colors.advanceBorder, gap: 4 }}>
              <Text style={{ fontSize: 12, color: colors.advanceDark }}>Unused advances</Text>
              <Text style={{ fontSize: 26, fontWeight: '700', color: colors.advanceDark }}>{money(totalAdv)}</Text>
              <Text style={{ fontSize: 12, color: colors.advanceDark }}>
                Money received before billing. Open the customer’s bill and tap Apply to adjust it.
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 30, gap: 10 }}>
            <Text style={{ color: colors.textMuted }}>No unused advances</Text>
            <Pressable onPress={() => router.push('/advances/new')}><Text style={{ color: colors.primaryDark, fontWeight: '700' }}>+ Record an advance</Text></Pressable>
          </View>
        }
        renderItem={({ item: a }) => {
          const openBill = bills.find(b => b.contactName === a.contactName && b.direction === 'receivable'
            && balance(b) > 0 && getStatus(b) !== 'draft');
          return (
            <View style={{ padding: 12, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600' }}>{a.contactName}</Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted }}>
                    Received {shortDate(a.receivedOn)}{a.method ? ` · ${a.method}` : ''}{a.note ? ` · ${a.note}` : ''}
                  </Text>
                </View>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.advanceDark }}>{money(a.amount)}</Text>
                <Pressable accessibilityLabel="Delete advance" hitSlop={8}
                  onPress={() => !demoLocked('Deleting advances') && confirm('Delete advance?', `${money(a.amount)} from ${a.contactName} will be removed.`, () => deleteAdvance(a.id))}>
                  <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
                </Pressable>
              </View>
              {openBill && (
                <Pressable onPress={() => router.push(`/bill/${openBill.id}`)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderRadius: 8, backgroundColor: colors.advanceTint }}>
                  <Ionicons name="swap-horizontal" size={14} color={colors.advanceDark} />
                  <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: colors.advanceDark }}>
                    Can be applied to {openBill.billNo} ({money(balance(openBill))} due)
                  </Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.advanceDark} />
                </Pressable>
              )}
            </View>
          );
        }} />
    </View>
  );
}
