import { Capacitor } from '@capacitor/core';
import type { AppEnvironment } from '@shared-services';
import { NATIVE_APP_ID } from './app-identity';

/**
 * Custom URL scheme the native app registers (see android AndroidManifest.xml
 * intent-filter and capacitor.config appId). Supabase must list this exact
 * value under Authentication → URL Configuration → Redirect URLs.
 */
export const NATIVE_OAUTH_CALLBACK_URL = `${NATIVE_APP_ID}://auth/callback`;

/**
 * OAuth callback URL.
 * - Native (Capacitor): a custom-scheme deep link that reopens the app.
 * - Web production: the configured appUrl.
 * - Web dev: the current origin.
 */
export function getOAuthCallbackUrl(environment: Pick<AppEnvironment, 'production' | 'appUrl'>): string {
  if (Capacitor.isNativePlatform()) {
    return NATIVE_OAUTH_CALLBACK_URL;
  }

  const origin = environment.production
    ? environment.appUrl
    : typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : environment.appUrl;
  return `${origin.replace(/\/$/, '')}/auth/callback`;
}
