import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import { secureDelete, secureGet, secureSet } from './secureStorage';

/**
 * Offline login for this phone.
 * - The password is NEVER stored. We store a salted, many-times-repeated SHA-256 hash
 *   in the iOS Keychain / Android Keystore (expo-secure-store).
 * - Wrong attempts are counted; after 5 the app is locked for a while (survives restarts).
 */

const ACCOUNT_KEY = 'gc.auth.account';
const LOCKOUT_KEY = 'gc.auth.lockout';
const ITERATIONS = 1000;
const MAX_ATTEMPTS = 5;

interface StoredAccount {
  username: string;
  salt: string;
  hash: string;
  iterations: number;
  createdAt: string;
}
interface Lockout { failed: number; lockedUntil: number }

const toHex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
const normalizeUser = (u: string) => u.trim().toLowerCase();

/** Salted SHA-256, repeated so guessing passwords is slow. */
async function hashPassword(password: string, salt: string, iterations: number) {
  let h = `${salt}:${password}`;
  for (let i = 0; i < iterations; i++) {
    h = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}${h}`);
  }
  return h;
}

async function readAccount(): Promise<StoredAccount | null> {
  const raw = await secureGet(ACCOUNT_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw) as StoredAccount; } catch { return null; }
}

export async function getAccount(): Promise<{ username: string } | null> {
  const a = await readAccount();
  return a ? { username: a.username } : null;
}

export async function createAccount(username: string, password: string) {
  const salt = toHex(await Crypto.getRandomBytesAsync(16));
  const account: StoredAccount = {
    username: username.trim(),
    salt,
    hash: await hashPassword(password, salt, ITERATIONS),
    iterations: ITERATIONS,
    createdAt: new Date().toISOString(),
  };
  await secureSet(ACCOUNT_KEY, JSON.stringify(account));
  await secureDelete(LOCKOUT_KEY);
}

export async function deleteAccount() {
  await secureDelete(ACCOUNT_KEY);
  await secureDelete(LOCKOUT_KEY);
}

// ---------- lockout after too many wrong passwords ----------
async function readLockout(): Promise<Lockout> {
  const raw = await secureGet(LOCKOUT_KEY);
  try { return raw ? (JSON.parse(raw) as Lockout) : { failed: 0, lockedUntil: 0 }; } catch { return { failed: 0, lockedUntil: 0 }; }
}

/** Seconds left before another attempt is allowed (0 = can try now). */
export async function lockoutSecondsLeft() {
  const l = await readLockout();
  return Math.max(0, Math.ceil((l.lockedUntil - Date.now()) / 1000));
}

export type LoginResult =
  | { ok: true }
  | { ok: false; reason: 'wrong'; attemptsLeft: number }
  | { ok: false; reason: 'locked'; seconds: number }
  | { ok: false; reason: 'no-account' };

export async function login(username: string, password: string): Promise<LoginResult> {
  const account = await readAccount();
  if (!account) return { ok: false, reason: 'no-account' };

  const wait = await lockoutSecondsLeft();
  if (wait > 0) return { ok: false, reason: 'locked', seconds: wait };

  const sameUser = normalizeUser(username) === normalizeUser(account.username);
  const hash = await hashPassword(password, account.salt, account.iterations);
  if (sameUser && hash === account.hash) {
    await secureDelete(LOCKOUT_KEY);
    return { ok: true };
  }

  const l = await readLockout();
  const failed = l.failed + 1;
  if (failed >= MAX_ATTEMPTS) {
    // 30 s, then 60 s, 120 s … for every further block of wrong attempts (max 15 min)
    const blocks = Math.floor(failed / MAX_ATTEMPTS);
    const seconds = Math.min(900, 30 * 2 ** (blocks - 1));
    await secureSet(LOCKOUT_KEY, JSON.stringify({ failed, lockedUntil: Date.now() + seconds * 1000 }));
    return { ok: false, reason: 'locked', seconds };
  }
  await secureSet(LOCKOUT_KEY, JSON.stringify({ failed, lockedUntil: 0 }));
  return { ok: false, reason: 'wrong', attemptsLeft: MAX_ATTEMPTS - (failed % MAX_ATTEMPTS) };
}

export async function changePassword(current: string, next: string): Promise<boolean> {
  const account = await readAccount();
  if (!account) return false;
  const ok = (await hashPassword(current, account.salt, account.iterations)) === account.hash;
  if (!ok) return false;
  await createAccount(account.username, next);
  return true;
}

/** Rules shown in onboarding and "Change password". Returns an error message or null. */
export function passwordProblem(p: string): string | null {
  if (p.length < 6) return 'Use at least 6 characters';
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Use both letters and numbers';
  return null;
}

// ---------- fingerprint / Face ID ----------
export async function biometricInfo(): Promise<{ available: boolean; label: string }> {
  if (Platform.OS === 'web') return { available: false, label: 'Biometrics' };
  try {
    const [hw, enrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    const face = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
    const label = Platform.OS === 'ios' ? (face ? 'Face ID' : 'Touch ID') : (face ? 'Face unlock' : 'Fingerprint');
    return { available: hw && enrolled, label };
  } catch {
    return { available: false, label: 'Biometrics' };
  }
}

export async function biometricUnlock(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const r = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock GramConnect Bills',
      cancelLabel: 'Use password',
      disableDeviceFallback: true,
    });
    return r.success;
  } catch {
    return false;
  }
}
