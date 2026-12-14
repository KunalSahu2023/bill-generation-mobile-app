import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { balance } from '@/domain/bill';
import { Bill, ReminderPrefs } from '@/types';
import { money } from '@/utils/format';

/**
 * Local (on-device) bill reminders. No server needed; works offline.
 * Web has its own no-op version in notifications.web.ts.
 */

const CHANNEL_ID = 'bill-reminders';
export const notificationsSupported = true;

let configured = false;

/** Call once at app start: how to show notifications while the app is open + Android channel. */
export async function configureNotifications() {
  if (configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    // Android 13+ only shows the permission prompt after a channel exists
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Bill reminders',
      // eslint-disable-next-line import/namespace -- exported via `export *`, which the lint rule can't follow
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }
}

export async function ensurePermission(): Promise<boolean> {
  await configureNotifications();
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/** 'YYYY-MM-DD' minus `daysBefore`, at `hour`:00 local time */
function reminderDate(dueDate: string, daysBefore: number, hour: number) {
  const [y, m, d] = dueDate.split('-').map(Number);
  return new Date(y, m - 1, d - daysBefore, hour, 0, 0);
}

function whenText(daysBefore: number) {
  if (daysBefore === 0) return 'due today';
  if (daysBefore === 1) return 'due tomorrow';
  return `due in ${daysBefore} days`;
}

/**
 * Cancel everything and schedule fresh reminders from the current data.
 * Simple and safe: run it whenever bills or reminder settings change.
 * Returns how many reminders were scheduled.
 */
export async function syncReminders(bills: Bill[], prefs: ReminderPrefs): Promise<number> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return 0;
  await configureNotifications();
  await Notifications.cancelAllScheduledNotificationsAsync();

  const now = Date.now() + 60_000;
  let count = 0;
  for (const b of bills) {
    if (b.isDraft || balance(b) <= 0 || prefs.disabledBillIds.includes(b.id)) continue;
    for (const offset of prefs.offsets) {
      const date = reminderDate(b.dueDate, offset, prefs.hour);
      if (date.getTime() <= now) continue;
      const receivable = b.direction === 'receivable';
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `${b.billNo} ${whenText(offset)}`,
          body: receivable
            ? `${b.contactName} owes you ${money(balance(b))}`
            : `Pay ${money(balance(b))} to ${b.contactName}`,
          data: { billId: b.id },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL_ID },
      });
      count++;
    }
  }
  return count;
}

/** Fires a test reminder for this bill in 5 seconds. */
export async function sendTestReminder(b: Bill): Promise<boolean> {
  if (!(await ensurePermission())) return false;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${b.billNo} reminder`,
      body: `${b.contactName} · ${money(balance(b))} · due ${b.dueDate}`,
      data: { billId: b.id },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + 5000), channelId: CHANNEL_ID },
  });
  return true;
}

/** Tap on a reminder → open that bill. Returns an unsubscribe function. */
export function onReminderTap(open: (billId: string) => void) {
  const sub = Notifications.addNotificationResponseReceivedListener(res => {
    const billId = res.notification.request.content.data?.billId;
    if (typeof billId === 'string') open(billId);
  });
  return () => sub.remove();
}

export async function isPermissionGranted(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

export async function scheduledCount(): Promise<number> {
  return (await Notifications.getAllScheduledNotificationsAsync()).length;
}
