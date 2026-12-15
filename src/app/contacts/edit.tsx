import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/Themed';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import AppButton from '@/components/AppButton';
import BottomBar from '@/components/BottomBar';
import BillCard from '@/components/BillCard';
import Field from '@/components/Field';
import Segmented from '@/components/Segmented';
import { useAppStore } from '@/store/useAppStore';
import { contactBalance } from '@/domain/bill';
import { ContactType } from '@/types';
import { money } from '@/utils/format';
import { confirm, notify } from '@/utils/notify';
import { useColors } from '@/theme';
import { demoLocked } from '@/config/variant';

export default function EditContact() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const contacts = useAppStore(s => s.contacts);
  const bills = useAppStore(s => s.bills);
  const { addContact, updateContact, deleteContact } = useAppStore.getState();
  const existing = id ? contacts.find(c => c.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<ContactType>(existing?.type ?? 'customer');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [gstin, setGstin] = useState(existing?.gstin ?? '');
  const [error, setError] = useState('');

  const theirBills = existing ? bills.filter(b => b.contactName === existing.name) : [];
  const bal = existing ? contactBalance(bills, existing.name) : 0;

  const save = () => {
    if (demoLocked('Saving contacts')) return;
    const n = name.trim();
    if (!n) return setError('Name is required');
    if (contacts.some(c => c.id !== existing?.id && c.name.toLowerCase() === n.toLowerCase())) return setError('A contact with this name already exists');
    if (gstin && !/^[0-9A-Z]{15}$/i.test(gstin.trim())) return notify('GSTIN looks wrong', 'A GSTIN has exactly 15 letters/digits.');
    const data = { name: n, type, phone: phone.trim() || undefined, email: email.trim() || undefined,
      address: address.trim() || undefined, gstin: gstin.trim().toUpperCase() || undefined };
    if (existing) updateContact(existing.id, data); else addContact(data);
    router.back();
  };

  const remove = () => {
    if (demoLocked('Deleting contacts')) return;
    if (!existing) return;
    if (theirBills.length) return notify('Cannot delete', `${existing.name} has ${theirBills.length} bill(s). Delete those bills first.`);
    confirm('Delete contact?', `${existing.name} will be removed.`, () => { deleteContact(existing.id); router.back(); });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? existing.name : 'New Contact' }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        {existing && bal !== 0 && (
          <View style={{ padding: 12, borderRadius: 10, backgroundColor: bal > 0 ? colors.primaryTint : colors.dangerTint }}>
            <Text style={{ fontWeight: '700', color: bal > 0 ? colors.primaryDark : colors.dangerDark }}>
              {bal > 0 ? `Owes you ${money(bal)}` : `You owe ${money(-bal)}`}
            </Text>
          </View>
        )}
        <Field label="Name" value={name} onChangeText={v => { setName(v); setError(''); }} placeholder="e.g. Sharma Traders" error={error} />
        <View style={{ gap: 6 }}>
          <Text style={{ fontSize: 13, fontWeight: '600' }}>Type</Text>
          <Segmented<ContactType> value={type} onChange={setType}
            options={[{ value: 'customer', label: 'Customer' }, { value: 'vendor', label: 'Vendor' }, { value: 'both', label: 'Both' }]} />
        </View>
        <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="Optional" />
        <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="Optional" />
        <Field label="Address" value={address} onChangeText={setAddress} multiline placeholder="Shown on the bill PDF" />
        <Field label="GSTIN" value={gstin} onChangeText={setGstin} autoCapitalize="characters" placeholder="Optional · 15 characters" />

        {theirBills.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 14, fontWeight: '700' }}>Bills · {theirBills.length}</Text>
            {theirBills.slice(0, 10).map(b => <BillCard key={b.id} bill={b} />)}
          </View>
        )}
        {existing && (
          <Pressable onPress={remove} style={{ alignItems: 'center', padding: 12 }}>
            <Text style={{ color: colors.danger, fontWeight: '600' }}>Delete contact</Text>
          </Pressable>
        )}
      </ScrollView>
      <BottomBar>
        <AppButton title="Cancel" variant="outline" onPress={() => router.back()} />
        <AppButton title="Save" onPress={save} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}
