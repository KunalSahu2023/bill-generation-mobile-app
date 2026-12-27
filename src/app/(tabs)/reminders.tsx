import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Text } from '@/components/Themed';
import { router, useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import Card from '@/components/Card';
import Chip from '@/components/Chip';
import { useAppStore } from '@/store/useAppStore';
import { balance, getStatus, upcoming } from '@/domain/bill';
import {
  ensurePermission, isPermissionGranted, notificationsSupported, scheduledCount, sendTestReminder, syncReminders,
} from '@/services/notifications';
import { ReminderOffset } from '@/types';
import { daysUntil, money, shortDate } from '@/utils/format';
import { notify } from '@/utils/notify';
import { useColors } from '@/theme';

const TIMINGS: { offset: ReminderOffset; label: string }[] = [
  { offset: 3, label: '3 days before' },
  { offset: 1, label: '1 day before' },
  { offset: 0, label: 'On due date' },
];
const HOURS = [8, 9, 10, 18];

const dueText = (iso: string) => {
  const d = daysUntil(iso);
  if (d === 0) return 'Due today';
  if (d === 1) return 'Due tomorrow';
  return `Due in ${d} days`;
};

export default function Reminders() {
  const colors = useColors();
  const bills = useAppStore(s => s.bills);
  const prefs = useAppStore(s => s.reminderPrefs);
  const { toggleOffset, setBillReminder } = useAppStore.getState();
  const [permission, setPermission] = useState<'granted' | 'denied' | 'unknown'>('unknown');
  const [scheduled, setScheduled] = useState<number | null>(null);

  const overdue = bills.filter(b => getStatus(b) === 'overdue');
  const soon = upcoming(bills, 30);
  const thisWeek = soon.filter(b => daysUntil(b.dueDate) <= 7);
  const later = soon.filter(b => daysUntil(b.dueDate) > 7);
  const next = thisWeek[0] ?? soon[0];

  // Refresh permission + scheduled count whenever the tab is opened
  const refresh = useCallback(() => {
    if (!notificationsSupported) return;
    isPermissionGranted().then(ok => setPermission(ok ? 'granted' : 'denied')).catch(() => {});
    scheduledCount().then(setScheduled).catch(() => {});
  }, []);
  useFocusEffect(refresh);
  useEffect(() => {
    const t = setTimeout(refresh, 1200); // after the root layout re-syncs
    return () => clearTimeout(t);
  }, [bills, prefs, refresh]);

  const enable = async () => {
    const ok = await ensurePermission();
    setPermission(ok ? 'granted' : 'denied');
    if (ok) {
      const n = await syncReminders(bills, prefs);
      setScheduled(n);
      notify('Reminders on ✅', `${n} reminder${n === 1 ? '' : 's'} scheduled on this phone.`);
    } else {
      notify('Notifications are blocked', 'Allow notifications for this app in your phone Settings.');
    }
  };

  const test = async () => {
    if (!next) return;
    if (!notificationsSupported) {
      notify(`${next.billNo} · ${dueText(next.dueDate).toLowerCase()}`, `${next.contactName} · ${money(balance(next))}\n\n(Real notifications work in the Android app, not in the browser.)`);
      return;
    }
    const ok = await sendTestReminder(next);
    notify(ok ? 'Test reminder in 5 seconds ⏰' : 'Notifications are blocked', ok ? 'Lock your phone or go to the home screen to see it.' : 'Allow notifications in phone Settings.');
  };

  const BillRow = ({ id, first }: { id: string; first: boolean }) => {
    const b = bills.find(x => x.id === id)!;
    const on = !prefs.disabledBillIds.includes(b.id);
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12,
        borderTopWidth: first ? 0 : 1, borderColor: colors.border }}>
        <Pressable style={{ flex: 1, gap: 2 }} onPress={() => router.push(`/bill/${b.id}`)}>
          <Text style={{ fontSize: 13, fontWeight: '600' }}>
            {b.direction === 'receivable' ? '↓' : '↑'} {b.contactName} · {money(balance(b))}
          </Text>
          <Text style={{ fontSize: 11, color: colors.textMuted }}>
            {dueText(b.dueDate)} · {shortDate(b.dueDate)}{b.recurring ? ' · monthly' : ''}
          </Text>
        </Pressable>
        <Switch value={on} onValueChange={v => setBillReminder(b.id, v)}
          trackColor={{ true: colors.primary, false: colors.border }} />
      </View>
    );
  };

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 14 }}>
      {/* Status of real notifications */}
      {notificationsSupported ? (
        permission !== 'granted' ? (
          <Pressable onPress={enable} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: 12,
            backgroundColor: colors.warningTint, borderWidth: 1, borderColor: colors.warningBorder }}>
            <Ionicons name="notifications-off-outline" size={20} color={colors.warningDark} />
            <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: colors.warningDark }}>
              Turn on notifications to get bill reminders
            </Text>
            <Text style={{ fontSize: 13, fontWeight: '700', color: colors.warningDark }}>Enable</Text>
          </Pressable>
        ) : (
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: colors.primaryTint }}>
            <Ionicons name="notifications-outline" size={20} color={colors.primaryDark} />
            <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: colors.primaryDark }}>
              Reminders active · {scheduled ?? '…'} scheduled on this phone
            </Text>
          </View>
        )
      ) : (
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: colors.infoTint }}>
          <Ionicons name="information-circle-outline" size={20} color={colors.infoDark} />
          <Text style={{ flex: 1, fontSize: 12, color: colors.infoDark }}>
            Reminders are saved. Notifications are delivered in the mobile app.
          </Text>
        </View>
      )}

      {/* Notification preview */}
      {next && (
        <View style={{ gap: 6 }}>
          <View style={{ backgroundColor: colors.hero, borderRadius: 14, padding: 12, flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="receipt-outline" size={18} color="#fff" />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: '#A1A1AA', fontSize: 11 }}>GRAMCONNECT BILLS</Text>
                <Text style={{ color: '#A1A1AA', fontSize: 11 }}>{String(prefs.hour).padStart(2, '0')}:00</Text>
              </View>
              <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>
                {next.billNo} · {dueText(next.dueDate).toLowerCase()}
              </Text>
              <Text style={{ color: '#D4D4D8', fontSize: 12 }}>
                {next.direction === 'receivable' ? `${next.contactName} owes you ${money(balance(next))}` : `Pay ${money(balance(next))} to ${next.contactName}`}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 11, color: colors.textMuted }}>Preview of the phone notification</Text>
            <Pressable onPress={test} hitSlop={8}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.primaryDark }}>Send test</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Overdue */}
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.dangerDark }}>Overdue · {overdue.length}</Text>
        <Card style={{ padding: 0, borderColor: overdue.length ? colors.dangerBorder : colors.border }}>
          {overdue.length === 0 && <Text style={{ padding: 12, color: colors.textMuted }}>Nothing overdue 🎉</Text>}
          {overdue.map((b, i) => (
            <Pressable key={b.id} onPress={() => router.push(`/bill/${b.id}`)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderTopWidth: i === 0 ? 0 : 1, borderColor: colors.border }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 13, fontWeight: '600' }}>{b.contactName}</Text>
                <Text style={{ fontSize: 11, color: colors.dangerDark }}>
                  {-daysUntil(b.dueDate)} days overdue · {b.direction === 'receivable' ? `to receive · ${b.billNo}` : 'to pay'}
                </Text>
              </View>
              <Text style={{ fontSize: 13, fontWeight: '700' }}>{money(balance(b))}</Text>
            </Pressable>
          ))}
        </Card>
      </View>

      {/* This week */}
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textMuted }}>This week · {thisWeek.length}</Text>
        <Card style={{ padding: 0 }}>
          {thisWeek.length === 0 && <Text style={{ padding: 12, color: colors.textMuted }}>No bills due in the next 7 days</Text>}
          {thisWeek.map((b, i) => <BillRow key={b.id} id={b.id} first={i === 0} />)}
        </Card>
      </View>

      {/* Later this month */}
      {later.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textMuted }}>Next 30 days · {later.length}</Text>
          <Card style={{ padding: 0 }}>
            {later.map((b, i) => <BillRow key={b.id} id={b.id} first={i === 0} />)}
          </Card>
        </View>
      )}

      {/* Default timing */}
      <Card style={{ gap: 10 }}>
        <Text style={{ fontSize: 13, fontWeight: '700' }}>Remind me</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {TIMINGS.map(t => (
            <Chip key={t.offset} label={t.label} active={prefs.offsets.includes(t.offset)} onPress={() => toggleOffset(t.offset)} />
          ))}
        </View>
        <Text style={{ fontSize: 13, fontWeight: '700', marginTop: 4 }}>At</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {HOURS.map(h => (
            <Chip key={h} label={h < 12 ? `${h}:00 AM` : `${h - 12}:00 PM`} active={prefs.hour === h}
              onPress={() => useAppStore.setState(s => ({ reminderPrefs: { ...s.reminderPrefs, hour: h } }))} />
          ))}
        </View>
        <Text style={{ fontSize: 11, color: colors.textMuted }}>Works offline · saved on this phone</Text>
      </Card>
    </ScrollView>
  );
}
