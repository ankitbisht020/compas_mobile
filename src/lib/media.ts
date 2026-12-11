import { API_URL } from '@/services/config';

/** Turns an image link from the API into one the app can load: relative links live on the API server. */
export function mediaUrl(url: string | undefined) {
  if (!url) return undefined;
  return url.startsWith('/') ? `${API_URL}${url}` : url;
}
