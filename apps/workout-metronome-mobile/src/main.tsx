import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { MetronomeApp } from '@mini-apps/metronome-ui';
import '@mini-apps/metronome-ui/styles.css';
import { platform } from './platform';

// Capacitor hands external main-frame URLs to Android's ACTION_VIEW intent.
const privacyPolicy = {
  href: {
    ko: 'https://mnuappstudio.com/privacy/beat/android/',
    en: 'https://mnuappstudio.com/en/privacy/beat/android/',
  },
  target: Capacitor.getPlatform() === 'android' ? '_self' : '_blank',
} as const;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MetronomeApp platform={platform}
      languageStorageKey={`${platform.settingsKey}.language`}
      weightUnitStorageKey={`${platform.settingsKey}.weight-unit`}
      privacyPolicy={privacyPolicy} />
  </StrictMode>,
);
