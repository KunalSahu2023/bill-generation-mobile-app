import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { Text, TextInput } from '@/components/Themed';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import AppButton from '@/components/AppButton';
import BottomBar from '@/components/BottomBar';
import Card from '@/components/Card';
import Chip from '@/components/Chip';
import Field, { useInputStyle } from '@/components/Field';
import Segmented from '@/components/Segmented';
import { useAppStore } from '@/store/useAppStore';
import { Direction } from '@/types';
import { daysFromNow, daysUntil, isValidDate, money } from '@/utils/format';
import { notify } from '@/utils/notify';
import { useColors } from '@/theme';
import { demoLocked } from '@/config/variant';
import ChipRow from "@/components/ChipRow";

type ItemDraft = { id: string; description: string; qty: string; rate: string };
const GST_OPTIONS = [0, 5, 12, 18, 28];
const DUE_OPTIONS = [7, 15, 30];

const isDate = isValidDate;
const addDays = (iso: string, n: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

export default function NewBill() {
  const colors = useColors();
  const inputStyle = useInputStyle();
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const store = useAppStore();
  const existing = editId ? store.bills.find(b => b.id === editId) : undefined;

  const [dir, setDir] = useState<Direction>(existing?.direction ?? 'receivable');
  const [billNo, setBillNo] = useState(existing?.billNo ?? store.peekInvoiceNo());
  const [customer, setCustomer] = useState(existing?.contactName ?? '');
  const [issueDate, setIssueDate] = useState(existing?.issueDate ?? daysFromNow(0));
  const [dueDate, setDueDate] = useState(existing?.dueDate ?? daysFromNow(15));
  const [items, setItems] = useState<ItemDraft[]>(
    existing?.items.map(i => ({ id: i.id, description: i.description, qty: String(i.qty), rate: String(i.rate) }))
      ?? [{ id: '1', description: '', qty: '1', rate: '' }],
  );
  const [gst, setGst] = useState(existing?.taxPercent ?? store.settings.defaultGst);
  const [discount, setDiscount] = useState(existing?.discount ? String(existing.discount) : '');
  const [recurring, setRecurring] = useState(existing?.recurring === 'monthly');
  const [note, setNote] = useState(existing?.note ?? '');
  const [remind, setRemind] = useState(existing ? !store.reminderPrefs.disabledBillIds.includes(existing.id) : true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const sub = items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.rate) || 0), 0);
  const taxAmt = Math.round((sub * gst) / 100);
  const disc = Number(discount) || 0;
  const grand = sub + taxAmt - disc;

  // Contact suggestions while typing
  const suggestions = useMemo(() => {
    const q = customer.trim().toLowerCase();
    const wanted = dir === 'receivable' ? 'customer' : 'vendor';
    return store.contacts
      .filter(c => c.type === wanted || c.type === 'both')
      .filter(c => !q || c.name.toLowerCase().includes(q))
      .filter(c => c.name !== customer)
      .slice(0, 6);
  }, [customer, dir, store.contacts]);

  const changeDir = (d: Direction) => {
    setDir(d);
    if (!existing) setBillNo(d === 'receivable' ? store.peekInvoiceNo() : '');
  };

  const updateItem = (id: string, key: 'description' | 'qty' | 'rate', val: string) =>
    setItems(prev => prev.map(i => (i.id === id ? { ...i, [key]: val } : i)));
  const addItem = () => setItems(p => [...p, { id: String(Date.now()), description: '', qty: '1', rate: '' }]);
  const removeItem = (id: string) => setItems(p => (p.length > 1 ? p.filter(i => i.id !== id) : p));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!customer.trim()) e.customer = dir === 'receivable' ? 'Customer is required' : 'Vendor is required';
    if (dir === 'payable' && !billNo.trim()) e.billNo = 'Enter the bill number (or any reference)';
    if (!isDate(issueDate)) e.issueDate = 'Use YYYY-MM-DD';
    if (!isDate(dueDate)) e.dueDate = 'Use YYYY-MM-DD';
    else if (isDate(issueDate) && dueDate < issueDate) e.dueDate = 'Due date is before issue date';
    const valid = items.filter(i => i.description.trim() && Number.isFinite(Number(i.rate)) && Number.isFinite(Number(i.qty)) && Number(i.rate) > 0 && Number(i.qty) > 0);
    if (valid.length === 0) e.items = 'Add at least one item with description, qty and rate';
    else if (valid.length !== items.length) e.items = 'Complete or remove each item row';
    if (!Number.isFinite(Number(discount)) || disc < 0 || disc > sub + taxAmt) e.discount = 'Discount must be between 0 and the bill amount';
    if (dir === 'receivable' && store.bills.some(b => b.id !== existing?.id && b.direction === dir && b.billNo.trim().toLowerCase() === billNo.trim().toLowerCase())) e.billNo = 'This invoice number is already in use';
    if (dir === 'receivable' && !billNo.trim()) e.billNo = 'Invoice number is required';
    setErrors(e);
    return Object.keys(e).length === 0 ? valid : null;
  };

  const save = (asDraft: boolean) => {
    if (demoLocked('Saving bills')) return;
    const valid = validate();
    if (!valid) return notify('Please fix the highlighted fields');

    const payload = {
      billNo: billNo.trim(),
      direction: dir,
      contactName: customer.trim(),
      issueDate, dueDate,
      items: valid.map(i => ({ id: i.id, description: i.description.trim(), qty: Number(i.qty), rate: Number(i.rate) })),
      taxPercent: gst,
      discount: disc,
      recurring: dir === 'payable' && recurring ? 'monthly' as const : null,
      note: note.trim() || undefined,
      isDraft: asDraft,
    };

    if (existing) {
      store.updateBill(existing.id, { ...payload, payments: existing.payments, contactId: existing.contactName === payload.contactName ? existing.contactId : undefined });
      if (existing.contactName !== payload.contactName) store.ensureContact(payload.contactName, dir === 'receivable' ? 'customer' : 'vendor');
      store.setBillReminder(existing.id, remind);
      router.back();
      return;
    }

    // Use (and advance) the invoice counter only if the suggested number was kept
    const finalNo = dir === 'receivable' && payload.billNo === store.peekInvoiceNo() ? store.takeInvoiceNo() : payload.billNo;
    const id = store.addBill({ ...payload, billNo: finalNo, payments: [] });
    store.setBillReminder(id, remind);
    router.replace(`/bill/${id}`);
  };

  const dueIn = isDate(dueDate) ? daysUntil(dueDate) : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? `Edit ${existing.billNo}` : 'New Bill' }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Segmented<Direction> value={dir} onChange={changeDir}
          options={[{ value: 'receivable', label: "I'm sending (Receivable)" }, { value: 'payable', label: "I'll pay (Payable)" }]} />

        <View style={{ gap: 8 }}>
          <Field label={dir === 'receivable' ? 'Customer' : 'Vendor / Payee'} placeholder={dir === 'receivable' ? 'e.g. Sharma Traders' : 'e.g. Office Rent'}
            value={customer} onChangeText={setCustomer} error={errors.customer} />
          {suggestions.length > 0 && (
            <ChipRow>
              {suggestions.map(c => <Chip key={c.id} label={c.name} onPress={() => setCustomer(c.name)} />)}
            </ChipRow>
          )}
        </View>

        <Field label={dir === 'receivable' ? 'Bill number (auto)' : "Vendor's bill number"} value={billNo} onChangeText={setBillNo}
          placeholder={dir === 'payable' ? 'e.g. ELEC-DEC' : undefined} error={errors.billNo} autoCapitalize="characters" />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Field label="Issue date" value={issueDate} onChangeText={setIssueDate} placeholder="YYYY-MM-DD"
            error={errors.issueDate} style={{ flex: 1 }} />
          <Field label="Due date" value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD"
            error={errors.dueDate} style={{ flex: 1 }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {DUE_OPTIONS.map(d => (
            <Chip key={d} label={`+${d} days`} active={isDate(issueDate) && dueDate === addDays(issueDate, d)}
              onPress={() => isDate(issueDate) && setDueDate(addDays(issueDate, d))} />
          ))}
          {dueIn !== null && (
            <Text style={{ fontSize: 12, color: dueIn < 0 ? colors.dangerDark : colors.textMuted }}>
              {dueIn < 0 ? `${-dueIn} days ago` : dueIn === 0 ? 'today' : `in ${dueIn} days`}
            </Text>
          )}
        </View>

        <Card style={{ gap: 10, borderColor: errors.items ? colors.danger : colors.border }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 14, fontWeight: '700' }}>Items</Text>
            <Text style={{ fontSize: 11, color: colors.textMuted }}>Description · Qty · Rate</Text>
          </View>
          {items.map(i => (
            <View key={i.id} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              <TextInput style={[inputStyle, { flex: 3 }]} placeholder="Description" value={i.description}
                placeholderTextColor={colors.textMuted} onChangeText={v => updateItem(i.id, 'description', v)} />
              <TextInput style={[inputStyle, { flex: 1 }]} placeholder="Qty" keyboardType="numeric" value={i.qty}
                placeholderTextColor={colors.textMuted} onChangeText={v => updateItem(i.id, 'qty', v)} />
              <TextInput style={[inputStyle, { flex: 1.5 }]} placeholder="Rate" keyboardType="numeric" value={i.rate}
                placeholderTextColor={colors.textMuted} onChangeText={v => updateItem(i.id, 'rate', v)} />
              <Pressable onPress={() => removeItem(i.id)} accessibilityLabel="Remove item" disabled={items.length === 1}
                style={{ width: 28, alignItems: 'center', opacity: items.length === 1 ? 0.3 : 1 }}>
                <Ionicons name="close-circle-outline" size={20} color={colors.textMuted} />
              </Pressable>
            </View>
          ))}
          {errors.items ? <Text style={{ fontSize: 12, color: colors.dangerDark }}>{errors.items}</Text> : null}
          <Pressable onPress={addItem}>
            <Text style={{ color: colors.primaryDark, fontWeight: '600' }}>+ Add item</Text>
          </Pressable>
        </Card>

        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: '600' }}>GST</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {GST_OPTIONS.map(g => <Chip key={g} label={`${g}%`} active={gst === g} onPress={() => setGst(g)} />)}
          </View>
        </View>

        <Field label="Discount (₹)" value={discount} onChangeText={setDiscount} keyboardType="numeric" placeholder="0" error={errors.discount} />

        <Card style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.textMuted }}>Subtotal</Text><Text>{money(sub)}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.textMuted }}>GST {gst}%</Text><Text>{money(taxAmt)}</Text>
          </View>
          {disc > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.textMuted }}>Discount</Text><Text>−{money(disc)}</Text>
            </View>
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: colors.border, paddingTop: 6 }}>
            <Text style={{ fontWeight: '700', fontSize: 15 }}>Total</Text>
            <Text style={{ fontWeight: '700', fontSize: 15 }}>{money(grand)}</Text>
          </View>
        </Card>

        <Field label="Note on the bill (optional)" value={note} onChangeText={setNote} multiline placeholder="e.g. Delivered on 2 Dec. Thank you!" />

        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600' }}>Payment reminder</Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>Uses your default timing from Reminders</Text>
            </View>
            <Switch value={remind} onValueChange={setRemind} trackColor={{ true: colors.primary, false: colors.border }} />
          </View>
          {dir === 'payable' && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '600' }}>Repeats monthly</Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>Rent, electricity, subscriptions</Text>
              </View>
              <Switch value={recurring} onValueChange={setRecurring} trackColor={{ true: colors.primary, false: colors.border }} />
            </View>
          )}
        </Card>
      </ScrollView>

      <BottomBar>
        {(!existing || existing.isDraft) && <AppButton title="Save draft" variant="outline" onPress={() => save(true)} />}
        <AppButton title={existing && !existing.isDraft ? 'Save changes' : dir === 'receivable' ? 'Generate bill' : 'Save bill'}
          onPress={() => save(false)} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}
