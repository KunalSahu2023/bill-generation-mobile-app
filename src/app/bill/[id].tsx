import { useState } from 'react';
import { useLocalSearchParams, Stack, router } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/Themed';
import Ionicons from '@expo/vector-icons/Ionicons';
import AppButton from '@/components/AppButton';
import BottomBar from '@/components/BottomBar';
import Card from '@/components/Card';
import StatusBadge from '@/components/StatusBadge';
import { useAppStore } from '@/store/useAppStore';
import { balance, getStatus, paid, subTotal, tax, total } from '@/domain/bill';
import { shareBillPdf } from '@/services/pdf';
import { logger } from '@/services/logger';
import { Bill } from '@/types';
import { daysUntil, money, shortDate } from '@/utils/format';
import { confirm, notify } from '@/utils/notify';
import { Palette, useColors } from '@/theme';
import { demoLocked } from '@/config/variant';

function Row({ label, value, bold, muted }: { label: string; value: string; bold?: boolean; muted?: boolean }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={{ flex: 1, fontSize: bold ? 15 : 13, fontWeight: bold ? '700' : '400',
        color: muted ? colors.textMuted : colors.text }}>{label}</Text>
      <Text style={{ fontSize: bold ? 15 : 13, fontWeight: bold ? '700' : '500',
        color: muted ? colors.textMuted : colors.text }}>{value}</Text>
    </View>
  );
}

/** Banner text + colours for the due date */
function dueInfo(b: Bill, reminderOn: boolean, colors: Palette) {
  const status = getStatus(b);
  if (status === 'received' || status === 'paid') {
    return { text: 'Fully paid — no reminder needed', fg: colors.primaryDark, bg: colors.primaryTint, icon: 'checkmark-circle-outline' as const };
  }
  if (status === 'draft') {
    return { text: 'Draft — not sent to the customer yet', fg: colors.neutralDark, bg: colors.neutralTint, icon: 'create-outline' as const };
  }
  const d = daysUntil(b.dueDate);
  if (d < 0) {
    return { text: `Overdue by ${-d} day${d === -1 ? '' : 's'} · ${b.direction === 'receivable' ? 'follow up today' : 'pay today'}`, fg: colors.dangerDark, bg: colors.dangerTint, icon: 'alert-circle-outline' as const };
  }
  const when = d === 0 ? 'Due today' : d === 1 ? 'Due tomorrow' : `Due in ${d} days`;
  return { text: `${when} · ${reminderOn ? 'reminder on' : 'reminder off'}`, fg: colors.warningDark, bg: colors.warningTint, icon: 'time-outline' as const };
}

function IconButton({ icon, label, onPress, color }:
  { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; color?: string }) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={8}
      style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={20} color={color ?? colors.text} />
    </Pressable>
  );
}

