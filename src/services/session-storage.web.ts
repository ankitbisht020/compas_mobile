/** Web: SecureStore isn't available, so the browser's localStorage is used. */
const storage = () => (typeof window === 'undefined' ? null : window.localStorage);

export async function readItem(key: string) {
  return storage()?.getItem(key) ?? null;
}

export async function writeItem(key: string, value: string) {
  storage()?.setItem(key, value);
}

export async function removeItem(key: string) {
  storage()?.removeItem(key);
}
