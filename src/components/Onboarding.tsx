import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Text } from './Themed';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import AppButton from './AppButton';
import BottomBar from './BottomBar';
import Chip from './Chip';
import Field from './Field';
import { useAppStore } from '@/store/useAppStore';
import { useSession } from '@/store/useSession';
import { biometricInfo, createAccount, passwordProblem } from '@/services/auth';
import { ensurePermission, notificationsSupported } from '@/services/notifications';
import { notify } from '@/utils/notify';
import { useColors } from '@/theme';
import { DEVELOPER_CREDIT } from '@/config/brand';

const STEPS = ['Welcome', 'Business', 'Login', 'Preferences'] as const;
const GST_OPTIONS = [0, 5, 12, 18, 28];
const LOCK_OPTIONS = [{ s: 0, label: 'Immediately' }, { s: 60, label: '1 min' }, { s: 300, label: '5 min' }];

const FEATURES: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[] = [
  { icon: 'receipt-outline', title: 'Create bills in seconds', text: 'GST, discounts, PDF sharing on WhatsApp' },
  { icon: 'pie-chart-outline', title: 'Know where your money is', text: 'Sent, received, pending, overdue & advances' },
  { icon: 'notifications-outline', title: 'Never miss a due date', text: 'Automatic payment reminders' },
  { icon: 'document-text-outline', title: 'Notes & checklists', text: 'Linked to bills and customers' },
];

/**
 * First-launch setup: business profile → secure login → preferences.
 * Shown as a full-screen layer above the app until finished.
 */
