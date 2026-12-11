import { router, type Href } from 'expo-router';

/**
 * Params threaded through login → otp → details.
 * - origin "welcome": the flow started on the welcome screen, so finishing resets to Explore.
 * - returnTo: where to continue after signing in (e.g. checkout for a guest who tapped "Book now").
 */
export type AuthParams = { origin?: string; returnTo?: string };

/** Leave the auth screens. `depth` is how many auth screens are on the stack (login + otp [+ details]). */
export function finishAuth({ origin, returnTo }: AuthParams, depth: number) {
  if (origin === 'welcome') {
    router.dismissAll();
    router.replace('/explore');
    return;
  }
  router.dismiss(depth);
  if (returnTo) router.push(returnTo as Href);
}

export function startAuth(params: AuthParams = {}) {
  router.push({ pathname: '/login', params });
}
