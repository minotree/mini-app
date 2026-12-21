import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics } from '@capacitor/haptics';
import { gpsSpeedKmh } from '@mini-apps/metronome-core';
import { webRuntime, type MetronomePlatform } from '@mini-apps/metronome-ui/web';

export const platform: MetronomePlatform = {
  ...webRuntime,
  settingsKey: 'mini-apps.workout-metronome.mobile.settings.v1',
  runtimeKey: 'mini-apps.workout-metronome.mobile.runtime.v1',
  haptic: () => Haptics.vibrate({ duration: 25 }),
  subscribeLocation: (onUpdate, onError) => {
    let disposed = false;

    const start = async () => {
      const native = Capacitor.isNativePlatform();
      if (native) {
        const permissions = await Geolocation.checkPermissions();
        if (disposed) return;
        if (permissions.location !== 'granted' && permissions.coarseLocation !== 'granted') {
          const granted = await Geolocation.requestPermissions();
          if (granted.location !== 'granted' && granted.coarseLocation !== 'granted') {
            if (!disposed) onError();
            return;
          }
        }
      }
      if (disposed) return;

      return Geolocation.watchPosition(
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10_000 },
        (position, error) => {
          if (disposed) return;
          if (error || !position) {
            onError();
            return;
          }
          const { speed, latitude, longitude } = position.coords;
          onUpdate({ speedKmh: gpsSpeedKmh(speed), latitude, longitude });
        },
      );
    };

    const watch = start().catch(() => { if (!disposed) onError(); });
    return () => {
      disposed = true;
      void watch.then(id => {
        if (id !== undefined) return Geolocation.clearWatch({ id });
      }).catch(() => { /* Watch may already have been stopped by Android. */ });
    };
  },
};
