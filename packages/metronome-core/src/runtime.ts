export type WorkoutRuntime = { total: number; remaining: number; endAt: number | null; started: boolean };

export const parseWorkoutRuntime = (raw: string | null): WorkoutRuntime | null => {
  try {
    const parsed: unknown = JSON.parse(raw ?? 'null');
    if (!parsed || typeof parsed !== 'object') return null;
    const value = parsed as Partial<WorkoutRuntime>;
    if (typeof value.total !== 'number' || !Number.isFinite(value.total) || value.total <= 0 || typeof value.remaining !== 'number' || !Number.isFinite(value.remaining) || value.remaining < 0 || value.remaining > value.total || typeof value.started !== 'boolean') return null;
    return {
      total: Math.max(1, Math.round(value.total!)),
      remaining: Math.max(0, Math.round(value.remaining!)),
      endAt: typeof value.endAt === 'number' && Number.isFinite(value.endAt) ? value.endAt : null,
      started: value.started,
    };
  } catch {
    return null;
  }
};

export const runtimeRemaining = (runtime: WorkoutRuntime, now = Date.now()) =>
  runtime.endAt === null ? runtime.remaining : Math.max(0, Math.ceil((runtime.endAt - now) / 1000));

