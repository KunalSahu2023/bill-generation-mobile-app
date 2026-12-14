/**
 * Browser preview only: expo-secure-store has no web version, so use localStorage.
 * (The phone apps use the Keychain / Keystore — see secureStorage.ts.)
 */
const ls = () => (typeof window === 'undefined' ? null : window.localStorage);

export const secureGet = async (key: string) => ls()?.getItem(key) ?? null;
export const secureSet = async (key: string, value: string) => { ls()?.setItem(key, value); };
export const secureDelete = async (key: string) => { ls()?.removeItem(key); };
