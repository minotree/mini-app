import { SETTINGS_STORAGE_KEY, smoothSpeed, speedKmhFromMetersPerSecond, type HudPlatform, type PositionState } from '@mini-apps/hud-core';

const speedFromPosition = (position: GeolocationPosition, previousSpeed: number | null): PositionState => {
  const rawKmh = smoothSpeed(previousSpeed, speedKmhFromMetersPerSecond(position.coords.speed));
  return {
    kind: 'ready',
    speedKmh: Math.round(rawKmh),
    accuracy: Number.isFinite(position.coords.accuracy) ? Math.round(position.coords.accuracy) : null
  };
};

const locationError = (error: GeolocationPositionError): string => {
  if (error.code === error.PERMISSION_DENIED) return '위치 권한이 허용되지 않았습니다.';
  if (error.code === error.POSITION_UNAVAILABLE) return '현재 위치를 받을 수 없습니다.';
  return '위치 확인 시간이 초과되었습니다.';
};

export const platform: HudPlatform = {
  requestWakeLock: () => navigator.wakeLock.request('screen'),
  readSettings: () => localStorage.getItem(SETTINGS_STORAGE_KEY),
  writeSettings: (value) => localStorage.setItem(SETTINGS_STORAGE_KEY, value),
  subscribe: (onPosition) => {
    if (!('geolocation' in navigator)) {
      onPosition({ kind: 'error', message: '이 브라우저는 위치 정보를 지원하지 않습니다.' });
      return () => {};
    }
    let previousSpeed: number | null = null;
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const next = speedFromPosition(position, previousSpeed);
        previousSpeed = next.kind === 'ready' ? next.speedKmh : null;
        onPosition(next);
      },
      (error) => {
        previousSpeed = null;
        onPosition({ kind: 'error', message: locationError(error) });
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10_000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  },
};
