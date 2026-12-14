import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';
import { defaultReminderPrefs, defaultSettings } from '@/data/defaults';
import * as demo from '@/data/demoData';
import { logger } from '@/services/logger';
import { IS_DEMO } from '@/config/variant';
import { balance } from '@/domain/bill';
import {
  Advance, Bill, Contact, ContactType, Note, Payment, ReminderOffset, ReminderPrefs, Settings,
} from '@/types';
import { daysFromNow } from '@/utils/format';

/**
 * One store for the whole app, saved on the device with AsyncStorage
 * (localStorage on web). No server — everything stays on the phone.
 */

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export interface AppData {
  bills: Bill[];
  advances: Advance[];
  contacts: Contact[];
  notes: Note[];
  reminderPrefs: ReminderPrefs;
  settings: Settings;
  /** false until the first-launch onboarding is finished */
  onboarded: boolean;
}

export interface BackupFile extends Omit<AppData, 'onboarded'> {
  app: 'gramconnect-bills';
  version: number;
  exportedAt: string;
}

interface Actions {
  // Bills
  addBill: (bill: Omit<Bill, 'id' | 'createdAt'>) => string;
  updateBill: (id: string, patch: Partial<Bill>) => void;
  deleteBill: (id: string) => void;
  markSent: (id: string) => void;
  takeInvoiceNo: () => string;
  peekInvoiceNo: () => string;
  // Payments & advances
  addPayment: (billId: string, payment: Omit<Payment, 'id'>) => void;
  deletePayment: (billId: string, paymentId: string) => void;
  addAdvance: (advance: Omit<Advance, 'id'>) => void;
  deleteAdvance: (id: string) => void;
  applyAdvance: (billId: string, advanceId: string) => number;
  // Contacts
  addContact: (contact: Omit<Contact, 'id'>) => string;
  updateContact: (id: string, patch: Partial<Contact>) => void;
  deleteContact: (id: string) => void;
  ensureContact: (name: string, type: ContactType) => string;
  // Notes
  addNote: () => string;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  toggleChecklistItem: (noteId: string, index: number) => void;
  addChecklistItem: (noteId: string, text: string) => void;
  removeChecklistItem: (noteId: string, index: number) => void;
  // Reminders & settings
  toggleOffset: (offset: ReminderOffset) => void;
  setBillReminder: (billId: string, enabled: boolean) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  // Backup
  exportData: () => BackupFile;
  importData: (data: unknown) => void;
  completeOnboarding: (settings: Partial<Settings>) => void;
  /** Demo build only: fill the app with sample bills, contacts, advances and notes. */
  loadSampleData: () => void;
  clearAllData: () => void;
  eraseEverything: () => void;
}

export type AppState = AppData & Actions;

/** Empty state for a new install (or after "Erase app"). */
const freshData = (): AppData => (IS_DEMO ? demoData() : {
  bills: [],
  advances: [],
  contacts: [],
  notes: [],
  reminderPrefs: defaultReminderPrefs,
  settings: defaultSettings,
  onboarded: false,
});

/** Demo build: always starts from the sample business (nothing is saved between launches). */
const demoData = (): AppData => ({
  bills: demo.bills,
  advances: demo.advances,
  contacts: demo.contacts,
  notes: demo.notes,
  reminderPrefs: defaultReminderPrefs,
  settings: { ...defaultSettings, businessName: 'Demo Traders', ownerName: 'Demo User', nextInvoiceNo: 46 },
  onboarded: true,
});

const formatInvoiceNo = (s: Settings) =>
  `${s.invoicePrefix}-${new Date().getFullYear()}-${String(s.nextInvoiceNo).padStart(4, '0')}`;

const touch = (n: Note): Note => ({ ...n, updatedAt: daysFromNow(0) });