export default function BillDetail() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bill = useAppStore(s => s.bills.find(b => b.id === id));
  const advances = useAppStore(s => s.advances);
  const contacts = useAppStore(s => s.contacts);
  const settings = useAppStore(s => s.settings);
  const notes = useAppStore(s => s.notes);
  const reminderOff = useAppStore(s => s.reminderPrefs.disabledBillIds.includes(id));
  const { applyAdvance, deleteBill, deletePayment, markSent, setBillReminder } = useAppStore.getState();
  const [sharing, setSharing] = useState(false);

  if (!bill) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <Stack.Screen options={{ title: 'Bill' }} />
        <Text style={{ color: colors.textMuted }}>This bill was deleted or does not exist</Text>
      </View>
    );
  }

  const status = getStatus(bill);
  const pct = Math.min(100, (paid(bill) / Math.max(1, total(bill))) * 100);
  const due = dueInfo(bill, !reminderOff, colors);
  const isReceivable = bill.direction === 'receivable';
  const contact = contacts.find(c => c.id === bill.contactId || c.name === bill.contactName);
  const adv = advances.find(a => a.contactName === bill.contactName);
  const showAdvance = !!adv && isReceivable && balance(bill) > 0 && status !== 'draft';
  const linkedNotes = notes.filter(n => n.billId === bill.id);

  const onApply = () => {
    if (demoLocked('Applying advances')) return;
    if (!adv) return;
    const amt = applyAdvance(bill.id, adv.id);
    notify('Advance applied ✅', `${money(amt)} adjusted against ${bill.billNo}`);
  };

  const onShare = async () => {
    setSharing(true);
    try {
      await shareBillPdf(bill, settings, contact);
      logger.info('pdf_shared', bill.id);
    } catch (e) {
      logger.error('pdf_share_failed', e);
      notify('Could not share PDF', e instanceof Error ? e.message : String(e));
    } finally {
      setSharing(false);
    }
  };

  const onDelete = () => !demoLocked('Deleting bills') &&
    confirm('Delete this bill?', `${bill.billNo} and its payments will be removed from this phone. This cannot be undone.`, () => {
      deleteBill(bill.id);
      router.back();
    });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{
        title: bill.billNo,
        headerRight: () => (
          <View style={{ flexDirection: 'row' }}>
            <IconButton icon="create-outline" label="Edit bill"
              onPress={() => !demoLocked('Editing bills') && router.push({ pathname: '/bill/new', params: { id: bill.id } })} />
            <IconButton icon="trash-outline" label="Delete bill" color={colors.danger} onPress={onDelete} />
          </View>
        ),
      }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>

        {/* Card 1: summary */}
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 16, fontWeight: '700' }}>{bill.contactName}</Text>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {isReceivable ? 'Receivable' : 'Payable'} · Issued {shortDate(bill.issueDate)} · Due {shortDate(bill.dueDate)}
                {bill.recurring ? ' · monthly' : ''}
              </Text>
              {contact?.phone ? <Text style={{ fontSize: 12, color: colors.textMuted }}>📞 {contact.phone}</Text> : null}
            </View>
            <StatusBadge status={status} />
          </View>

          <View style={{ gap: 2 }}>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              {balance(bill) > 0 ? (isReceivable ? 'Balance to receive' : 'Balance to pay') : 'Balance'}
            </Text>
            <Text style={{ fontSize: 30, fontWeight: '700' }}>{money(Math.max(0, balance(bill)))}</Text>
          </View>

          <View style={{ gap: 6 }}>
            <View style={{ height: 8, borderRadius: 999, backgroundColor: colors.border, overflow: 'hidden' }}>
              <View style={{ width: `${pct}%`, height: 8, backgroundColor: colors.primary }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>
                {money(paid(bill))} {isReceivable ? 'received' : 'paid'}
              </Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>Total {money(total(bill))}</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 8, backgroundColor: due.bg }}>
            <Ionicons name={due.icon} size={16} color={due.fg} />
            <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: due.fg }}>{due.text}</Text>
            {balance(bill) > 0 && status !== 'draft' && (
              <Pressable onPress={() => setBillReminder(bill.id, reminderOff)}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: due.fg, textDecorationLine: 'underline' }}>
                  {reminderOff ? 'Turn on' : 'Turn off'}
                </Text>
              </Pressable>
            )}
          </View>
        </Card>

        {/* Card 2: advance available (receivable bills only) */}
        {showAdvance && adv && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 12,
            borderWidth: 1, borderColor: colors.advanceBorder, backgroundColor: colors.advanceTint }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.advanceDark }}>
                {money(adv.amount)} advance available
              </Text>
              <Text style={{ fontSize: 11, color: colors.advanceDark }}>
                Received from {adv.contactName} on {shortDate(adv.receivedOn)}
              </Text>
            </View>
            <Pressable onPress={onApply} accessibilityRole="button"
              style={({ pressed }) => ({ height: 40, paddingHorizontal: 18, borderRadius: 8, justifyContent: 'center',
                backgroundColor: colors.card, borderWidth: 1, borderColor: colors.advanceBorder, opacity: pressed ? 0.7 : 1 })}>
              <Text style={{ fontWeight: '700', color: colors.advanceDark }}>Apply</Text>
            </Pressable>
          </View>
        )}

        {/* Card 3: items */}
        <Card style={{ gap: 10 }}>
          <Text style={{ fontSize: 14, fontWeight: '700' }}>Items</Text>
          {bill.items.map(i => (
            <View key={i.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '600' }}>{i.description}</Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>{i.qty} × {money(i.rate)}</Text>
              </View>
              <Text style={{ fontSize: 13, fontWeight: '600' }}>{money(i.qty * i.rate)}</Text>
            </View>
          ))}
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <Row label="Subtotal" value={money(subTotal(bill))} muted />
          {bill.taxPercent > 0 && <Row label={`GST ${bill.taxPercent}%`} value={money(tax(bill))} muted />}
          {bill.discount > 0 && <Row label="Discount" value={`−${money(bill.discount)}`} muted />}
          <Row label="Total" value={money(total(bill))} bold />
          {bill.note ? <Text style={{ fontSize: 12, color: colors.textMuted }}>Note: {bill.note}</Text> : null}
        </Card>

        {/* Card 4: payment history */}
        <Card style={{ gap: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '700' }}>Payment history</Text>
          {bill.payments.length === 0 && (
            <Text style={{ fontSize: 13, color: colors.textMuted }}>No payments yet</Text>
          )}
          {bill.payments.map(p => {
            const isAdv = p.method === 'Advance adjusted';
            return (
              <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: isAdv ? colors.advanceTint : colors.primaryTint }}>
                  <Ionicons name={isAdv ? 'swap-horizontal' : 'checkmark'} size={16}
                    color={isAdv ? colors.advanceDark : colors.primaryDark} />
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600' }}>
                    {p.method}{p.reference && !isAdv ? ` · Ref ${p.reference}` : ''}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted }}>{shortDate(p.paidOn)}</Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '700', color: isReceivable ? colors.primaryDark : colors.danger }}>
                  {isReceivable ? '+' : '−'}{money(p.amount)}
                </Text>
                <IconButton icon="close-outline" label="Delete payment" color={colors.textMuted}
                  onPress={() => !demoLocked('Deleting payments') && confirm('Delete this payment?', `${money(p.amount)} on ${shortDate(p.paidOn)} will be removed.`,
                    () => deletePayment(bill.id, p.id))} />
              </View>
            );
          })}
        </Card>

        {/* Linked notes */}
        {linkedNotes.length > 0 && (
          <Card style={{ gap: 8 }}>
            <Text style={{ fontSize: 14, fontWeight: '700' }}>Notes</Text>
            {linkedNotes.map(n => (
              <Pressable key={n.id} onPress={() => router.push({ pathname: '/notes', params: { open: n.id } })}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="document-text-outline" size={16} color={colors.textMuted} />
                <Text style={{ flex: 1, fontSize: 13 }}>{n.title}</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </Pressable>
            ))}
          </Card>
        )}
      </ScrollView>

      <BottomBar>
        {sharing
          ? <View style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.primary} /></View>
          : <AppButton title={Platform.OS === 'web' ? 'Preview invoice' : 'Share PDF'} variant="outline" onPress={onShare} />}
        {status === 'draft' ? (
          <AppButton title="Mark as sent" onPress={() => { if (demoLocked('Sending bills')) return; markSent(bill.id); notify('Bill marked as sent ✅', 'Reminders are now active for this bill.'); }} />
        ) : balance(bill) > 0 ? (
          <AppButton title="Record payment" variant="positive"
            onPress={() => router.push({ pathname: '/bill/payment', params: { id: bill.id } })} />
        ) : null}
      </BottomBar>
    </View>
  );
}
