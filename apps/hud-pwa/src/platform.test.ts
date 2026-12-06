import { afterEach, describe, expect, it, vi } from 'vitest';
import { platform } from './platform';

afterEach(() => vi.unstubAllGlobals());

describe('browser HUD location adapter', () => {
  it('reports an unsupported browser without starting a watcher', () => {
    vi.stubGlobal('navigator', {});
    const update = vi.fn();
    expect(platform.subscribe(update)).toBeTypeOf('function');
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' }));
  });

  it('smooths browser speed readings and clears its watcher', () => {
    const watchPosition = vi.fn().mockReturnValue(42);
    const clearWatch = vi.fn();
    vi.stubGlobal('navigator', { geolocation: { watchPosition, clearWatch } });
    const update = vi.fn();
    const stop = platform.subscribe(update);
    const sample = watchPosition.mock.calls[0][0];
    sample({ coords: { speed: 10, accuracy: 4.2 } });
    sample({ coords: { speed: 20, accuracy: 4.2 } });
    expect(update.mock.calls.map(([value]) => value.speedKmh)).toEqual([36, 49]);
    sample({ coords: { speed: 0, accuracy: 4.2 } });
    expect(update.mock.lastCall?.[0].speedKmh).toBe(0);
    stop();
    expect(clearWatch).toHaveBeenCalledWith(42);
  });
});
