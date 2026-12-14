import * as SecureStore from 'expo-secure-store';

/**
 * Small key/value store backed by the iOS Keychain / Android Keystore.
 * Used only for login data (never for bills). Keys may contain letters, digits, ".", "-" and "_".
 */
export const secureGet = (key: string) => SecureStore.getItemAsync(key);
export const secureSet = (key: string, value: string) => SecureStore.setItemAsync(key, value);
export const secureDelete = (key: string) => SecureStore.deleteItemAsync(key);
