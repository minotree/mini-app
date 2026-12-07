import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PositionState } from '@mini-apps/hud-core';

const mocks = vi.hoisted(() => ({ permission: vi.fn(), watch: vi.fn(), close: vi.fn() }));
vi.mock('@apps-in-toss/web-framework', () => ({ requestPermission: mocks.permission, Screen: { close: mocks.close } }));
vi.mock('./location', () => ({ watchSpeed: mocks.watch }));
import { platform } from './platform';

afterEach(() => vi.resetAllMocks());

describe('Toss HUD lifecycle', () => {
  it('closes the mini-app using Screen.close and propagates errors', async () => {
    mocks.close.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('bridge failed'));
    await platform.closeApp!();
    expect(mocks.close).toHaveBeenCalledOnce();
    await expect(platform.closeApp!()).rejects.toThrow('bridge failed');
  });

  it('resumes with a fresh subscription after cleanup', async () => {
    mocks.permission.mockResolvedValue('allowed');
    const cleanup = vi.fn();
    mocks.watch.mockReturnValue(cleanup);
    const stop = platform.subscribe(vi.fn());
    await Promise.resolve();
    stop();
    const resumed = platform.subscribe(vi.fn());
    await Promise.resolve();
    expect(cleanup).toHaveBeenCalledOnce();
    expect(mocks.watch).toHaveBeenCalledTimes(2);
    resumed();
    expect(cleanup).toHaveBeenCalledTimes(2);
  });
  it('does not subscribe if permission resolves after leaving the HUD', async () => {
    let resolve!: (value: string) => void;
    mocks.permission.mockReturnValue(new Promise<string>((done) => { resolve = done; }));
    const update = vi.fn();
    const stop = platform.subscribe(update);
    stop();
    resolve('allowed');
    await Promise.resolve();
    expect(mocks.watch).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it('reports denied permission without starting location tracking', async () => {
    mocks.permission.mockResolvedValue('denied');
    const update = vi.fn();
    platform.subscribe(update);
    await Promise.resolve();
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' }));
    expect(mocks.watch).not.toHaveBeenCalled();
  });

  it('smooths samples and releases the active subscription', async () => {
    mocks.permission.mockResolvedValue('allowed');
    const cleanup = vi.fn();
    mocks.watch.mockReturnValue(cleanup);
    const positions: PositionState[] = [];
    const stop = platform.subscribe((next) => positions.push(next));
    await Promise.resolve();
    const sample = mocks.watch.mock.calls[0][0];
    sample({ speedKmh: 20, accuracy: 4 });
    sample({ speedKmh: 40, accuracy: 4 });
    expect(positions).toEqual([
      { kind: 'ready', speedKmh: 20, accuracy: 4 },
      { kind: 'ready', speedKmh: 27, accuracy: 4 },
    ]);
    sample({ speedKmh: 0, accuracy: 4 });
    expect(positions.at(-1)).toEqual({ kind: 'ready', speedKmh: 0, accuracy: 4 });
    stop();
    expect(cleanup).toHaveBeenCalledOnce();
  });
});
