import { ScrollView, View, Pressable } from 'react-native';
import { Text } from '@/components/Themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Href } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import Card from '@/components/Card';
import { useAppStore } from '@/store/useAppStore';
import { getSummary, upcoming, balance, monthlyTotals, getStatus } from '@/domain/bill';
import { money, shortDate } from '@/utils/format';
import { useColors, useIsDark } from '@/theme';
import { IS_DEMO } from '@/config/variant';

function Tile({ label, value, sub, color, danger, onPress }:
  { label: string; value: string; sub: string; color: string; danger?: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} style={{ width: '31.5%', padding: 10, gap: 4, borderRadius: 10,
      borderWidth: 1, borderColor: danger ? colors.dangerBorder : colors.border, backgroundColor: danger ? colors.dangerTint : colors.card }}>
      <Text style={{ fontSize: 11, fontWeight: '600', color }}>{label}</Text>
      <Text style={{ fontSize: 14, fontWeight: '700' }} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={{ fontSize: 11, color: colors.textMuted }}>{sub}</Text>
    </Pressable>
  );
}

function Shortcut({ icon, label, href }: { icon: keyof typeof Ionicons.glyphMap; label: string; href: Href }) {
  const colors = useColors();
  return (
    <Pressable onPress={() => router.push(href)} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12,
      borderRadius: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }}>
      <Ionicons name={icon} size={20} color={colors.primaryDark} />
      <Text style={{ fontSize: 11, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

/** Opens the Bills tab with a status filter already selected */
const billsWith = (filter: string): Href => ({ pathname: '/bills', params: { filter } });

export default function Dashboard() {
  const colors = useColors();
  const bills = useAppStore(s => s.bills);
  const advances = useAppStore(s => s.advances);
  const businessName = useAppStore(s => s.settings.businessName);
  const ownerName = useAppStore(s => s.settings.ownerName);
  const contactsCount = useAppStore(s => s.contacts.length);
  const isNew = bills.length === 0;
  const isDark = useIsDark();
  const updateSettings = useAppStore(s => s.updateSettings);
  // quick toggle: switch to the opposite of what is showing now (Settings → Appearance can set "System" again)
  const toggleTheme = () => updateSettings({ themeMode: isDark ? 'light' : 'dark' });

  const s = getSummary(bills, advances);
  const next = upcoming(bills);
  const overdue = bills.filter(b => getStatus(b) === 'overdue');
  const monthly = monthlyTotals(bills);
  const max = Math.max(1, ...monthly.map(m => Math.max(m.sent, m.recv)));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              {ownerName ? `Hello, ${ownerName.split(' ')[0]} · ` : ''}
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
            <Text style={{ fontSize: 22, fontWeight: '700' }} numberOfLines={1}>{businessName || 'GramConnect Bills'}</Text>
          </View>
          <Pressable onPress={toggleTheme} accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            style={{ width: 44, height: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.border, marginRight: 8,
              alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card }}>
            <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={20} color={colors.text} />
          </Pressable>
          <Pressable onPress={() => router.push('/settings')} accessibilityLabel="Settings"
            style={{ width: 44, height: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.border,
              alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card }}>
            <Ionicons name="settings-outline" size={20} color={colors.text} />
          </Pressable>
        </View>

        {IS_DEMO && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
            backgroundColor: colors.warningTint, borderWidth: 1, borderColor: colors.warningBorder }}>
            <Ionicons name="flask-outline" size={16} color={colors.warningDark} />
            <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', color: colors.warningDark }}>DEMO · preview only — changes are not saved, some features are locked</Text>
          </View>
        )}

        {/* First-time user: a short checklist instead of empty numbers */}
        {isNew && (
          <Card style={{ gap: 12, borderColor: colors.primary }}>
            <Text style={{ fontSize: 16, fontWeight: '800' }}>Let’s set up your billing 🎉</Text>
            <Text style={{ fontSize: 13, color: colors.textMuted }}>Three quick steps and your dashboard comes alive.</Text>
            {[
              { done: contactsCount > 0, icon: 'person-add-outline' as const, title: 'Add your first customer', href: '/contacts/edit' as Href },
              { done: false, icon: 'receipt-outline' as const, title: 'Create your first bill', href: '/bill/new' as Href },
              { done: false, icon: 'wallet-outline' as const, title: 'Record an advance (if any)', href: '/advances/new' as Href },
            ].map(step => (
              <Pressable key={step.title} onPress={() => router.push(step.href)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, backgroundColor: colors.bg }}>
                <Ionicons name={step.done ? 'checkmark-circle' : step.icon} size={22} color={step.done ? colors.primary : colors.primaryDark} />
                <Text style={{ flex: 1, fontWeight: '600', color: step.done ? colors.textMuted : colors.text,
                  textDecorationLine: step.done ? 'line-through' : 'none' }}>{step.title}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </Pressable>
            ))}
          </Card>
        )}

        {/* Hero */}
        <View style={{ backgroundColor: colors.hero, borderRadius: 12, padding: 16, gap: 12 }}>
          <Text style={{ color: '#ccc', fontSize: 12 }}>Net balance (to receive − to pay)</Text>
          <Text style={{ color: '#fff', fontSize: 28, fontWeight: '700' }}>{money(s.toReceive - s.toPay)}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: 10 }}>
              <Text style={{ color: '#ccc', fontSize: 11 }}>To receive</Text>
              <Text style={{ color: '#7FF6AE', fontSize: 16, fontWeight: '700' }}>{money(s.toReceive)}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: 10 }}>
              <Text style={{ color: '#ccc', fontSize: 11 }}>To pay</Text>
              <Text style={{ color: '#FCA5A5', fontSize: 16, fontWeight: '700' }}>{money(s.toPay)}</Text>
            </View>
          </View>
        </View>

        {/* Tiles */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 }}>
          <Tile label="Sent" value={money(s.sent.amount)} sub={`${s.sent.count} bills`} color={colors.infoDark}
            onPress={() => router.push(billsWith('sent'))} />
          <Tile label="Received" value={money(s.received.amount)} sub={`${s.received.count} fully paid`} color={colors.primaryDark}
            onPress={() => router.push(billsWith('received'))} />
          <Tile label="Pending" value={money(s.pending.amount)} sub={`${s.pending.count} bills`} color={colors.warningDark}
            onPress={() => router.push(billsWith('pending'))} />
          <Tile label="Overdue" value={money(s.overdue.amount)} sub={`${s.overdue.count} bills`} color={colors.dangerDark} danger={s.overdue.count > 0}
            onPress={() => router.push(billsWith('overdue'))} />
          <Tile label="Advance" value={money(s.advance.amount)} sub={`${s.advance.count} unapplied`} color={colors.advanceDark}
            onPress={() => router.push('/advances')} />
          <Tile label="Drafts" value={String(s.drafts)} sub="not sent" color={colors.neutralDark}
            onPress={() => router.push(billsWith('draft'))} />
        </View>

        {/* Shortcuts to the other modules */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Shortcut icon="people-outline" label="Contacts" href="/contacts" />
          <Shortcut icon="wallet-outline" label="Advances" href="/advances" />
          <Shortcut icon="cloud-download-outline" label="Backup" href="/settings" />
        </View>

        {/* Overdue alert */}
        {overdue.length > 0 && (
          <Pressable onPress={() => router.push(billsWith('overdue'))}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 10,
              backgroundColor: colors.dangerTint, borderWidth: 1, borderColor: colors.dangerBorder }}>
            <Ionicons name="alert-circle-outline" size={20} color={colors.dangerDark} />
            <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: colors.dangerDark }}>
              {overdue.length} overdue · {money(s.overdue.amount)} needs follow-up
            </Text>
            <Ionicons name="chevron-forward" size={18} color={colors.dangerDark} />
          </Pressable>
        )}

        {/* Upcoming */}
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 14, fontWeight: '700' }}>Upcoming in 7 days</Text>
            <Pressable onPress={() => router.push('/reminders')}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.primaryDark }}>Reminders</Text>
            </Pressable>
          </View>
          {next.length === 0 && <Text style={{ color: colors.textMuted, fontSize: 13 }}>Nothing due this week</Text>}
          {next.map(b => (
            <Pressable key={b.id} onPress={() => router.push(`/bill/${b.id}`)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={{ width: 52, fontSize: 12, fontWeight: '700', color: colors.warningDark }}>{shortDate(b.dueDate)}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '600' }}>{b.contactName}</Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>{b.billNo}</Text>
              </View>
              <Text style={{ fontWeight: '700', color: b.direction === 'receivable' ? colors.primaryDark : colors.danger }}>
                {b.direction === 'receivable' ? '+' : '−'}{money(balance(b))}
              </Text>
            </Pressable>
          ))}
        </Card>

        {/* Chart: plain Views, no library needed — built from real bills */}
        {!isNew && <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 14, fontWeight: '700' }}>Billed vs Received</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: colors.chartMuted }} />
                <Text style={{ fontSize: 11, color: colors.textMuted }}>Billed</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: colors.primary }} />
                <Text style={{ fontSize: 11, color: colors.textMuted }}>Received</Text>
              </View>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 90 }}>
            {monthly.map(m => (
              <View key={m.key} style={{ alignItems: 'center', gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
                  <View style={{ width: 10, height: Math.max(2, (m.sent / max) * 70), backgroundColor: colors.chartMuted, borderRadius: 3 }} />
                  <View style={{ width: 10, height: Math.max(2, (m.recv / max) * 70), backgroundColor: colors.primary, borderRadius: 3 }} />
                </View>
                <Text style={{ fontSize: 10, color: colors.textMuted }}>{m.m}</Text>
              </View>
            ))}
          </View>
        </Card>}
      </ScrollView>
    </SafeAreaView>
  );
}
