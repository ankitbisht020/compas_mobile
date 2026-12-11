import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 4000;

/**
 * Where the Compass API lives. Set EXPO_PUBLIC_API_URL for staging/production builds.
 * In development it defaults to the computer running `npx expo start`, so a phone on the
 * same Wi-Fi (Expo Go) reaches the API without any setup.
 */
function resolveApiUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  if (Platform.OS === 'web') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    return `http://${host}:${API_PORT}`;
  }
  // "192.168.1.5:8081": the dev server's address as the phone sees it.
  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  const host = devHost ?? (Platform.OS === 'android' ? '10.0.2.2' : 'localhost');
  return `http://${host}:${API_PORT}`;
}

export const API_URL = resolveApiUrl();
