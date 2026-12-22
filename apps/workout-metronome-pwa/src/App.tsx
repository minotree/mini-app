import { MetronomeApp } from '@mini-apps/metronome-ui';
import { platform } from './platform';

function updateInstallLanguage(locale: 'ko' | 'en') {
  const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  manifest?.setAttribute('href', locale === 'ko' ? '/manifest-ko.webmanifest' : '/manifest.webmanifest');
}

export function App() {
  return <MetronomeApp platform={platform}
    languageStorageKey={`${platform.settingsKey}.language`}
    weightUnitStorageKey={`${platform.settingsKey}.weight-unit`}
    privacyPolicy={{ href: {
      ko: 'https://mnuappstudio.com/privacy/beat/web/',
      en: 'https://mnuappstudio.com/en/privacy/beat/web/',
    } }}
    onLocaleChange={updateInstallLanguage} />;
}
