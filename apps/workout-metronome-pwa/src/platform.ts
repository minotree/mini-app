import { gpsSpeedKmh } from '@mini-apps/metronome-core';
import { webRuntime, type MetronomePlatform } from '@mini-apps/metronome-ui/web';

export const platform: MetronomePlatform = {
  ...webRuntime,
  settingsKey: 'mini-apps.workout-metronome.settings.v1',
  runtimeKey: 'mini-apps.workout-metronome.runtime.v1',
  haptic: async () => { navigator.vibrate?.(25); },
  subscribeLocation: (onUpdate, onError) => {
    if (!navigator.geolocation) { onError(); return () => {}; }
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => onUpdate({ speedKmh: gpsSpeedKmh(coords.speed), latitude: coords.latitude, longitude: coords.longitude }),
      onError,
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  },
};
