/**
 * Small fetch wrapper for the Compass API: JSON in and out (or a FormData upload), the signed-in user's access
 * token on every request, and one silent token refresh when the access token has expired.
 */
import { API_URL } from '@/services/config';
import { readItem, removeItem, writeItem } from '@/services/session-storage';

const ACCESS_KEY = 'compass.accessToken';
const REFRESH_KEY = 'compass.refreshToken';

/** An error whose `message` can be shown to the traveller as-is. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export type Tokens = { accessToken: string; refreshToken: string };

let tokens: Tokens | null = null;
let onSessionExpired: (() => void) | null = null;

/** Loads saved tokens at app start. Returns true if the device has a session. */
export async function restoreTokens() {
  const [accessToken, refreshToken] = await Promise.all([readItem(ACCESS_KEY), readItem(REFRESH_KEY)]);
  tokens = accessToken && refreshToken ? { accessToken, refreshToken } : null;
  return tokens !== null;
}

export async function saveTokens(next: Tokens) {
  tokens = next;
  await Promise.all([writeItem(ACCESS_KEY, next.accessToken), writeItem(REFRESH_KEY, next.refreshToken)]);
}

export async function clearTokens() {
  tokens = null;
  await Promise.all([removeItem(ACCESS_KEY), removeItem(REFRESH_KEY)]);
}

export const currentRefreshToken = () => tokens?.refreshToken ?? null;

/** Called when the session can't be renewed (signed out elsewhere, or 30 days passed). */
export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

// Several requests can hit an expired token at once; they share one refresh.
let refreshing: Promise<boolean> | null = null;

function refreshTokens() {
  refreshing ??= (async () => {
    const refreshToken = tokens?.refreshToken;
    if (!refreshToken) return false;
    try {
      const res = await fetch(`${API_URL}/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        await clearTokens();
        onSessionExpired?.();
        return false;
      }
      await saveTokens((await res.json()) as Tokens);
      return true;
    } catch {
      return false; // Offline: keep the tokens and let the request fail normally.
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
};

export async function request<T>(path: string, options: RequestOptions = {}, retried = false): Promise<T> {
  // Built by hand: React Native's URLSearchParams is incomplete on some engines.
  const query = Object.entries(options.query ?? {})
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
  const url = `${API_URL}${path}${query ? `?${query}` : ''}`;

  // FormData goes as-is so fetch sets the multipart boundary itself.
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const hasJson = options.body !== undefined && !isForm;

  let res: Response;
  try {
    res = await fetch(url, {
      method: options.method ?? 'GET',
      signal: options.signal,
      headers: {
        Accept: 'application/json',
        ...(hasJson ? { 'Content-Type': 'application/json' } : {}),
        ...(tokens ? { Authorization: `Bearer ${tokens.accessToken}` } : {}),
      },
      body: isForm ? (options.body as FormData) : hasJson ? JSON.stringify(options.body) : undefined,
    });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') throw e;
    // Not always the network: fetch also throws for a body it can't send. Show the real cause in Metro.
    if (__DEV__) console.warn(`[api] ${options.method ?? 'GET'} ${path} failed:`, e);
    throw new ApiError(0, 'offline', "Can't reach Compass. Check your internet connection and try again.");
  }

  if (res.status === 401 && tokens && !retried && (await refreshTokens())) {
    return request<T>(path, options, true);
  }
  if (res.status === 204) return undefined as T;

  const data = (await res.json().catch(() => null)) as { error?: { code: string; message: string } } | null;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error?.code ?? 'unknown',
      data?.error?.message ?? 'Something went wrong. Please try again.',
    );
  }
  return data as T;
}

/** The message to show for any thrown error. */
export function errorMessage(e: unknown, fallback = 'Something went wrong. Please try again.') {
  return e instanceof ApiError ? e.message : fallback;
}
