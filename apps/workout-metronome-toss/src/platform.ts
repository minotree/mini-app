import { Device, loadFullScreenAd, showFullScreenAd } from '@apps-in-toss/web-framework';
import { webRuntime, type MetronomePlatform } from '@mini-apps/metronome-ui/web';
import { COMPLETION_AD_GROUP_ID } from './ads';
import { watchTossLocation } from './location';

export const platform: MetronomePlatform = {
  ...webRuntime,
  settingsKey: 'mini-apps.workout-metronome.toss.settings.v1',
  runtimeKey: 'mini-apps.workout-metronome.toss.runtime.v1',
  subscribeLocation: watchTossLocation,
  haptic: () => Device.triggerHaptic({ type: 'tickWeak' }),
  // Keep Toss's existing controls; browser Media Session is PWA-only.
  bindMediaSession: () => () => {},
  completionAd: COMPLETION_AD_GROUP_ID ? {
    preload: (onLoaded, onError) => {
      if (!COMPLETION_AD_GROUP_ID || !loadFullScreenAd.isSupported()) return () => {};
      try {
        return loadFullScreenAd({
          options: { adGroupId: COMPLETION_AD_GROUP_ID },
          onEvent: (event) => { if (event.type === 'loaded') onLoaded(); },
          onError: () => { console.warn('전면형 광고 로드 실패'); onError(); },
        });
      } catch { onError(); return () => {}; }
    },
    show: () => {
      if (!COMPLETION_AD_GROUP_ID || !showFullScreenAd.isSupported()) return () => {};
      try {
        return showFullScreenAd({
          options: { adGroupId: COMPLETION_AD_GROUP_ID },
          onEvent: (event) => { if (event.type === 'failedToShow') console.warn('전면형 광고 표시 실패'); },
          onError: () => console.warn('전면형 광고 표시 실패'),
        });
      } catch { console.warn('전면형 광고 표시 실패'); return () => {}; }
    },
  } : undefined,
};
