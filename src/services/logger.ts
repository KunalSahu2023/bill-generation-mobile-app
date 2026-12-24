import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { Platform, Share } from 'react-native';
import { APP_VARIANT } from '@/config/variant';

/**
 * On-device diagnostic log (no server, works offline).
 * - Keeps the last MAX entries in AsyncStorage, so they survive a crash/restart.
 * - Records app events + every JS error (global handler, unhandled promise rejections, screen crashes).
 * - The client sends it to you from Settings → Help & support → "Share diagnostic logs".
 * PRIVACY: never log passwords, amounts, names or note text — only events, ids and error messages.
 */

export type LogLevel = 'info' | 'warn' | 'error';
export interface LogEntry { t: string; level: LogLevel; event: string; detail?: string }

const KEY = 'gc.diagnostics.v1';
const MAX = 300;

let buffer: LogEntry[] = [];
let loaded = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

const storageAvailable = () => Platform.OS !== 'web' || typeof window !== 'undefined';

async function load() {
  if (loaded || !storageAvailable()) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const saved: LogEntry[] = raw ? JSON.parse(raw) : [];
    buffer = [...saved, ...buffer].slice(-MAX); // keep anything logged before loading finished
  } catch {
    // corrupted log — start fresh
  }
}

function persist(now = false) {
  if (!storageAvailable()) return;
  if (saveTimer) clearTimeout(saveTimer);
  const write = () => { AsyncStorage.setItem(KEY, JSON.stringify(buffer)).catch(() => {}); };
  if (now) write(); else saveTimer = setTimeout(write, 1000);
}

/** Error/anything → short readable text (message + first lines of the stack). */
export function errorText(err: unknown): string {
  if (err instanceof Error) {
    const stack = (err.stack ?? '').split('\n').slice(0, 8).join('\n');
    return `${err.name}: ${err.message}${stack ? `\n${stack}` : ''}`;
  }
  try { return typeof err === 'string' ? err : JSON.stringify(err); } catch { return String(err); }
}

function add(level: LogLevel, event: string, detail?: string) {
  buffer.push({ t: new Date().toISOString(), level, event, detail: detail?.slice(0, 1500) });
  if (buffer.length > MAX) buffer = buffer.slice(-MAX);
  persist(level === 'error');
}

export const logger = {
  info: (event: string, detail?: string) => add('info', event, detail),
  warn: (event: string, detail?: string) => add('warn', event, detail),
  error: (event: string, err?: unknown) => add('error', event, err === undefined ? undefined : errorText(err)),
};

let installed = false;

/** Call once at app start. Catches crashes that would otherwise disappear. */
export function installErrorLogging() {
  if (installed) return;
  installed = true;
  load();

  // 1) uncaught JS errors (React Native)
  const EU = (globalThis as { ErrorUtils?: { getGlobalHandler: () => (e: unknown, fatal?: boolean) => void; setGlobalHandler: (h: (e: unknown, fatal?: boolean) => void) => void } }).ErrorUtils;
  if (EU?.getGlobalHandler) {
    const previous = EU.getGlobalHandler();
    EU.setGlobalHandler((error, isFatal) => {
      add('error', isFatal ? 'fatal_js_error' : 'js_error', errorText(error));
      persist(true);
      previous?.(error, isFatal);
    });
  }

  // 2) promises rejected with nobody catching them (Hermes engine)
  const hermes = (globalThis as { HermesInternal?: { enablePromiseRejectionTracker?: (o: object) => void } }).HermesInternal;
  hermes?.enablePromiseRejectionTracker?.({
    allRejections: true,
    onUnhandled: (_id: number, rejection: unknown) => add('error', 'unhandled_promise', errorText(rejection)),
    onHandled: () => {},
  });

  // 3) browser preview
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.addEventListener('error', e => add('error', 'window_error', e.message));
    window.addEventListener('unhandledrejection', e => add('error', 'unhandled_promise', errorText(e.reason)));
  }

  add('info', 'app_start', `${appVersionText()} · ${deviceText()}`);
}

export function appVersionText() {
  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '?';
  const build = Application.nativeBuildVersion ?? '?';
  return `v${version} (build ${build}) · ${APP_VARIANT}`;
}

/** Short version for the UI. Hides the build variant from production users (logs keep appVersionText). */
export function userVersionText() {
  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '?';
  return APP_VARIANT === 'production' ? version : `${version} · ${APP_VARIANT}`;
}

function deviceText() {
  const c = Platform.constants as Record<string, unknown>;
  if (Platform.OS === 'android') return `Android ${c.Release ?? Platform.Version} · ${c.Manufacturer ?? ''} ${c.Model ?? ''}`.trim();
  if (Platform.OS === 'ios') return `iOS ${c.osVersion ?? Platform.Version} · ${Constants.deviceName ?? 'iPhone'}`;
  return `web · ${typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 80) : ''}`;
}

export async function getLogs() {
  await load();
  return buffer;
}

export async function clearLogs() {
  buffer = [];
  persist(true);
  add('info', 'logs_cleared');
}

/** Full report: app + device header, error summary, then every entry (oldest first). */
export async function diagnosticsText() {
  const entries = await getLogs();
  const errors = entries.filter(e => e.level === 'error').length;
  const lines = [
    `${Constants.expoConfig?.name ?? 'App'} — diagnostic log`,
    `App: ${appVersionText()}`,
    `Device: ${deviceText()}`,
    `Created: ${new Date().toISOString()}`,
    `Entries: ${entries.length} (errors: ${errors})`,
    '----------------------------------------',
    ...entries.map(e => `${e.t} [${e.level.toUpperCase()}] ${e.event}${e.detail ? `\n    ${e.detail.replace(/\n/g, '\n    ')}` : ''}`),
  ];
  return lines.join('\n');
}

/** Phone: share sheet (WhatsApp / email to the developer). Web: download a .txt file. */
export async function shareLogs() {
  const text = await diagnosticsText();
  const name = `gramconnect-bills-log-${new Date().toISOString().slice(0, 10)}.txt`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
    return;
  }
  await Share.share({ title: name, message: text });
}
