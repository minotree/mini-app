import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, loadSettings, parseWorkoutRuntime, runtimeRemaining } from './index';

describe('shared workout persistence', () => {
  it('loads legacy PWA settings without losing tempo, duration, or sound choices', () => {
    const settings = loadSettings(JSON.stringify({ tempo: 123, durationSeconds: 1200, beatSound: 'wood', intervalMode: 'short' }));
    expect(settings).toMatchObject({ tempo: 123, durationSeconds: 1200, beatSound: 'wood', intervalMode: 'short', warmupEnabled: true, cooldownEnabled: true });
  });

  it('rejects malformed runtime snapshots', () => {
    for (const value of ['{', null, '{}', '{"total":0,"remaining":0,"started":true}', '{"total":600,"remaining":900,"started":true}']) {
      expect(parseWorkoutRuntime(value)).toBeNull();
    }
  });

  it('restores paused time and derives expired time from the saved deadline', () => {
    const paused = parseWorkoutRuntime('{"total":600,"remaining":300,"endAt":null,"started":true}')!;
    expect(runtimeRemaining(paused, 100000)).toBe(300);
    expect(runtimeRemaining({ ...paused, endAt: 101500 }, 100000)).toBe(2);
    expect(runtimeRemaining({ ...paused, endAt: 99000 }, 100000)).toBe(0);
  });

  it('rejects prototype keys and non-finite persisted values', () => {
    expect(loadSettings('{"calorieActivity":"toString","tempo":1e999,"warmupSeconds":1e999}')).toMatchObject({
      calorieActivity: null, tempo: DEFAULT_SETTINGS.tempo, warmupSeconds: DEFAULT_SETTINGS.warmupSeconds,
    });
  });
});
