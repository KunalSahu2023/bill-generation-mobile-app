export type Direction = 'receivable' | 'payable';
export type BillStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'received' | 'pending' | 'partial';

export interface Bill {
    id: string;
    billNo: string;
    direction: Direction;
    contactName: string;
    contactId?: string;
    items: BillItem[];
    taxPercent: number;
    discount: number;
    issueDate: string;      // 'YYYY-MM-DD'
    dueDate: string;        // 'YYYY-MM-DD'
    payments: Payment[];
    isDraft?: boolean;
    recurring?: 'monthly' | null;
    recurringSeriesId?: string;
    recurringBaseNo?: string;
    note?: string;
    createdAt?: string;
}

export interface BillItem { id: string; description: string; qty: number; rate: number }

export type PaymentMethod = 'Cash' | 'UPI' | 'Bank' | 'Card' | 'Cheque' | 'Advance adjusted';

export interface Payment {
    id: string;
    amount: number;
    method: string;
    paidOn: string;
    reference?: string;
}

/** Money received before a bill exists. `amount` is what is still unused. */
export interface Advance {
    id: string;
    contactName: string;
    contactId?: string;
    amount: number;
    receivedOn: string;
    method?: string;
    note?: string;
}

export type ContactType = 'customer' | 'vendor' | 'both';

export interface Contact {
    id: string;
    name: string;
    type: ContactType;
    phone?: string;
    email?: string;
    address?: string;
    gstin?: string;
}

export interface Note {
    id: string;
    title: string;
    body: string;
    tags: string[];
    pinned: boolean;
    billId?: string;
    updatedAt: string;
    checklist?: { text: string, done: boolean }[];
}

/** 3 = 3 days before, 1 = 1 day before, 0 = on the due date */
export type ReminderOffset = 3 | 1 | 0;

export interface ReminderPrefs {
    offsets: ReminderOffset[];
    hour: number;                         // 0–23, local time
    disabledBillIds: string[];            // bills the user switched off
}

export interface Settings {
    businessName: string;
    ownerName: string;
    phone: string;
    email: string;
    address: string;
    gstin: string;
    upiId: string;
    defaultGst: number;
    invoicePrefix: string;
    nextInvoiceNo: number;
    /** Lock the app after it has been in the background this many seconds (0 = immediately). */
    autoLockSeconds: number;
    /** Unlock with fingerprint / Face ID (password still works). */
    biometricEnabled: boolean;
    /** App colours: follow the phone (default), or always light / dark. */
    themeMode: ThemeMode;
}

export type ThemeMode = 'system' | 'light' | 'dark';
