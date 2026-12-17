/**
 * Native bundle id / app id. Single source of truth for the mobile app identity.
 *
 * This value must stay in sync in three places; keep it here and import it:
 * - capacitor.config.ts (`appId`)
 * - android applicationId (android/app/build.gradle) — the manifest OAuth
 *   intent-filter reuses it via the `${applicationId}` Gradle placeholder.
 * - the OAuth deep-link callback URL (see auth-redirect.util.ts).
 */
export const NATIVE_APP_ID = 'com.petaxai.learning';
