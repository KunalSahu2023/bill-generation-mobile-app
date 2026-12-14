import Constants from 'expo-constants';
import { notify } from '@/utils/notify';

/**
 * 'demo' builds come from APP_VARIANT=demo (see app.config.ts). Everything else is production.
 *
 * DEMO = a preview product to show clients:
 *  - opens straight into sample data (no setup, no login)
 *  - NOTHING is saved — every launch starts from fresh sample data
 *  - browsing works; creating / changing data, backup and security are locked
 */
export const APP_VARIANT: 'demo' | 'production' =
  Constants.expoConfig?.extra?.variant === 'demo' ? 'demo' : 'production';
export const IS_DEMO = APP_VARIANT === 'demo';

/**
 * Guard for features that are locked in the demo.
 * Usage: `if (demoLocked('Creating bills')) return;`
 * Returns false (and does nothing) in the production app.
 */
export function demoLocked(feature = 'This feature'): boolean {
  if (!IS_DEMO) return false;
  notify('🔒 Available in the full version',
    `${feature} is locked in this demo. The demo is a preview only — changes are not saved.\n\nContact us to get the full app.`);
  return true;
}
