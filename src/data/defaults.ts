import { ReminderPrefs, Settings } from '../types';

/** A brand-new install starts with these — no sample bills, contacts or notes. */
export const defaultSettings: Settings = {
  businessName: '',
  ownerName: '',
  phone: '',
  email: '',
  address: '',
  gstin: '',
  upiId: '',
  defaultGst: 18,
  invoicePrefix: 'INV',
  nextInvoiceNo: 1,
  autoLockSeconds: 60,
  biometricEnabled: false,
  themeMode: 'system',
};

export const defaultReminderPrefs: ReminderPrefs = {
  offsets: [3, 1],
  hour: 9,
  disabledBillIds: [],
};
