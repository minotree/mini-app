import { Haptics } from '@capacitor/haptics';
import { basicWebRuntime, type MetronomePlatform } from '@mini-apps/metronome-ui/web';

export const platform: MetronomePlatform = {
  ...basicWebRuntime,
  settingsKey: 'mini-apps.workout-metronome.mobile.settings.v1',
  runtimeKey: 'mini-apps.workout-metronome.mobile.runtime.v1',
  haptic: () => Haptics.vibrate({ duration: 25 }),
};
