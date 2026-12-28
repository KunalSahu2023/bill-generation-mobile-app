import AppButton from '@/components/AppButton';
import Card from '@/components/Card';
import Chip from '@/components/Chip';
import Field, { useInputStyle } from '@/components/Field';
import Segmented from '@/components/Segmented';
import { Text, TextInput } from '@/components/Themed';
import { DEVELOPER_CREDIT, SUPPORT_URL } from '@/config/brand';
import { IS_DEMO, demoLocked } from '@/config/variant';
import { biometricInfo, biometricUnlock, changePassword, deleteAccount, getAccount, passwordProblem } from '@/services/auth';
import { exportBackup, parseBackup } from '@/services/backup';
import { clearLogs, getLogs, logger, shareLogs, userVersionText } from '@/services/logger';
import { useAppStore } from '@/store/useAppStore';
import { useSession } from '@/store/useSession';
import { useColors } from '@/theme';
import { ThemeMode } from '@/types';
import { confirm, notify } from '@/utils/notify';
import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

const GST_OPTIONS = [0, 5, 12, 18, 28];
const LOCK_OPTIONS = [{ s: 0, label: 'Immediately' }, { s: 60, label: '1 min' }, { s: 300, label: '5 min' }, { s: 900, label: '15 min' }];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.5 }}>{title.toUpperCase()}</Text>
      <Card style={{ gap: 12 }}>{children}</Card>
    </View>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const inputStyle = useInputStyle();
  const settings = useAppStore(s => s.settings);
  // useShallow: the selector returns a new object, so compare its fields (otherwise Zustand v5 re-renders forever)
  const counts = useAppStore(useShallow(s => ({ bills: s.bills.length, contacts: s.contacts.length, notes: s.notes.length, advances: s.advances.length })));
  const { updateSettings, exportData, importData, clearAllData, eraseEverything, peekInvoiceNo } = useAppStore.getState();
  const lock = useSession(s => s.lock);
  const insets = useSafeAreaInsets();

  // security
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState({ available: false, label: 'Fingerprint' });
  const [showPwForm, setShowPwForm] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const [logStats, setLogStats] = useState({ total: 0, errors: 0 });
  const refreshLogStats = () => getLogs().then(l => setLogStats({ total: l.length, errors: l.filter(e => e.level === 'error').length }));
  useEffect(() => {
    refreshLogStats();
    getAccount().then(a => setUsername(a?.username ?? ''));
    biometricInfo().then(setBio);
  }, []);

  const savePassword = async () => {
    const problem = passwordProblem(pw.next);
    if (problem) return setPwError(problem);
    if (pw.next !== pw.confirm) return setPwError('New passwords do not match');
    if (!(await changePassword(pw.current, pw.next))) return setPwError('Current password is wrong');
    setPw({ current: '', next: '', confirm: '' });
    setPwError('');
    setShowPwForm(false);
    notify('Password changed ✅');
  };

  const toggleBiometric = async (on: boolean) => {
    // confirm it is really the owner before turning it on
    if (on && !(await biometricUnlock())) return;
    updateSettings({ biometricEnabled: on });
  };

  const [form, setForm] = useState(settings);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm(f => ({ ...f, [k]: v }));
  // compare only the fields this form edits (security toggles save on their own)
  const strip = ({ autoLockSeconds: _a, biometricEnabled: _b, themeMode: _t, ...rest }: typeof settings) => JSON.stringify(rest);
  const dirty = strip(form) !== strip(settings);

  const save = () => {
    if (demoLocked('Changing business settings')) return;
    if (!form.businessName.trim()) return notify('Business name is required');
    // security fields are saved instantly by their own controls — keep the latest values
    if (form.gstin && !/^[0-9A-Z]{15}$/i.test(form.gstin.trim())) return notify('GSTIN looks wrong', 'A GSTIN has exactly 15 letters/digits.');
    const next = Number(form.nextInvoiceNo);
    if (!Number.isInteger(next) || next < 1) return notify('Next bill number must be a whole number');
    const { autoLockSeconds: _a, biometricEnabled: _b, themeMode: _t, ...profile } = form;
    updateSettings({
      ...profile, businessName: profile.businessName.trim(), gstin: profile.gstin.trim().toUpperCase(),
      invoicePrefix: profile.invoicePrefix.trim().toUpperCase() || 'INV', nextInvoiceNo: next
    });
    notify('Settings saved ✅');
  };

  const doExport = async () => {
    try {
      await exportBackup(exportData());
      logger.info('backup_exported');
    } catch (e) {
      logger.error('backup_export_failed', e);
      notify('Backup failed', e instanceof Error ? e.message : String(e));
    }
  };

  const doImport = () => {
    try {
      const data = parseBackup(importText);
      confirm('Replace all data?', 'Everything on this phone will be replaced with the backup.', () => {
        try {
          importData(data);
          setForm(useAppStore.getState().settings);
          setImportText('');
          setShowImport(false);
          notify('Backup restored ✅');
        } catch (e) {
          notify('Restore failed', e instanceof Error ? e.message : String(e));
        }
      }, 'Replace');
    } catch (e) {
      notify('Restore failed', e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 32 + insets.bottom }} keyboardShouldPersistTaps="handled">
        <Section title="Appearance">
          <Text style={{ fontSize: 13, fontWeight: '600' }}>Theme</Text>
          <Segmented<ThemeMode> value={settings.themeMode ?? 'system'} onChange={m => updateSettings({ themeMode: m })}
            options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
          <Text style={{ fontSize: 12, color: colors.textMuted }}>
            System follows your phone’s light/dark setting automatically.
          </Text>
        </Section>

        <Section title="Business profile (shown on bill PDF)">
          <Field label="Business name" value={form.businessName} onChangeText={set('businessName')} />
          <Field label="Owner name" value={form.ownerName} onChangeText={set('ownerName')} placeholder="Optional" />
          <Field label="Phone" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="Optional" />
          <Field label="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" placeholder="Optional" />
          <Field label="Address" value={form.address} onChangeText={set('address')} multiline placeholder="Optional" />
          <Field label="GSTIN" value={form.gstin} onChangeText={set('gstin')} autoCapitalize="characters" placeholder="Optional · 15 characters" />
          <Field label="UPI ID (printed on unpaid bills)" value={form.upiId} onChangeText={set('upiId')} autoCapitalize="none" placeholder="e.g. shop@upi" />
        </Section>

        <Section title="Bill defaults">
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 13, fontWeight: '600' }}>Default GST</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {GST_OPTIONS.map(g => <Chip key={g} label={`${g}%`} active={form.defaultGst === g} onPress={() => setForm(f => ({ ...f, defaultGst: g }))} />)}
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Bill prefix" value={form.invoicePrefix} onChangeText={set('invoicePrefix')} autoCapitalize="characters" style={{ flex: 1 }} />
            <Field label="Next number" value={String(form.nextInvoiceNo)} onChangeText={v => setForm(f => ({ ...f, nextInvoiceNo: Number(v.replace(/\D/g, '')) || 0 }))}
              keyboardType="numeric" style={{ flex: 1 }} />
          </View>
          <Text style={{ fontSize: 12, color: colors.textMuted }}>Next bill will be numbered {peekInvoiceNo()} (after saving)</Text>
        </Section>

        <AppButton title={dirty ? 'Save settings' : 'Saved'} onPress={save} />

        {!IS_DEMO && (<>
          <Section title="Backup & data">
            <Text style={{ fontSize: 13, color: colors.textMuted }}>
              All data is stored only on this phone: {counts.bills} bills, {counts.contacts} contacts, {counts.notes} notes, {counts.advances} advances.
              Export a backup regularly — uninstalling the app deletes the data.
            </Text>
            <Pressable onPress={doExport} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <Ionicons name="cloud-upload-outline" size={20} color={colors.primaryDark} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '600' }}>Export backup</Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>
                  {Platform.OS === 'web' ? 'Downloads a .json file' : 'Share to WhatsApp / email / Drive'}
                </Text>
              </View>
            </Pressable>
            <Pressable onPress={() => setShowImport(s => !s)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <Ionicons name="cloud-download-outline" size={20} color={colors.primaryDark} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '600' }}>Restore backup</Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>Paste the exported backup text</Text>
              </View>
            </Pressable>
            {showImport && (
              <View style={{ gap: 8 }}>
                <TextInput value={importText} onChangeText={setImportText} multiline placeholder='{"app":"gramconnect-bills", …}'
                  placeholderTextColor={colors.textMuted}
                  style={[inputStyle, { height: 120, paddingTop: 10, textAlignVertical: 'top', fontSize: 12 }]} />
                <AppButton title="Restore" onPress={doImport} />
              </View>
            )}
          </Section>

        </>)}

        {!IS_DEMO && (<>
          <Section title="Security">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name="person-circle-outline" size={22} color={colors.primaryDark} />
              <Text style={{ flex: 1, fontWeight: '600' }}>Signed in as {username || '—'}</Text>
              <Pressable onPress={lock} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.control }}>
                <Text style={{ fontWeight: '700' }}>Lock now</Text>
              </Pressable>
            </View>

            <Pressable onPress={() => { setShowPwForm(v => !v); setPwError(''); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <Ionicons name="key-outline" size={20} color={colors.primaryDark} />
              <Text style={{ flex: 1, fontWeight: '600' }}>Change password</Text>
              <Ionicons name={showPwForm ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
            </Pressable>
            {showPwForm && (
              <View style={{ gap: 10 }}>
                <Field label="Current password" value={pw.current} onChangeText={v => setPw(p => ({ ...p, current: v }))} secureTextEntry autoCapitalize="none" />
                <Field label="New password" value={pw.next} onChangeText={v => setPw(p => ({ ...p, next: v }))} secureTextEntry autoCapitalize="none"
                  placeholder="6+ characters, letters + numbers" />
                <Field label="Confirm new password" value={pw.confirm} onChangeText={v => setPw(p => ({ ...p, confirm: v }))} secureTextEntry autoCapitalize="none"
                  error={pwError} />
                <AppButton title="Update password" onPress={savePassword} />
              </View>
            )}

            {bio.available && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name="finger-print" size={20} color={colors.primaryDark} />
                <Text style={{ flex: 1, fontWeight: '600' }}>Unlock with {bio.label}</Text>
                <Switch value={settings.biometricEnabled} onValueChange={toggleBiometric} trackColor={{ true: colors.primary, false: colors.border }} />
              </View>
            )}

            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: '600' }}>Auto-lock when the app is in the background</Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {LOCK_OPTIONS.map(o => (
                  <Chip key={o.s} label={o.label} active={settings.autoLockSeconds === o.s} onPress={() => updateSettings({ autoLockSeconds: o.s })} />
                ))}
              </View>
            </View>
          </Section>

        </>)}

        <Section title="Help & support">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="information-circle-outline" size={20} color={colors.primaryDark} />
            <Text style={{ flex: 1, fontWeight: '600' }}>Version</Text>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>{userVersionText()}</Text>
          </View>
          <Pressable onPress={() => { logger.info('logs_shared_by_user'); shareLogs().catch(e => notify('Could not share logs', String(e))); }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
            <Ionicons name="bug-outline" size={20} color={colors.primaryDark} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600' }}>Share diagnostic logs</Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>
                {logStats.total} entries · {logStats.errors} error{logStats.errors === 1 ? '' : 's'} · send to your support contact if something goes wrong
              </Text>
            </View>
          </Pressable>
          <Pressable onPress={() => confirm('Clear diagnostic logs?', 'Only the error log is cleared — your bills and data are not touched.', () => { clearLogs().then(refreshLogStats); }, 'Clear')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
            <Ionicons name="close-circle-outline" size={20} color={colors.textMuted} />
            <Text style={{ flex: 1, fontWeight: '600', color: colors.textMuted }}>Clear logs</Text>
          </Pressable>
          <Text style={{ fontSize: 11, color: colors.textMuted }}>
            Logs contain app events and error messages only — never passwords, amounts, names or notes.
          </Text>
          <Pressable onPress={() => Linking.openURL(SUPPORT_URL).catch(() => notify('No email app', 'Write to kunalsahu3131@gmail.com'))}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.primaryDark} />
            <Text style={{ flex: 1, fontWeight: '600' }}>Contact support</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        </Section>

        {IS_DEMO && (
          <Section title="Demo version">
            <Text style={{ fontSize: 13, color: colors.textMuted }}>
              This is a preview of the app with sample data. Changes are not saved — the demo resets every time it opens.
              Creating and editing bills, payments, contacts and notes, backups and security are available in the full version.
            </Text>
            <Pressable onPress={() => confirm('Reset the demo?', 'The sample data will be restored.', () => { useAppStore.getState().loadSampleData(); setForm(useAppStore.getState().settings); }, 'Reset')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <Ionicons name="refresh-outline" size={20} color={colors.warningDark} />
              <Text style={{ flex: 1, fontWeight: '600', color: colors.warningDark }}>Reset demo</Text>
            </Pressable>
          </Section>
        )}

        {!IS_DEMO && (<>
          <Section title="Danger zone">
            <Pressable onPress={() => confirm('Delete all business data?', 'Every bill, payment, contact, advance and note will be permanently deleted. Your business profile and login stay. Export a backup first if you need it.', () => { clearAllData(); setForm(useAppStore.getState().settings); }, 'Delete data')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <Ionicons name="trash-outline" size={20} color={colors.danger} />
              <Text style={{ flex: 1, fontWeight: '600', color: colors.danger }}>Delete all business data</Text>
            </Pressable>
            <Pressable onPress={() => confirm('Erase the app?', 'Your login, business profile and ALL data will be permanently deleted, and the app will start the setup again.', async () => { await deleteAccount(); eraseEverything(); }, 'Erase app')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <Ionicons name="nuclear-outline" size={20} color={colors.danger} />
              <Text style={{ flex: 1, fontWeight: '600', color: colors.danger }}>Erase app & sign out</Text>
            </Pressable>
          </Section>

        </>)}

        <Text style={{ textAlign: 'center', fontSize: 11, color: colors.textMuted }}>
          {Constants.expoConfig?.name ?? 'GramConnect Bills'} · works offline
        </Text>
        <Text style={{ textAlign: 'center', fontSize: 11, color: colors.textMuted, fontWeight: '600', marginTop: -10 }}>
          {DEVELOPER_CREDIT}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
