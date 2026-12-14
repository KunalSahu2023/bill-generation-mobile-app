import { Bill, ReminderPrefs } from '@/types';

/** Web build: browsers can't schedule local notifications, so these do nothing. */
export const notificationsSupported = false;

export async function configureNotifications() {}
export async function ensurePermission(): Promise<boolean> { return false; }
export async function syncReminders(_bills: Bill[], _prefs: ReminderPrefs): Promise<number> { return 0; }
export async function sendTestReminder(_b: Bill): Promise<boolean> { return false; }
export function onReminderTap(_open: (billId: string) => void) { return () => {}; }
export async function isPermissionGranted(): Promise<boolean> { return false; }
export async function scheduledCount(): Promise<number> { return 0; }