export default function Onboarding({ onDone }: { onDone: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const existing = useAppStore(s => s.settings);
  const completeOnboarding = useAppStore(s => s.completeOnboarding);
  const unlock = useSession(s => s.unlock);

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // business
  const [businessName, setBusinessName] = useState(existing.businessName);
  const [ownerName, setOwnerName] = useState(existing.ownerName);
  const [phone, setPhone] = useState(existing.phone);
  const [email, setEmail] = useState(existing.email);
  const [showTax, setShowTax] = useState(false);
  const [gstin, setGstin] = useState(existing.gstin);
  const [upiId, setUpiId] = useState(existing.upiId);
  const [address, setAddress] = useState(existing.address);
  // login
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [bio, setBio] = useState({ available: false, label: 'Fingerprint' });
  const [useBio, setUseBio] = useState(false);
  // preferences
  const [gst, setGst] = useState(existing.defaultGst);
  const [prefix, setPrefix] = useState(existing.invoicePrefix || 'INV');
  const [autoLock, setAutoLock] = useState(60);
  const [reminders, setReminders] = useState(true);

  useEffect(() => { biometricInfo().then(setBio); }, []);

  const next = () => {
    const e: Record<string, string> = {};
    if (step === 1) {
      if (!businessName.trim()) e.businessName = 'Enter your business name';
      if (!ownerName.trim()) e.ownerName = 'Enter your name';
      if (phone && !/^[0-9+ -]{8,15}$/.test(phone.trim())) e.phone = 'Enter a valid phone number';
      if (gstin && !/^[0-9A-Z]{15}$/i.test(gstin.trim())) e.gstin = 'GSTIN has exactly 15 letters/digits';
      if (!username) setUsername(ownerName.trim().split(/\s+/)[0]?.toLowerCase() ?? '');
    }
    if (step === 2) {
      if (!/^[a-zA-Z0-9._-]{3,20}$/.test(username.trim())) e.username = '3–20 letters, numbers, . _ -';
      const p = passwordProblem(password);
      if (p) e.password = p;
      else if (password !== confirmPw) e.confirm = 'Passwords do not match';
    }
    setErrors(e);
    if (Object.keys(e).length === 0) setStep(s => s + 1);
  };

  const finish = async () => {
    setSaving(true);
    try {
      await createAccount(username.trim(), password);
      completeOnboarding({
        businessName: businessName.trim(), ownerName: ownerName.trim(), phone: phone.trim(), email: email.trim(),
        gstin: gstin.trim().toUpperCase(), upiId: upiId.trim(), address: address.trim(),
        defaultGst: gst, invoicePrefix: prefix.trim().toUpperCase() || 'INV', nextInvoiceNo: 1,
        autoLockSeconds: autoLock, biometricEnabled: useBio && bio.available,
      });
      if (reminders && notificationsSupported) await ensurePermission().catch(() => false);
      unlock(username.trim());
      onDone();
    } catch (e) {
      notify('Could not finish setup', e instanceof Error ? e.message : String(e));
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg, zIndex: 50 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Desktop web: keep setup phone-width in the middle; the background still fills the window */}
      <View style={{ flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
        {/* header: back + step progress */}
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: colors.card, gap: 10,
          borderBottomWidth: step === 0 ? 0 : 1, borderColor: colors.border }}>
          {step > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Pressable onPress={() => { setErrors({}); setStep(s => s - 1); }} hitSlop={10} accessibilityLabel="Back"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                <Ionicons name="chevron-back" size={22} color={colors.text} />
                <Text style={{ fontSize: 15, fontWeight: '600' }}>Back</Text>
              </Pressable>
              <Text style={{ fontSize: 12, color: colors.textMuted, fontWeight: '600' }}>Step {step} of {STEPS.length - 1}</Text>
            </View>
          )}
          {step > 0 && (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {STEPS.slice(1).map((_, i) => (
                <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < step ? colors.primary : colors.border }} />
              ))}
            </View>
          )}
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <View style={{ gap: 22, alignItems: 'center', paddingTop: 12 }}>
              <View style={{ width: 96, height: 96, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Image source={require('../../assets/images/splash-icon.png')} style={{ width: 80, height: 80 }} />
              </View>
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 26, fontWeight: '800', textAlign: 'center' }}>Welcome to{'\n'}GramConnect Bills</Text>
                <Text style={{ fontSize: 14, color: colors.textMuted, textAlign: 'center' }}>
                  Simple billing for your business. Works offline — your data stays on this phone.
                </Text>
              </View>
              <View style={{ alignSelf: 'stretch', gap: 12 }}>
                {FEATURES.map(f => (
                  <View key={f.title} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: 12,
                    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }}>
                    <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={f.icon} size={20} color={colors.primaryDark} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700' }}>{f.title}</Text>
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>{f.text}</Text>
                    </View>
                  </View>
                ))}
              </View>
              <Text style={{ fontSize: 12, color: colors.textMuted, fontWeight: '600' }}>{DEVELOPER_CREDIT}</Text>
            </View>
          )}

          {step === 1 && (
            <>
              <View style={{ gap: 4 }}>
                <Text style={{ fontSize: 22, fontWeight: '800' }}>Your business</Text>
                <Text style={{ fontSize: 13, color: colors.textMuted }}>Printed on every bill you share. You can change it later in Settings.</Text>
              </View>
              <Field label="Business name *" value={businessName} onChangeText={setBusinessName} placeholder="e.g. Sharma Traders" error={errors.businessName} />
              <Field label="Your name *" value={ownerName} onChangeText={setOwnerName} placeholder="e.g. Ramesh Sharma" error={errors.ownerName} />
              <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="Optional" error={errors.phone} />
              <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="Optional" />
              <Pressable onPress={() => setShowTax(s => !s)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name={showTax ? 'chevron-down' : 'chevron-forward'} size={16} color={colors.primaryDark} />
                <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>Add GST, UPI & address (optional)</Text>
              </Pressable>
              {showTax && (
                <>
                  <Field label="GSTIN" value={gstin} onChangeText={setGstin} autoCapitalize="characters" placeholder="15 characters" error={errors.gstin} />
                  <Field label="UPI ID (printed on unpaid bills)" value={upiId} onChangeText={setUpiId} autoCapitalize="none" placeholder="e.g. shop@upi" />
                  <Field label="Address" value={address} onChangeText={setAddress} multiline placeholder="Shown on the bill PDF" />
                </>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <View style={{ gap: 4 }}>
                <Text style={{ fontSize: 22, fontWeight: '800' }}>Create your login</Text>
                <Text style={{ fontSize: 13, color: colors.textMuted }}>
                  Only someone with this username and password can open the app. Keep them safe — there is no online reset.
                </Text>
              </View>
              <Field label="Username *" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false}
                placeholder="e.g. ramesh" error={errors.username} textContentType="username" />
              <Field label="Password *" value={password} onChangeText={setPassword} secureTextEntry={!showPw} autoCapitalize="none"
                placeholder="At least 6 characters, letters + numbers" error={errors.password} textContentType="newPassword" />
              <Field label="Confirm password *" value={confirmPw} onChangeText={setConfirmPw} secureTextEntry={!showPw} autoCapitalize="none"
                placeholder="Type it again" error={errors.confirm} textContentType="newPassword" />
              <Pressable onPress={() => setShowPw(s => !s)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
                <Text style={{ color: colors.textMuted, fontWeight: '600' }}>{showPw ? 'Hide password' : 'Show password'}</Text>
              </Pressable>
              {bio.available && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12,
                  backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }}>
                  <Ionicons name="finger-print" size={24} color={colors.primaryDark} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700' }}>Unlock with {bio.label}</Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>Faster unlock. Your password still works.</Text>
                  </View>
                  <Switch value={useBio} onValueChange={setUseBio} trackColor={{ true: colors.primary, false: colors.border }} />
                </View>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <View style={{ gap: 4 }}>
                <Text style={{ fontSize: 22, fontWeight: '800' }}>A few preferences</Text>
                <Text style={{ fontSize: 13, color: colors.textMuted }}>All of these can be changed later in Settings.</Text>
              </View>
              <View style={{ gap: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '600' }}>Usual GST on your bills</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {GST_OPTIONS.map(g => <Chip key={g} label={`${g}%`} active={gst === g} onPress={() => setGst(g)} />)}
                </View>
              </View>
              <Field label="Bill number prefix" value={prefix} onChangeText={setPrefix} autoCapitalize="characters"
                placeholder="INV" maxLength={6} />
              <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: -8 }}>
                Your first bill will be {(prefix.trim().toUpperCase() || 'INV')}-{new Date().getFullYear()}-0001
              </Text>
              <View style={{ gap: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '600' }}>Lock the app when I leave it</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {LOCK_OPTIONS.map(o => <Chip key={o.s} label={o.label} active={autoLock === o.s} onPress={() => setAutoLock(o.s)} />)}
                </View>
              </View>
              {notificationsSupported && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12,
                  backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }}>
                  <Ionicons name="notifications-outline" size={22} color={colors.primaryDark} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700' }}>Payment reminders</Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>3 days and 1 day before each due date, at 9 AM</Text>
                  </View>
                  <Switch value={reminders} onValueChange={setReminders} trackColor={{ true: colors.primary, false: colors.border }} />
                </View>
              )}
            </>
          )}
        </ScrollView>

        <BottomBar>
          {saving ? (
            <View style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 }}>
              <ActivityIndicator color={colors.primary} />
              <Text style={{ fontWeight: '600' }}>Securing your account…</Text>
            </View>
          ) : step === 0 ? (
            <AppButton title="Get started" variant="positive" onPress={() => setStep(1)} />
          ) : step < STEPS.length - 1 ? (
            <AppButton title="Continue" onPress={next} />
          ) : (
            <AppButton title="Finish setup" variant="positive" onPress={finish} />
          )}
        </BottomBar>
      </View>
    </KeyboardAvoidingView>
  );
}
