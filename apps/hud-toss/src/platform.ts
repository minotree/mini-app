import { requestPermission, Screen } from '@apps-in-toss/web-framework';
import { SETTINGS_STORAGE_KEY, smoothSpeed, type HudPlatform } from '@mini-apps/hud-core';
import { watchSpeed } from './location';

export const platform: HudPlatform = {
  closeApp: () => Screen.close(),
  requestWakeLock: () => navigator.wakeLock.request('screen'),
  readSettings: () => localStorage.getItem(SETTINGS_STORAGE_KEY),
  writeSettings: (value) => localStorage.setItem(SETTINGS_STORAGE_KEY, value),
  subscribe: (onPosition) => {
    let previousSpeed: number | null = null;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    void requestPermission({ name: 'geolocation', access: 'access' })
      .then((permission) => {
        if (cancelled) return;
        if (permission !== 'allowed') {
          onPosition({ kind: 'error', message: '위치 권한이 허용되지 않았습니다. 토스 앱의 위치 권한을 확인하세요.' });
          return;
        }
        unsubscribe = watchSpeed(
          ({ speedKmh, accuracy }) => {
            onPosition(speedKmh === null
            ? { kind: 'waiting' }
            : { kind: 'ready', speedKmh: Math.round(smoothSpeed(previousSpeed, speedKmh)), accuracy: Math.round(accuracy) });
            previousSpeed = speedKmh === null ? null : Math.round(smoothSpeed(previousSpeed, speedKmh));
          },
          () => { previousSpeed = null; onPosition({ kind: 'error', message: '위치 정보를 받을 수 없습니다. GPS 상태를 확인하세요.' }); }
        );
      })
      .catch(() => {
        if (!cancelled) onPosition({ kind: 'error', message: '위치 기능을 시작하지 못했습니다. 토스 앱에서 다시 시도하세요.' });
      });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  },
};
