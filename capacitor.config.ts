import type { CapacitorConfig } from '@capacitor/cli';
import { NATIVE_APP_ID } from './apps/web/src/app/core/auth/app-identity';

/**
 * Capacitor wraps the existing Angular build (dist/majestic-warhorse) as a
 * native iOS/Android app. Build first (`npm run build`), then `npx cap sync`.
 *
 * `appId` is the native bundle/application id, sourced from NATIVE_APP_ID so it
 * stays in sync with the OAuth deep-link scheme. Change it there before shipping
 * to the stores if `com.petaxai.learning` is not the final identifier.
 */
const config: CapacitorConfig = {
  appId: NATIVE_APP_ID,
  appName: 'PetaxAI Learning',
  webDir: 'dist/majestic-warhorse',
  // Keep the webview on a fixed background during boot so the splash→app
  // transition doesn't flash white on the dark default theme.
  backgroundColor: '#0a0a0b',
};

export default config;
