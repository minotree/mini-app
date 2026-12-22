import { basicWebRuntime, type MetronomePlatform } from '@mini-apps/metronome-ui/web';

export const platform: MetronomePlatform = {
  ...basicWebRuntime,
  settingsKey: 'mini-apps.workout-metronome.settings.v1',
  runtimeKey: 'mini-apps.workout-metronome.runtime.v1',
  haptic: async () => { navigator.vibrate?.(25); },
};
