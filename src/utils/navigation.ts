import { router, type Href } from 'expo-router';

/**
 * Goes back when the navigator has history, otherwise replaces the current
 * route with a sensible parent. Screens can be opened directly (deep link,
 * browser refresh, or `router.replace`) where there is nothing to go back to,
 * and calling `router.back()` there raises an unhandled GO_BACK action.
 */
export function goBackOr(fallback: Href): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace(fallback);
}
