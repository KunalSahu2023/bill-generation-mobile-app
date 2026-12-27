import { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Text, TextInput } from '@/components/Themed';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import Chip from '@/components/Chip';
import { useAppStore } from '@/store/useAppStore';
import { contactBalance } from '@/domain/bill';
import { ContactType } from '@/types';
import { money } from '@/utils/format';
import { useColors } from '@/theme';

type Filter = 'all' | ContactType;

export default function Contacts() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const contacts = useAppStore(s => s.contacts);
  const bills = useAppStore(s => s.bills);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const data = useMemo(() => contacts
    .filter(c => filter === 'all' || c.type === filter || c.type === 'both')
    .filter(c => (c.name + ' ' + (c.phone ?? '')).toLowerCase().includes(q.trim().toLowerCase()))
    .map(c => ({ ...c, bal: contactBalance(bills, c.name), count: bills.filter(b => b.contactName === c.name).length })),
  [contacts, bills, q, filter]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{
        headerRight: () => (
          <Pressable onPress={() => router.push('/contacts/edit')} accessibilityLabel="Add contact" hitSlop={8}
            style={{ paddingHorizontal: 8 }}>
            <Ionicons name="person-add-outline" size={22} color={colors.primaryDark} />
          </Pressable>
        ),
      }} />
      <View style={{ padding: 16, gap: 10, backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.border }}>
        <TextInput placeholder="Search name or phone…" value={q} onChangeText={setQ} placeholderTextColor={colors.textMuted}
          style={{ backgroundColor: colors.neutralTint, borderRadius: 999, paddingHorizontal: 16, height: 44 }} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['all', 'customer', 'vendor'] as Filter[]).map(f => (
            <Chip key={f} label={f === 'all' ? 'All' : f === 'customer' ? 'Customers' : 'Vendors'} active={filter === f} onPress={() => setFilter(f)} />
          ))}
        </View>
      </View>
      <FlatList data={data} keyExtractor={c => c.id} contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 24 + insets.bottom }}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 40, gap: 10 }}>
            <Text style={{ color: colors.textMuted }}>No contacts</Text>
            <Pressable onPress={() => router.push('/contacts/edit')}><Text style={{ color: colors.primaryDark, fontWeight: '700' }}>+ Add contact</Text></Pressable>
          </View>
        }
        renderItem={({ item: c }) => (
          <Pressable onPress={() => router.push({ pathname: '/contacts/edit', params: { id: c.id } })}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12,
              backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, opacity: pressed ? 0.7 : 1 })}>
            <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
              backgroundColor: c.type === 'vendor' ? colors.dangerTint : colors.primaryTint }}>
              <Text style={{ fontWeight: '700', color: c.type === 'vendor' ? colors.dangerDark : colors.primaryDark }}>
                {c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 14, fontWeight: '600' }}>{c.name}</Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>
                {c.type === 'both' ? 'Customer & vendor' : c.type === 'customer' ? 'Customer' : 'Vendor'}
                {c.phone ? ` · ${c.phone}` : ''} · {c.count} bill{c.count === 1 ? '' : 's'}
              </Text>
            </View>
            {c.bal !== 0 && (
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: c.bal > 0 ? colors.primaryDark : colors.danger }}>{money(Math.abs(c.bal))}</Text>
                <Text style={{ fontSize: 10, color: colors.textMuted }}>{c.bal > 0 ? 'owes you' : 'you owe'}</Text>
              </View>
            )}
          </Pressable>
        )} />
    </View>
  );
}
