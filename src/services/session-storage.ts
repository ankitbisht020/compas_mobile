/** Native: tokens live in the iOS Keychain / Android Keystore via SecureStore. */
import * as SecureStore from 'expo-secure-store';

export async function readItem(key: string) {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    // Keystore can fail after a device restore; treat as signed out.
    return null;
  }
}

export async function writeItem(key: string, value: string) {
  await SecureStore.setItemAsync(key, value);
}

export async function removeItem(key: string) {
  await SecureStore.deleteItemAsync(key);
}