/** 'YYYY-MM-DD' + n months (31 Jan + 1 month → 28/29 Feb, not 3 Mar) */
const addMonths = (iso: string, n: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  const last = new Date(y, m - 1 + n + 1, 0).getDate();
  const dt = new Date(y, m - 1 + n, Math.min(d, last));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

/** During web server rendering there is no `window`, so give persist a do-nothing storage. */
const noopStorage: StateStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
// demo build: keep everything in memory only, so the preview never saves data
const storage = () => (IS_DEMO || typeof window === 'undefined' ? noopStorage : AsyncStorage);

export const BACKUP_VERSION = 1;

function isBackup(data: unknown): data is BackupFile {
  const d = data as Partial<BackupFile> | null;
  return !!d && d.app === 'gramconnect-bills'
    && Array.isArray(d.bills) && Array.isArray(d.advances) && Array.isArray(d.contacts)
    && Array.isArray(d.notes) && !!d.settings && !!d.reminderPrefs;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...freshData(),

      // ---------- Bills ----------
      peekInvoiceNo: () => formatInvoiceNo(get().settings),
      takeInvoiceNo: () => {
        const no = formatInvoiceNo(get().settings);
        set(s => ({ settings: { ...s.settings, nextInvoiceNo: s.settings.nextInvoiceNo + 1 } }));
        return no;
      },
      addBill: bill => {
        const id = newId();
        const contactId = bill.contactId
          ?? get().ensureContact(bill.contactName, bill.direction === 'receivable' ? 'customer' : 'vendor');
        set(s => ({ bills: [{ ...bill, id, contactId, createdAt: daysFromNow(0) }, ...s.bills] }));
        logger.info('bill_created', `${id} ${bill.direction}${bill.isDraft ? ' draft' : ''}`);
        return id;
      },
      updateBill: (id, patch) => {
        set(s => ({ bills: s.bills.map(b => (b.id === id ? { ...b, ...patch } : b)) }));
        logger.info('bill_updated', `${id} fields=${Object.keys(patch).join(',')}`);
      },
      deleteBill: id => {
        logger.info('bill_deleted', id);
        set(s => ({
          bills: s.bills.filter(b => b.id !== id),
          notes: s.notes.map(n => (n.billId === id ? { ...n, billId: undefined } : n)),
          reminderPrefs: { ...s.reminderPrefs, disabledBillIds: s.reminderPrefs.disabledBillIds.filter(x => x !== id) },
        }));
      },
      markSent: id => get().updateBill(id, { isDraft: false }),

      // ---------- Payments & advances ----------
      addPayment: (billId, payment) => {
        set(s => ({
          bills: s.bills.map(b => (b.id === billId ? { ...b, payments: [...b.payments, { ...payment, id: newId() }] } : b)),
        }));
        logger.info('payment_added', `${billId} method=${payment.method}`);
        // Monthly bill fully paid → create next month's copy (once)
        const bill = get().bills.find(b => b.id === billId);
        if (bill?.recurring === 'monthly' && balance(bill) <= 0) {
          const nextDue = addMonths(bill.dueDate, 1);
          const already = get().bills.some(b => b.recurring === 'monthly' && b.contactName === bill.contactName && b.dueDate === nextDue);
          if (!already) {
            const { id: _id, createdAt: _c, payments: _p, ...rest } = bill;
            get().addBill({ ...rest, issueDate: addMonths(bill.issueDate, 1), dueDate: nextDue, payments: [], isDraft: false });
          }
        }
      },
      deletePayment: (billId, paymentId) =>
        set(s => ({
          bills: s.bills.map(b => (b.id === billId ? { ...b, payments: b.payments.filter(p => p.id !== paymentId) } : b)),
        })),
      addAdvance: advance => {
        const contactId = advance.contactId ?? get().ensureContact(advance.contactName, 'customer');
        set(s => ({ advances: [{ ...advance, contactId, id: newId() }, ...s.advances] }));
        logger.info('advance_added');
      },
      deleteAdvance: id => set(s => ({ advances: s.advances.filter(a => a.id !== id) })),
      applyAdvance: (billId, advanceId) => {
        const bill = get().bills.find(b => b.id === billId);
        const adv = get().advances.find(a => a.id === advanceId);
        if (!bill || !adv) return 0;
        const amount = Math.min(adv.amount, balance(bill));
        if (amount <= 0) return 0;
        get().addPayment(billId, { amount, method: 'Advance adjusted', paidOn: daysFromNow(0), reference: adv.receivedOn });
        set(s => ({
          advances: s.advances
            .map(a => (a.id === advanceId ? { ...a, amount: a.amount - amount } : a))
            .filter(a => a.amount > 0),
        }));
        return amount;
      },

      // ---------- Contacts ----------
      addContact: contact => {
        const id = newId();
        set(s => ({ contacts: [...s.contacts, { ...contact, id }].sort((a, b) => a.name.localeCompare(b.name)) }));
        return id;
      },
      updateContact: (id, patch) => {
        const old = get().contacts.find(c => c.id === id);
        set(s => ({
          contacts: s.contacts.map(c => (c.id === id ? { ...c, ...patch } : c)),
          // keep the name shown on bills/advances in sync when a contact is renamed
          bills: patch.name && old ? s.bills.map(b => (b.contactId === id || b.contactName === old.name
            ? { ...b, contactId: id, contactName: patch.name! } : b)) : s.bills,
          advances: patch.name && old ? s.advances.map(a => (a.contactId === id || a.contactName === old.name
            ? { ...a, contactId: id, contactName: patch.name! } : a)) : s.advances,
        }));
      },
      deleteContact: id => set(s => ({ contacts: s.contacts.filter(c => c.id !== id) })),
      ensureContact: (name, type) => {
        const existing = get().contacts.find(c => c.name.trim().toLowerCase() === name.trim().toLowerCase());
        if (existing) return existing.id;
        return get().addContact({ name: name.trim(), type });
      },

      // ---------- Notes ----------
      addNote: () => {
        const id = newId();
        set(s => ({
          notes: [{ id, title: 'Untitled note', body: '', tags: [], pinned: false, updatedAt: daysFromNow(0), checklist: [] }, ...s.notes],
        }));
        return id;
      },
      updateNote: (id, patch) =>
        set(s => ({ notes: s.notes.map(n => (n.id === id ? touch({ ...n, ...patch }) : n)) })),
      deleteNote: id => set(s => ({ notes: s.notes.filter(n => n.id !== id) })),
      toggleChecklistItem: (noteId, index) =>
        set(s => ({
          notes: s.notes.map(n => (n.id === noteId
            ? touch({ ...n, checklist: (n.checklist ?? []).map((c, i) => (i === index ? { ...c, done: !c.done } : c)) })
            : n)),
        })),
      addChecklistItem: (noteId, text) =>
        set(s => ({
          notes: s.notes.map(n => (n.id === noteId
            ? touch({ ...n, checklist: [...(n.checklist ?? []), { text, done: false }] }) : n)),
        })),
      removeChecklistItem: (noteId, index) =>
        set(s => ({
          notes: s.notes.map(n => (n.id === noteId
            ? touch({ ...n, checklist: (n.checklist ?? []).filter((_, i) => i !== index) }) : n)),
        })),

      // ---------- Reminders & settings ----------
      toggleOffset: offset =>
        set(s => {
          const has = s.reminderPrefs.offsets.includes(offset);
          const offsets = has ? s.reminderPrefs.offsets.filter(o => o !== offset) : [...s.reminderPrefs.offsets, offset];
          return { reminderPrefs: { ...s.reminderPrefs, offsets: offsets.sort((a, b) => b - a) } };
        }),
      setBillReminder: (billId, enabled) =>
        set(s => {
          const rest = s.reminderPrefs.disabledBillIds.filter(x => x !== billId);
          return { reminderPrefs: { ...s.reminderPrefs, disabledBillIds: enabled ? rest : [...rest, billId] } };
        }),
      updateSettings: patch => {
        logger.info('settings_changed', Object.keys(patch).join(','));
        set(s => ({ settings: { ...s.settings, ...patch } }));
      },

      // ---------- Backup ----------
      exportData: () => {
        const { bills, advances, contacts, notes, reminderPrefs, settings } = get();
        return {
          app: 'gramconnect-bills', version: BACKUP_VERSION, exportedAt: new Date().toISOString(),
          bills, advances, contacts, notes, reminderPrefs, settings,
        };
      },
      importData: data => {
        if (!isBackup(data)) { logger.warn('backup_import_rejected', 'not a backup file'); throw new Error('This is not a GramConnect Bills backup file.'); }
        logger.info('backup_imported', `bills=${data.bills.length} contacts=${data.contacts.length}`);
        const { bills, advances, contacts, notes, reminderPrefs, settings } = data;
        set({ bills, advances, contacts, notes, reminderPrefs, settings: { ...defaultSettings, ...settings }, onboarded: true });
      },
      loadSampleData: () => { logger.info('demo_sample_data_loaded'); set(demoData()); },
      completeOnboarding: settings => {
        logger.info('onboarding_complete');
        set(s => ({ settings: { ...s.settings, ...settings }, onboarded: true }));
      },
      /** Delete business data but keep the profile, login and settings. */
      clearAllData: () =>
        set(s => ({
          bills: [], advances: [], contacts: [], notes: [],
          reminderPrefs: defaultReminderPrefs,
          settings: { ...s.settings, nextInvoiceNo: 1 },
        })),
      /** Back to a brand-new install (used by "Erase app" and "Forgot password"). */
      eraseEverything: () => { logger.warn('app_erased'); set(freshData()); },
    }),
    {
      name: 'gramconnect-bills',
      // v2 = first client release: anything saved by older test builds (sample data) is wiped once
      version: 2,
      migrate: () => freshData(),
      storage: createJSONStorage(storage),
      // save only data, never functions
      partialize: ({ bills, advances, contacts, notes, reminderPrefs, settings, onboarded }): AppData =>
        ({ bills, advances, contacts, notes, reminderPrefs, settings, onboarded }),
      // settings saved by an older version may miss newer fields (e.g. themeMode) — fill them from defaults
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppData>;
        return {
          ...current, ...p,
          // build on the current state (already complete), so missing saved fields keep their defaults
          // and an empty save (new install / demo) never wipes the starting settings
          settings: { ...current.settings, ...p.settings },
          reminderPrefs: { ...current.reminderPrefs, ...p.reminderPrefs },
        };
      },
    },
  ),
);
