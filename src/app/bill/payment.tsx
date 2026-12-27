import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text } from '@/components/Themed';
import { router, useLocalSearchParams } from 'expo-router';
import AppButton from '@/components/AppButton';
import BottomBar from '@/components/BottomBar';
import Card from '@/components/Card';
import Chip from '@/components/Chip';
import Field from '@/components/Field';
import { useAppStore } from '@/store/useAppStore';
import { balance, total } from '@/domain/bill';
import { daysFromNow, isValidDate, money } from '@/utils/format';
import { notify } from '@/utils/notify';
import { useColors } from '@/theme';
import { demoLocked } from '@/config/variant';

const METHODS = ['UPI', 'Cash', 'Bank', 'Card', 'Cheque'];

export default function RecordPayment() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bill = useAppStore(s => s.bills.find(b => b.id === id));
  const addPayment = useAppStore(s => s.addPayment);

  const due = bill ? Math.max(0, balance(bill)) : 0;
  const [amount, setAmount] = useState(String(due));
  const [method, setMethod] = useState('UPI');
  const [paidOn, setPaidOn] = useState(daysFromNow(0));
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');

  if (!bill) return <Text style={{ padding: 16 }}>Bill not found</Text>;
  const receivable = bill.direction === 'receivable';

  const save = () => {
    if (demoLocked('Recording payments')) return;
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) return setError('Enter a valid amount greater than 0');
    if (amt > due) return setError(`Amount is more than the balance (${money(due)})`);
    if (!isValidDate(paidOn)) return setError('Enter a valid date as YYYY-MM-DD');
    addPayment(bill.id, { amount: amt, method, paidOn, reference: reference.trim() || undefined });
    const left = due - amt;
    router.back();
    notify(left === 0 ? 'Fully paid ✅' : 'Payment saved ✅',
      left === 0 ? `${bill.billNo} is now settled.` : `${money(left)} still ${receivable ? 'to receive' : 'to pay'}.`);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 4 }}>
          <Text style={{ fontSize: 15, fontWeight: '700' }}>{bill.contactName}</Text>
          <Text style={{ fontSize: 12, color: colors.textMuted }}>{bill.billNo} · Total {money(total(bill))}</Text>
          <Text style={{ fontSize: 13, marginTop: 6 }}>
            Balance {receivable ? 'to receive' : 'to pay'}: <Text style={{ fontWeight: '700' }}>{money(due)}</Text>
          </Text>
        </Card>

        <Field label={receivable ? 'Amount received (₹)' : 'Amount paid (₹)'} value={amount}
          onChangeText={v => { setAmount(v); setError(''); }} keyboardType="numeric" error={error} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Full balance" active={Number(amount) === due} onPress={() => setAmount(String(due))} />
          <Chip label="Half" active={Number(amount) === Math.round(due / 2)} onPress={() => setAmount(String(Math.round(due / 2)))} />
        </View>

        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: '600' }}>Method</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {METHODS.map(m => <Chip key={m} label={m} active={method === m} onPress={() => setMethod(m)} />)}
          </View>
        </View>

        <Field label="Date" value={paidOn} onChangeText={setPaidOn} placeholder="YYYY-MM-DD" />
        <Field label="Reference (optional)" value={reference} onChangeText={setReference} placeholder="UPI ref / cheque no." />
      </ScrollView>
      <BottomBar>
        <AppButton title="Cancel" variant="outline" onPress={() => router.back()} />
        <AppButton title="Save payment" variant="positive" onPress={save} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}
