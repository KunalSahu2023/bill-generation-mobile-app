import BillCard from '@/components/BillCard';
import Chip from '@/components/Chip';
import ChipRow from "@/components/ChipRow";
import Segmented from '@/components/Segmented';
import { Text, TextInput } from '@/components/Themed';
import { balance, getStatus, paid, total } from '@/domain/bill';
import { useAppStore } from '@/store/useAppStore';
import { useColors } from '@/theme';
import { BillStatus, Direction } from '@/types';
import { money } from '@/utils/format';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

const FILTERS = ['all', 'sent', 'pending', 'partial', 'overdue', 'received', 'draft'] as const;
type Filter = (typeof FILTERS)[number];
type Sort = 'due' | 'newest' | 'amount';

/** "pending" means anything still waiting for money (sent, pending or part-paid, not overdue). */
const matches = (status: BillStatus, f: Filter) => {
  if (f === 'all') return true;
  if (f === 'pending') return status === 'pending' || status === 'sent' || status === 'partial';
  if (f === 'received') return status === 'received' || status === 'paid';
  return status === f;
};

export default function Bills() {
  const colors = useColors();
  const bills = useAppStore(s => s.bills);
  const params = useLocalSearchParams<{ filter?: string }>();
  const [dir, setDir] = useState<Direction>('receivable');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('due');
  const [q, setQ] = useState('');

  // Dashboard tiles open this tab with ?filter=overdue etc.
  // Adjust state while rendering when the param changes (React's recommended pattern, no effect needed).
  const [seenParam, setSeenParam] = useState<string | undefined>();
  if (params.filter !== seenParam) {
    setSeenParam(params.filter);
    const f = params.filter as Filter | undefined;
    if (f && FILTERS.includes(f)) {
      setFilter(f);
      // "sent"/"received" exist only on receivables
      if (f === 'sent' || f === 'received') setDir('receivable');
    }
  }

  const data = useMemo(() => {
    const list = bills
      .filter(b => b.direction === dir)
      .filter(b => matches(getStatus(b), filter))
      .filter(b => (b.contactName + ' ' + b.billNo).toLowerCase().includes(q.trim().toLowerCase()));
    return [...list].sort((a, b) =>
      sort === 'amount' ? total(b) - total(a)
        : sort === 'newest' ? b.issueDate.localeCompare(a.issueDate)
          : a.dueDate.localeCompare(b.dueDate));
  }, [bills, dir, filter, q, sort]);

  const billed = data.filter(b => !b.isDraft).reduce((s, b) => s + total(b), 0);
  const got = data.filter(b => !b.isDraft).reduce((s, b) => s + paid(b), 0);
  const left = data.filter(b => !b.isDraft).reduce((s, b) => s + Math.max(0, balance(b)), 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ padding: 32, gap: 12, backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.border }}>
        <Segmented<Direction> value={dir} onChange={setDir}
          options={[{ value: 'receivable', label: 'Receivable' }, { value: 'payable', label: 'Payable' }]} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput placeholder="Search by name, bill no…" value={q} onChangeText={setQ} placeholderTextColor={colors.textMuted}
            style={{ flex: 1, minWidth: 0, backgroundColor: colors.neutralTint, borderRadius: 999, paddingHorizontal: 16, height: 44 }} />
          <Pressable accessibilityLabel="Change sort order"
            onPress={() => setSort(s => (s === 'due' ? 'newest' : s === 'newest' ? 'amount' : 'due'))}
            style={{
              height: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.neutralTint,
              flexDirection: 'row', alignItems: 'center', gap: 4
            }}>
            <Ionicons name="swap-vertical" size={16} color={colors.text} />
            <Text style={{ fontSize: 12, fontWeight: '600' }}>{sort === 'due' ? 'Due' : sort === 'newest' ? 'New' : '₹'}</Text>
          </Pressable>
        </View>
        <ChipRow>
          {FILTERS.map(f => (
            <Chip key={f} label={f[0].toUpperCase() + f.slice(1)} active={filter === f} onPress={() => setFilter(f)} />
          ))}
        </ChipRow>
      </View>
      <FlatList data={data} keyExtractor={b => b.id} renderItem={({ item }) => <BillCard bill={item} />}
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}
        ListHeaderComponent={data.length > 0 ? (
          <View style={{
            flexDirection: 'row', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
            borderRadius: 12, paddingVertical: 10, marginBottom: 2
          }}>
            {[['Billed', billed, colors.text], [dir === 'receivable' ? 'Received' : 'Paid', got, colors.primaryDark],
            ['Balance', left, colors.warningDark]].map(([label, value, color], i) => (
              <View key={label as string} style={{
                flex: 1, alignItems: 'center', gap: 2,
                borderLeftWidth: i ? 1 : 0, borderColor: colors.border
              }}>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>{label as string}</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: color as string }}>{money(value as number)}</Text>
              </View>
            ))}
          </View>
        ) : undefined}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 40, gap: 12 }}>
            <Text style={{ color: colors.textMuted }}>No bills here</Text>
            <Pressable onPress={() => router.push('/bill/new')}>
              <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>+ Create a bill</Text>
            </Pressable>
          </View>
        } />
    </View>
  );
}
