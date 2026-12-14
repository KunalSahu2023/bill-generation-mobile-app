import { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Two builds from one codebase:
 *   production (default)        → "GramConnect Bills",        com.gramconnect.bills
 *   APP_VARIANT=demo            → "GramConnect Bills (Demo)", com.gramconnect.bills.demo
 * The demo is a separate app (own ID, own data), so a client can test it without
 * touching the real app. Everything else comes from app.json.
 */
const IS_DEMO = process.env.APP_VARIANT === 'demo';
const EAS_PROJECT_ID = '62afbc2b-44e8-486d-b905-df23f971c4f8';

export default ({ config }: ConfigContext): ExpoConfig => {
  const extra = {
    ...config.extra,
    eas: { ...config.extra?.eas, projectId: EAS_PROJECT_ID },
  };

  if (!IS_DEMO) {
    return { ...config, name: config.name!, slug: config.slug!, extra: { ...extra, variant: 'production' } };
  }
  return {
    ...config,
    name: `${config.name} (Demo)`,
    slug: config.slug!,
    icon: './assets/images/demo/icon.png',
    ios: { ...config.ios, bundleIdentifier: 'com.gramconnect.bills.demo' },
    android: {
      ...config.android,
      package: 'com.gramconnect.bills.demo',
      adaptiveIcon: {
        ...config.android?.adaptiveIcon,
        foregroundImage: './assets/images/demo/android-icon-foreground.png',
        backgroundColor: '#F59E0B',
      },
    },
    extra: { ...extra, variant: 'demo' },
  };
};
