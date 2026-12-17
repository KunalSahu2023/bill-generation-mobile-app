import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text } from '@/components/Themed';
import { router } from 'expo-router';
import AppButton from '@/components/AppButton';
import BottomBar from '@/components/BottomBar';
import Chip from '@/components/Chip';
import Field from '@/components/Field';
import { useAppStore } from '@/store/useAppStore';
import { daysFromNow, money } from '@/utils/format';
import { notify } from '@/utils/notify';
import { useColors } from '@/theme';
import { demoLocked } from '@/config/variant';

const METHODS = ['UPI', 'Cash', 'Bank', 'Cheque'];

export default function NewAdvance() {
  const colors = useColors();
  const contacts = useAppStore(s => s.contacts);
  const addAdvance = useAppStore(s => s.addAdvance);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('UPI');
  const [receivedOn, setReceivedOn] = useState(daysFromNow(0));
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const suggestions = useMemo(() => contacts
    .filter(c => c.type !== 'vendor')
    .filter(c => !name || c.name.toLowerCase().includes(name.toLowerCase()))
    .filter(c => c.name !== name).slice(0, 6), [contacts, name]);

  const save = () => {
    if (demoLocked('Recording advances')) return;
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Customer is required';
    if (!(Number(amount) > 0)) e.amount = 'Enter an amount greater than 0';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(receivedOn)) e.date = 'Use YYYY-MM-DD';
    setErrors(e);
    if (Object.keys(e).length) return;
    addAdvance({ contactName: name.trim(), amount: Number(amount), receivedOn, method, note: note.trim() || undefined });
    router.back();
    notify('Advance saved ✅', `${money(Number(amount))} from ${name.trim()}`);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 13, color: colors.textMuted }}>
          Record money a customer paid before you made their bill. You can apply it to their next bill.
        </Text>
        <View style={{ gap: 8 }}>
          <Field label="Customer" value={name} onChangeText={setName} placeholder="e.g. Singh Agro" error={errors.name} />
          {suggestions.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {suggestions.map(c => <Chip key={c.id} label={c.name} onPress={() => setName(c.name)} />)}
            </View>
          )}
        </View>
        <Field label="Amount (₹)" value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="0" error={errors.amount} />
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: '600' }}>Method</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {METHODS.map(m => <Chip key={m} label={m} active={method === m} onPress={() => setMethod(m)} />)}
          </View>
        </View>
        <Field label="Received on" value={receivedOn} onChangeText={setReceivedOn} placeholder="YYYY-MM-DD" error={errors.date} />
        <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder="e.g. For January order" />
      </ScrollView>
      <BottomBar>
        <AppButton title="Cancel" variant="outline" onPress={() => router.back()} />
        <AppButton title="Save advance" variant="positive" onPress={save} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}
