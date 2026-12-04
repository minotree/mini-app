import { Accuracy, Device } from '@apps-in-toss/web-framework';

import { estimateSpeedKmh, type LocationFix, type LocationSnapshot } from '@mini-apps/metronome-core';
export { distanceMeters, estimateSpeedKmh, type LocationSnapshot } from '@mini-apps/metronome-core';

export const watchTossLocation = (onUpdate: (snapshot: LocationSnapshot) => void, onError: () => void): (() => void) => {
  let previous: LocationFix | null = null;
  return Device.subscribeLocation({
    options: { accuracy: Accuracy.High, timeInterval: 3000, distanceInterval: 0 },
    onEvent: (location) => {
      const current = { ...location.coords, timestamp: location.timestamp };
      onUpdate({ speedKmh: estimateSpeedKmh(previous, current), latitude: current.latitude, longitude: current.longitude });
      previous = current;
    },
    onError: () => onError(),
  });
};
