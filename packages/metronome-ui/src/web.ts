import { parseWeatherForecast, type BeatSound, type CompletionAd, type LocationSnapshot, type StoragePort, type WeatherForecast } from '@mini-apps/metronome-core';

export type MetronomePlatform = {
  storage: StoragePort;
  settingsKey: string;
  runtimeKey: string;
  haptic?: () => Promise<void>;
  completionAd?: CompletionAd;
  createAudioContext: () => AudioContext;
  prepareAudioSession: () => void;
  requestWakeLock: () => Promise<WakeLockSentinel>;
  bindMediaSession: (playing: boolean, play: () => void, pause: () => void) => () => void;
} & ({
  subscribeLocation: (onUpdate: (location: LocationSnapshot) => void, onError: () => void) => () => void;
  loadWeather: (latitude: number, longitude: number) => Promise<WeatherForecast>;
} | {
  subscribeLocation?: never;
  loadWeather?: never;
});

export const basicWebRuntime = {
  storage: {
    getItem: (key: string) => localStorage.getItem(key),
    setItem: (key: string, value: string) => localStorage.setItem(key, value),
    removeItem: (key: string) => localStorage.removeItem(key),
  },
  createAudioContext: () => new AudioContext(),
  prepareAudioSession: () => {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) { try { session.type = 'playback'; } catch { /* optional API */ } }
  },
  requestWakeLock: async () => {
    if (!('wakeLock' in navigator)) throw new Error('Screen Wake Lock unavailable');
    return navigator.wakeLock.request('screen');
  },
  bindMediaSession: (playing: boolean, play: () => void, pause: () => void) => {
    if (!('mediaSession' in navigator)) return () => {};
    const session = navigator.mediaSession;
    session.playbackState = playing ? 'playing' : 'none';
    const actions = [['play', play], ['pause', pause], ['stop', pause]] as const;
    for (const [action, handler] of actions) {
      try { session.setActionHandler(action, handler); } catch { /* optional action */ }
    }
    return () => {
      for (const [action] of actions) {
        try { session.setActionHandler(action, null); } catch { /* optional action */ }
      }
      session.playbackState = 'none';
    };
  },
};

export const webRuntime = {
  ...basicWebRuntime,
  loadWeather: async (latitude: number, longitude: number) => {
    const response = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${latitude.toFixed(2)}&lon=${longitude.toFixed(2)}`);
    if (!response.ok) throw new Error('예보 요청 실패');
    const forecast = parseWeatherForecast(await response.json());
    if (!forecast) throw new Error('예보 형식 오류');
    return forecast;
  },
};

// Call directly from the button handler: awaiting close() can lose iOS user activation.
export const activateAudioContext = async (context: AudioContext) => {
  await context.resume();
  if (context.state !== 'running') throw new Error(`AudioContext state: ${context.state}`);
  return context;
};

export const playBeat = (context: AudioContext, at: number, sound: BeatSound, accent: boolean, nodes: Set<OscillatorNode>) => {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const frequency = sound === 'beep' ? 660 : sound === 'wood' ? 440 : 880;
  const length = sound === 'beep' ? .13 : sound === 'wood' ? .09 : .06;
  oscillator.type = sound === 'wood' ? 'triangle' : 'sine';
  oscillator.frequency.setValueAtTime(accent ? frequency * 1.5 : frequency, at);
  if (sound === 'wood') oscillator.frequency.exponentialRampToValueAtTime(accent ? 330 : 220, at + .08);
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime((accent ? 1.35 : 1) * (sound === 'wood' ? .18 : .12), at + .005);
  gain.gain.exponentialRampToValueAtTime(.0001, at + length);
  oscillator.connect(gain).connect(context.destination);
  nodes.add(oscillator);
  oscillator.onended = () => nodes.delete(oscillator);
  oscillator.start(at);
  oscillator.stop(at + length + .01);
};

export const playWhistle = (context: AudioContext, nodes: Set<OscillatorNode>) => {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const at = context.currentTime + .02;
  oscillator.frequency.setValueAtTime(900, at);
  oscillator.frequency.exponentialRampToValueAtTime(1600, at + .12);
  oscillator.frequency.exponentialRampToValueAtTime(1350, at + .38);
  oscillator.frequency.exponentialRampToValueAtTime(1050, at + .58);
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime(.12, at + .025);
  gain.gain.setValueAtTime(.12, at + .42);
  gain.gain.exponentialRampToValueAtTime(.0001, at + .62);
  oscillator.connect(gain).connect(context.destination);
  nodes.add(oscillator);
  oscillator.onended = () => nodes.delete(oscillator);
  oscillator.start(at);
  oscillator.stop(at + .64);
};

