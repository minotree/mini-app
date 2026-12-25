import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type InputHTMLAttributes, type ButtonHTMLAttributes, type ComponentType, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, TEMPO_PRESETS, beatIntervalMs, clampTempo, estimateCalories, intervalPlanFor, intervalPosition, intervalTotalSeconds, isAccentBeat, loadSettings, normalizeIntervalPlan, parseWorkoutRuntime, runtimeRemaining, type BeatSound, type CalorieActivity, type IntervalMode, type MetronomeSettings, type WorkoutRuntime, type LocationSnapshot, type WeatherForecast } from '@mini-apps/metronome-core';
import { activateAudioContext, playBeat, playWhistle, type MetronomePlatform } from './web';
import { formatWeight, formatWeightForDisplay, MAX_WEIGHT_KG, MIN_WEIGHT_KG, parseWeightKg, weightInUnit, type WeightUnit } from '@mini-apps/metronome-core';
import { messages, parseLanguageChoice, resolveLocale, type HelpId, type LanguageChoice, type Locale } from './i18n';

type Page = 'home' | 'workout' | 'complete';
type Phase = 'idle' | 'count-in' | 'playing';
type TempoStep = 1 | 5 | 10;
type ScreenLockState = 'off' | 'requesting' | 'active' | 'unavailable';
export type ActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { display?: 'block'; variant?: 'weak' };
const NativeButton = ({ display, variant, className = '', ...props }: ActionButtonProps) =>
  <button type="button" className={`action-button ${display === 'block' ? 'block' : ''} ${variant === 'weak' ? 'weak' : ''} ${className}`} {...props} />;
export type MetronomeAppProps = {
  platform: MetronomePlatform;
  Button?: ComponentType<ActionButtonProps>;
  backgroundNotice?: string;
  privacyPolicy?: { href: Record<Locale, string>; target?: '_blank' | '_self' };
  languageStorageKey?: string;
  weightUnitStorageKey?: string;
  onLocaleChange?: (locale: Locale) => void;
};

function PrivacyPolicyLink({ href, target = '_blank', label, locale }: NonNullable<MetronomeAppProps['privacyPolicy']> & { label: string; locale: Locale }) {
  return <div className="privacy-policy">
    <a href={href[locale]} target={target} rel="noopener noreferrer">{label}</a>
  </div>;
}

const fieldAttributes = (name: string) => ({ id: `metronome-${name}`, name });

function SettingsDisclosure({ id, title, help, children, className = '' }: {
  id: string;
  title: string;
  help: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return <section className={`field ${className}`}>
    <div className="settings-disclosure" data-open={open}>
      <details onToggle={(event) => setOpen(event.currentTarget.open)}><summary aria-controls={id}>{title}</summary></details>{' '}{help}
    </div>
    <div id={id} className="settings-disclosure-content">{children}</div>
  </section>;
}

const intervalEdgesFor = (settings: MetronomeSettings) => ({
  warmupEnabled: settings.warmupEnabled,
  warmupSeconds: settings.warmupSeconds,
  warmupTempo: settings.warmupTempo,
  cooldownEnabled: settings.cooldownEnabled,
  cooldownSeconds: settings.cooldownSeconds,
  cooldownTempo: settings.cooldownTempo,
});

const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

type DeferredNumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange' | 'onBlur'> & {
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
};

const DeferredNumberInput = ({ value, min, max, onCommit, ...props }: DeferredNumberInputProps) => {
  const [draft, setDraft] = useState(String(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(String(value));
  }, [value]);

  return <input
    {...props}
    type="number"
    min={min}
    max={max}
    value={draft}
    onFocus={() => { focusedRef.current = true; }}
    onChange={(event) => setDraft(event.target.value)}
    onBlur={() => {
      focusedRef.current = false;
      const parsed = Number(draft);
      const committed = draft.trim() === '' || !Number.isFinite(parsed)
        ? value
        : Math.min(max, Math.max(min, Math.round(parsed)));
      setDraft(String(committed));
      if (committed !== value) onCommit(committed);
    }}
  />;
};

export function MetronomeApp({ platform, Button = NativeButton, privacyPolicy,
  backgroundNotice, languageStorageKey, weightUnitStorageKey, onLocaleChange }: MetronomeAppProps) {
  const [storageError, setStorageError] = useState(false);
  const readStorage = (key: string) => { try { return platform.storage.getItem(key); } catch { return null; } };
  const writeStorage = (key: string, value: string) => { try { platform.storage.setItem(key, value); } catch { setStorageError(true); } };
  const [languageChoice, setLanguageChoice] = useState<LanguageChoice>(() =>
    parseLanguageChoice(languageStorageKey ? readStorage(languageStorageKey) : null));
  const [systemLanguage, setSystemLanguage] = useState(() => navigator.language);
  const locale = languageStorageKey ? resolveLocale(languageChoice, systemLanguage) : 'ko';
  const t = messages[locale];

  useEffect(() => {
    if (!languageStorageKey) return;
    const updateSystemLanguage = () => setSystemLanguage(navigator.language);
    window.addEventListener('languagechange', updateSystemLanguage);
    return () => window.removeEventListener('languagechange', updateSystemLanguage);
  }, [languageStorageKey]);

  useEffect(() => {
    if (!languageStorageKey) return;
    document.documentElement.lang = locale;
    document.title = t.appName;
    onLocaleChange?.(locale);
  }, [languageStorageKey, locale, t.appName, onLocaleChange]);

  const [settings, setSettings] = useState<MetronomeSettings>(() => loadSettings(readStorage(platform.settingsKey)));
  const { subscribeLocation, loadWeather } = platform;
  const supportsOutdoor = !!subscribeLocation;
  const outdoorWorkout = supportsOutdoor && settings.environment === 'outdoor';
  const [initialRuntime] = useState(() => parseWorkoutRuntime(readStorage(platform.runtimeKey)));
  const initialRemaining = initialRuntime ? runtimeRemaining(initialRuntime) : null;
  const [tempoStep, setTempoStep] = useState<TempoStep>(1);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(() =>
    weightUnitStorageKey && readStorage(weightUnitStorageKey) === 'lb' ? 'lb' : 'kg');
  const [weightDraft, setWeightDraft] = useState(() =>
    settings.weightKg === null ? '' : (weightUnitStorageKey ? formatWeightForDisplay : formatWeight)(settings.weightKg, weightUnit));
  const weightMin = formatWeight(MIN_WEIGHT_KG, weightUnit);
  const weightMax = formatWeight(MAX_WEIGHT_KG, weightUnit);
  const weightRange = locale === 'ko' ? `${weightMin}~${weightMax}` : `${weightMin}–${weightMax}`;
  const weightRangeLabel = `${weightRange}${locale === 'en' || weightUnit === 'lb' ? ' ' : ''}${weightUnit}`;
  const [page, setPage] = useState<Page>(() => initialRuntime?.started ? (initialRemaining === 0 ? 'complete' : 'workout') : 'home');
  const [phase, setPhase] = useState<Phase>('idle');
  const [remaining, setRemaining] = useState(() => {
    const savedPlan = intervalPlanFor(settings);
    return initialRemaining ?? (savedPlan ? intervalTotalSeconds(savedPlan, intervalEdgesFor(settings)) : settings.durationSeconds);
  });
  const [countIn, setCountIn] = useState(4);
  const [beat, setBeat] = useState(0);
  const [started, setStarted] = useState(() => initialRuntime?.started ?? false);
  const [location, setLocation] = useState<LocationSnapshot | null>(null);
  const [locationError, setLocationError] = useState(false);
  const [locationAttempt, setLocationAttempt] = useState(0);
  const [weatherAllowed, setWeatherAllowed] = useState(false);
  const [weather, setWeather] = useState<WeatherForecast | null>(null);
  const [weatherError, setWeatherError] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [screenLockState, setScreenLockState] = useState<ScreenLockState>('off');
  const [completionAdLoaded, setCompletionAdLoaded] = useState(false);
  const completionAdAttemptedRef = useRef(false);
  const [visible, setVisible] = useState(() => document.visibilityState === 'visible');
  const [openHelp, setOpenHelp] = useState<HelpId | null>(null);
  const [helpPosition, setHelpPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  const helpTriggerRef = useRef<HTMLButtonElement | null>(null);
  const helpPanelRef = useRef<HTMLDivElement | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef(new Set<OscillatorNode>());
  const screenWakeLockRef = useRef<WakeLockSentinel | null>(null);
  const screenWakeLockRequestingRef = useRef(false);
  const screenLockGenerationRef = useRef(0);
  const elapsedRef = useRef(initialRuntime ? Math.max(0, initialRuntime.total - (initialRemaining ?? initialRuntime.remaining)) : 0);
  const startedAtRef = useRef(0);
  const endAtRef = useRef<number | null>(initialRuntime?.endAt ?? null);
  const startRemainingRef = useRef(initialRemaining ?? 0);
  const intervalKeyRef = useRef<string | null>(null);
  const beatRef = useRef(0);

  const plan = intervalPlanFor(settings);
  const intervalEdges = intervalEdgesFor(settings);
  const total = plan ? intervalTotalSeconds(plan, intervalEdges) : settings.durationSeconds;
  const estimatedCalories = estimateCalories(settings.calorieActivity, settings.weightKg, total, plan, intervalEdges);
  const calorieMissingReasons = [
    !settings.calorieActivity ? t.activityMissing : null,
    settings.weightKg === null ? (weightDraft.trim() ? t.weightInvalid(weightRangeLabel) : t.weightMissing) : null,
  ].filter((reason): reason is string => reason !== null);
  const elapsed = Math.max(0, total - remaining);
  const segment = plan && remaining > 0 ? intervalPosition(plan, elapsed, intervalEdges) : null;
  const tempo = segment?.tempo ?? settings.tempo;
  const countInTempo = plan ? intervalPosition(plan, 0, intervalEdges).tempo : settings.tempo;

  const saveRuntime = (nextRemaining: number, endAt: number | null, nextStarted = true) => {
    writeStorage(platform.runtimeKey, JSON.stringify({ total, remaining: nextRemaining, endAt, started: nextStarted } satisfies WorkoutRuntime));
  };
  const clearRuntime = () => (() => { try { platform.storage.removeItem(platform.runtimeKey); } catch { setStorageError(true); } })();
  const requestScreenWakeLock = async () => {
    if (screenWakeLockRef.current || screenWakeLockRequestingRef.current) return;
    screenWakeLockRequestingRef.current = true;
    setScreenLockState('requesting');
    const requestGeneration = screenLockGenerationRef.current;
    try {
      const sentinel = await platform.requestWakeLock();
      if (requestGeneration !== screenLockGenerationRef.current) {
        await sentinel.release();
        return;
      }
      screenWakeLockRef.current = sentinel;
      setScreenLockState('active');
      sentinel.addEventListener('release', () => {
        if (screenWakeLockRef.current === sentinel) {
          screenWakeLockRef.current = null;
          setScreenLockState('off');
        }
      });
    } catch {
      setScreenLockState('unavailable');
    } finally {
      screenWakeLockRequestingRef.current = false;
    }
  };
  const releaseScreenWakeLock = async () => {
    screenLockGenerationRef.current += 1;
    const sentinel = screenWakeLockRef.current;
    screenWakeLockRef.current = null;
    if (sentinel) await sentinel.release().catch(() => {});
    setScreenLockState('off');
  };

  useEffect(() => { writeStorage(platform.settingsKey, JSON.stringify(settings)); }, [settings]);
  useEffect(() => {
    if (page !== 'workout' || !started || !platform.completionAd) return;
    setCompletionAdLoaded(false);
    let active = true;
    const cleanup = platform.completionAd.preload(
      () => { if (active) setCompletionAdLoaded(true); },
      () => { if (active) setCompletionAdLoaded(false); },
    );
    return () => { active = false; cleanup(); };
  }, [page, started, platform]);
  useEffect(() => {
    if (page !== 'complete' || !visible || !completionAdLoaded || completionAdAttemptedRef.current || !platform.completionAd) return;
    completionAdAttemptedRef.current = true;
    return platform.completionAd.show();
  }, [page, visible, completionAdLoaded, platform]);
  useEffect(() => {
    if (!openHelp) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('.help-trigger, .help-panel')) setOpenHelp(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpenHelp(null); };
    const closeOnScroll = () => setOpenHelp(null);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', closeOnScroll);
    document.addEventListener('scroll', closeOnScroll, true);
    return () => { document.removeEventListener('pointerdown', closeOutside); document.removeEventListener('keydown', closeOnEscape); window.removeEventListener('resize', closeOnScroll); document.removeEventListener('scroll', closeOnScroll, true); };
  }, [openHelp]);
  useLayoutEffect(() => {
    if (!openHelp || !helpTriggerRef.current || !helpPanelRef.current) return;
    const trigger = helpTriggerRef.current.getBoundingClientRect();
    const panel = helpPanelRef.current;
    const width = Math.min(320, window.innerWidth - 32);
    const left = Math.max(16, Math.min(trigger.left, window.innerWidth - width - 16));
    const below = trigger.bottom + 8;
    const top = below + panel.offsetHeight + 16 <= window.innerHeight
      ? below
      : Math.max(16, trigger.top - panel.offsetHeight - 8);
    setHelpPosition({ top, left, width });
  }, [openHelp]);
  useEffect(() => {
    const onVisibilityChange = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);
  useEffect(() => {
    if (phase === 'idle') {
      void releaseScreenWakeLock();
      return;
    }
    void requestScreenWakeLock();
    const restoreWhenVisible = () => {
      if (document.visibilityState === 'visible') void requestScreenWakeLock();
    };
    document.addEventListener('visibilitychange', restoreWhenVisible);
    return () => document.removeEventListener('visibilitychange', restoreWhenVisible);
  }, [phase]);
  useEffect(() => {
    if (page !== 'workout' || !outdoorWorkout || !subscribeLocation) return;
    setLocationError(false);
    setLocation(null);
    let active = true;
    try {
      const cleanup = subscribeLocation(
        (next) => { if (active) setLocation(next); },
        () => { if (active) { setLocation(null); setLocationError(true); } },
      );
      return () => { active = false; cleanup(); };
    } catch {
      setLocationError(true);
    }
  }, [page, outdoorWorkout, locationAttempt, subscribeLocation]);
  useEffect(() => {
    if (page !== 'workout' || !outdoorWorkout || !visible || !weatherAllowed || !location || !loadWeather) return;
    let cancelled = false;
    const load = async () => {
      try {
        const forecast = await loadWeather(location.latitude, location.longitude);
        if (!cancelled) { setWeather(forecast); setWeatherError(false); }
      } catch {
        if (!cancelled) setWeatherError(true);
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 30 * 60 * 1000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [page, outdoorWorkout, visible, weatherAllowed, loadWeather, location && `${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`]);

  useEffect(() => {
    if (phase !== 'count-in') return;
    const timer = window.setTimeout(() => {
      if (countIn === 1) {
        const now = Date.now();
        const nextRemaining = startRemainingRef.current;
        startedAtRef.current = now;
        endAtRef.current = now + nextRemaining * 1000;
        saveRuntime(nextRemaining, endAtRef.current);
        setRemaining(nextRemaining);
        setPhase('playing');
        setCountIn(0);
      }
      else setCountIn(countIn - 1);
    }, beatIntervalMs(countInTempo));
    return () => clearTimeout(timer);
  }, [phase, countIn, countInTempo]);
  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = window.setInterval(() => {
      const nextRemaining = endAtRef.current === null
        ? Math.max(0, Math.ceil(total - elapsedRef.current - (Date.now() - startedAtRef.current) / 1000))
        : Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemaining(nextRemaining);
      if (nextRemaining === 0) {
        elapsedRef.current = total;
        endAtRef.current = null;
        clearRuntime();
        setPhase('idle');
        setPage('complete');
      }
    }, 250);
    return () => clearInterval(timer);
  }, [phase, total]);
  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = window.setInterval(() => {
      beatRef.current += 1;
      setBeat(beatRef.current);
      if (settings.vibrationEnabled) void platform.haptic?.().catch(() => {});
    }, beatIntervalMs(tempo));
    return () => clearInterval(timer);
  }, [phase, tempo, settings.vibrationEnabled]);
  useEffect(() => {
    if (phase === 'idle') return;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') return;
      const nextRemaining = endAtRef.current === null ? remaining : Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemaining(nextRemaining);
      if (nextRemaining === 0) {
        elapsedRef.current = total;
        endAtRef.current = null;
        clearRuntime();
        setPhase('idle');
        setPage('complete');
        return;
      }
      if (settings.soundEnabled && contextRef.current?.state !== 'running') {
        elapsedRef.current = total - nextRemaining;
        endAtRef.current = null;
        saveRuntime(nextRemaining, null);
        setPhase('idle');
        setAudioError(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [phase, settings.soundEnabled, total, remaining]);
  useEffect(() => {
    const context = contextRef.current;
    if (phase === 'idle' || !settings.soundEnabled || !context) return;
    let nextAt = context.currentTime + .08;
    let scheduledBeat = beatRef.current;
    const baseElapsed = total - remaining;
    const baseAt = context.currentTime;
    const schedule = () => {
      if (context.state !== 'running') return;
      while (nextAt < context.currentTime + 20) {
        const beatTempo = phase === 'count-in' ? countInTempo : plan ? intervalPosition(plan, baseElapsed + nextAt - baseAt, intervalEdges).tempo : settings.tempo;
        scheduledBeat += 1;
        playBeat(context, nextAt, settings.beatSound, phase === 'playing' && isAccentBeat(scheduledBeat, settings.beatGroup), nodesRef.current);
        nextAt += beatIntervalMs(beatTempo) / 1000;
      }
    };
    schedule();
    const timer = window.setInterval(schedule, 1000);
    return () => {
      clearInterval(timer);
      nodesRef.current.forEach((node) => { try { node.stop(); } catch { /* 이미 끝난 비트 */ } });
      nodesRef.current.clear();
    };
  }, [phase, tempo, countInTempo, settings.soundEnabled, settings.beatSound, settings.beatGroup]);
  useEffect(() => {
    if (phase !== 'playing' || !segment) return;
    const key = `${segment.round}:${segment.segment}`;
    if (intervalKeyRef.current && intervalKeyRef.current !== key && settings.whistleEnabled && settings.soundEnabled && contextRef.current?.state === 'running') playWhistle(contextRef.current, nodesRef.current);
    intervalKeyRef.current = key;
  }, [phase, segment?.round, segment?.segment, settings.whistleEnabled, settings.soundEnabled]);
  useEffect(() => () => { void releaseScreenWakeLock(); void contextRef.current?.close(); }, []);

  const update = (patch: Partial<MetronomeSettings>) => setSettings((current) => ({ ...current, ...patch }));
  const pause = () => {
    if (phase === 'playing') {
      const nextRemaining = endAtRef.current === null ? remaining : Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      elapsedRef.current = total - nextRemaining;
      endAtRef.current = null;
      setRemaining(nextRemaining);
      saveRuntime(nextRemaining, null);
    }
    setPhase('idle');
  };
  const ensureAudioContext = (forceNew = false) => {
    let context = contextRef.current;
    if (forceNew && context) {
      void context.close().catch(() => {});
      context = null;
      contextRef.current = null;
    }
    if (!context || context.state === 'closed') {
      context = platform.createAudioContext();
      contextRef.current = context;
    }
    return activateAudioContext(context);
  };
  const start = async (fresh = false) => {
    if (phase !== 'idle' || (!fresh && remaining === 0)) return;
    if (settings.soundEnabled) {
      try {
        platform.prepareAudioSession();
        // A stale iOS output session can remain silent even when state is running.
        await ensureAudioContext(true);
      } catch { setAudioError(true); return; }
    }
    setAudioError(false);
    if (fresh || !started) completionAdAttemptedRef.current = false;
    const nextRemaining = fresh ? total : remaining;
    startRemainingRef.current = nextRemaining;
    if (fresh) { elapsedRef.current = 0; endAtRef.current = null; intervalKeyRef.current = null; beatRef.current = 0; setBeat(0); setRemaining(nextRemaining); }
    setPage('workout');
    if ((fresh || !started) && settings.countInEnabled) { setCountIn(4); setPhase('count-in'); }
    else {
      const now = Date.now();
      startedAtRef.current = now;
      endAtRef.current = now + nextRemaining * 1000;
      saveRuntime(nextRemaining, endAtRef.current);
      setPhase('playing');
    }
    setStarted(true);
  };
  const reset = () => {
    pause();
    elapsedRef.current = 0;
    endAtRef.current = null;
    intervalKeyRef.current = null;
    beatRef.current = 0;
    setBeat(0);
    setRemaining(total);
    setStarted(false);
    clearRuntime();
    setPage('home');
  };
  const setIntervalMode = (mode: IntervalMode) => {
    update({ intervalMode: mode });
    const nextPlan = intervalPlanFor({ ...settings, intervalMode: mode });
    const next = nextPlan ? intervalTotalSeconds(nextPlan, intervalEdges) : settings.durationSeconds;
    setRemaining(next);
  };
  const chooseBeatSound = async (sound: BeatSound) => {
    update({ beatSound: sound });
    if (!settings.soundEnabled) return;
    try {
      const context = await ensureAudioContext();
      playBeat(context, context.currentTime + .04, sound, false, nodesRef.current);
    } catch {
      setAudioError(true);
    }
  };

  useEffect(() => platform.bindMediaSession(phase !== 'idle', () => void start(), pause),
    [platform, phase, remaining, settings, started]);

  const help = (id: HelpId, topic?: string) => <button type="button" className="help-trigger" aria-label={topic ? t.helpFor(topic) : id === 'weather' ? '날씨 설명' : t.helpTitle} aria-expanded={openHelp === id} aria-controls={openHelp === id ? 'help-panel' : undefined} onClick={(event) => { event.preventDefault(); event.stopPropagation(); helpTriggerRef.current = event.currentTarget; setHelpPosition(null); setOpenHelp(openHelp === id ? null : id); }}>?</button>;

  return <div className={`metronome-app ${page}`} lang={languageStorageKey ? locale : undefined}>
    <header className="app-title"><strong>{t.appName}</strong>{page === 'workout' && <button type="button" onClick={() => { pause(); setPage('home'); }}>{t.settings}</button>}</header>
    {storageError && <p role="status" className="storage-notice">{t.storageError}</p>}
    {page === 'home' && <>
      <div className="home-scroll">
        {supportsOutdoor && <section className="field"><h2>운동 환경 {help('environment')}</h2><div className="choices two">{(['indoor', 'outdoor'] as const).map((mode) => <button key={mode} type="button" className={settings.environment === mode ? 'selected' : ''} onClick={() => update({ environment: mode })}>{mode === 'indoor' ? '실내' : '실외'}</button>)}</div></section>}
        <section className="field tempo-field"><h2>{t.tempo} {help('tempo')} <span>{settings.tempo} BPM</span></h2><input {...fieldAttributes("tempo")} type="range" aria-label={t.tempo} min="40" max="240" value={settings.tempo} onChange={(event) => update({ tempo: Number(event.target.value) })} /><div className="tempo-adjust"><button type="button" aria-label={t.decrease(tempoStep)} disabled={settings.tempo <= 40} onClick={() => update({ tempo: clampTempo(settings.tempo - tempoStep) })}>−</button><div className="tempo-steps" role="group" aria-label={t.tempoStep}>{([1, 5, 10] as const).map((step) => <button key={step} type="button" className={tempoStep === step ? 'selected' : ''} aria-pressed={tempoStep === step} onClick={() => setTempoStep(step)}>{step}</button>)}</div><button type="button" aria-label={t.increase(tempoStep)} disabled={settings.tempo >= 240} onClick={() => update({ tempo: clampTempo(settings.tempo + tempoStep) })}>+</button></div><div className="choices three">{TEMPO_PRESETS.map((value) => <button key={value} type="button" className={settings.tempo === value ? 'selected' : ''} onClick={() => update({ tempo: value })}>{value}</button>)}</div></section>
        <section className="field"><h2>{t.goal} {help('duration')}{plan && <span>{t.durationTotal(formatTime(total))}</span>}</h2><div className="choices five">{[10, 20, 30, 45, 60].map((minutes) => <button key={minutes} type="button" disabled={started || !!plan} className={settings.durationSeconds === minutes * 60 && !plan ? 'selected' : ''} onClick={() => { update({ durationSeconds: minutes * 60 }); setRemaining(minutes * 60); }}>{t.minutes(minutes)}</button>)}</div></section>
        <SettingsDisclosure id="metronome-interval-settings" title={`${t.interval} ${t[settings.intervalMode]}`} help={help('interval', t.interval)}>
          <div className="choices two">{(['steady', 'short', 'balanced', 'custom'] as const).map((mode) => <button key={mode} type="button" disabled={started} className={settings.intervalMode === mode ? 'selected' : ''} onClick={() => setIntervalMode(mode)}>{t[mode]}</button>)}</div>
          {plan && <>
            <div className="interval-grid">{([['workSeconds', t.workSeconds, 10, 1800], ['workTempo', t.workTempo, 40, 240], ['recoverySeconds', t.recoverySeconds, 30, 1800], ['recoveryTempo', t.recoveryTempo, 40, 240], ['rounds', t.rounds, 1, 30]] as const).map(([key, label, min, max]) => <label key={key}><span className="interval-label">{label} <small>{min}~{max}</small></span><DeferredNumberInput {...fieldAttributes(`interval-${key}`)} min={min} max={max} value={plan[key]} disabled={started || settings.intervalMode !== 'custom'} onCommit={(value) => { const normalized = normalizeIntervalPlan({ ...settings.customInterval, [key]: value }); update({ customInterval: normalized }); setRemaining(intervalTotalSeconds(normalized, intervalEdges)); }} /></label>)}</div>
            <div className="interval-grid interval-edges">
              <label className="check"><span className="interval-label">{t.warmupEnabled}</span><input {...fieldAttributes("warmup-enabled")} type="checkbox" checked={settings.warmupEnabled} disabled={started} onChange={(event) => { const warmupEnabled = event.target.checked; update({ warmupEnabled }); setRemaining(intervalTotalSeconds(plan, { ...intervalEdges, warmupEnabled })); }} /></label>
              <label><span className="interval-label">{t.warmupMinutes} <small>1~30</small></span><DeferredNumberInput {...fieldAttributes("warmup-minutes")} min={1} max={30} value={settings.warmupSeconds / 60} disabled={started || !settings.warmupEnabled} onCommit={(minutes) => { const warmupSeconds = minutes * 60; update({ warmupSeconds }); setRemaining(intervalTotalSeconds(plan, { ...intervalEdges, warmupSeconds })); }} /></label>
              <label><span className="interval-label">{t.warmupTempo} <small>40~240</small></span><DeferredNumberInput {...fieldAttributes("warmup-tempo")} min={40} max={240} value={settings.warmupTempo} disabled={started || !settings.warmupEnabled} onCommit={(warmupTempo) => update({ warmupTempo })} /></label>
              <label className="check"><span className="interval-label">{t.cooldownEnabled}</span><input {...fieldAttributes("cooldown-enabled")} type="checkbox" checked={settings.cooldownEnabled} disabled={started} onChange={(event) => { const cooldownEnabled = event.target.checked; update({ cooldownEnabled }); setRemaining(intervalTotalSeconds(plan, { ...intervalEdges, cooldownEnabled })); }} /></label>
              <label><span className="interval-label">{t.cooldownMinutes} <small>1~30</small></span><DeferredNumberInput {...fieldAttributes("cooldown-minutes")} min={1} max={30} value={settings.cooldownSeconds / 60} disabled={started || !settings.cooldownEnabled} onCommit={(minutes) => { const cooldownSeconds = minutes * 60; update({ cooldownSeconds }); setRemaining(intervalTotalSeconds(plan, { ...intervalEdges, cooldownSeconds })); }} /></label>
              <label><span className="interval-label">{t.cooldownTempo} <small>40~240</small></span><DeferredNumberInput {...fieldAttributes("cooldown-tempo")} min={40} max={240} value={settings.cooldownTempo} disabled={started || !settings.cooldownEnabled} onCommit={(cooldownTempo) => update({ cooldownTempo })} /></label>
            </div>
          </>}
        </SettingsDisclosure>
        <SettingsDisclosure id="metronome-calorie-settings" className="calorie-settings" title={t.calorieSettings} help={help('calories', t.calorieSettings)}>
          <p>{t.activityHint}</p><label><span>{t.activity}</span><select {...fieldAttributes("calorie-activity")} value={settings.calorieActivity ?? ''} onChange={(event) => update({ calorieActivity: (event.target.value || null) as CalorieActivity | null })}><option value="">{t.noSelection}</option>{Object.entries(t.activities).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          {weightUnitStorageKey && <label className="weight-unit-setting">
            <span>{t.weightUnit}</span>
            <select {...fieldAttributes("weight-unit")} value={weightUnit} onChange={(event) => {
              const unit = event.target.value === 'lb' ? 'lb' : 'kg';
              setWeightUnit(unit);
              setWeightDraft(settings.weightKg === null ? '' : formatWeightForDisplay(settings.weightKg, unit));
              writeStorage(weightUnitStorageKey, unit);
            }}>
              <option value="kg">kg</option>
              <option value="lb">lb</option>
            </select>
          </label>}
          <label>
            <span>{t.weight}</span>
            <span className="setting-value">
              <input {...fieldAttributes("weight")} type="number" inputMode="decimal"
                min={weightInUnit(MIN_WEIGHT_KG, weightUnit)} max={weightInUnit(MAX_WEIGHT_KG, weightUnit)}
                step={weightUnitStorageKey ? 'any' : '0.1'} placeholder={weightRange}
                value={weightDraft}
                onBlur={() => {
                  if (weightUnitStorageKey && settings.weightKg !== null) {
                    setWeightDraft(formatWeightForDisplay(settings.weightKg, weightUnit));
                  }
                }}
                onChange={(event) => {
                  const draft = event.target.value;
                  setWeightDraft(draft);
                  update({ weightKg: parseWeightKg(draft, weightUnit) });
                }} />
              <span>{weightUnit}</span>
            </span>
          </label>
          <p>{t.weightHint(weightRangeLabel)}</p>
        </SettingsDisclosure>
        <details className="field details-settings">
          <summary>{t.advanced}</summary>
          <label className="setting-row">
            <span className="setting-label">{t.customTempo} <small>40~240</small></span>
            <span className="setting-value"><DeferredNumberInput {...fieldAttributes("custom-tempo")} min={40} max={240} disabled={!!plan} value={settings.tempo} onCommit={(tempo) => update({ tempo: clampTempo(tempo) })} /><span>BPM</span></span>
          </label>
          <label className="setting-row">
            <span className="setting-label">{t.customDuration} <small>10~240</small></span>
            <span className="setting-value"><DeferredNumberInput {...fieldAttributes("custom-duration")} min={10} max={240} disabled={started || !!plan} value={settings.durationSeconds / 60} onCommit={(value) => { update({ durationSeconds: value * 60 }); setRemaining(value * 60); }} /><span>{t.minute}</span></span>
          </label>
          <label className="setting-row" htmlFor="metronome-beat-group">
            <span className="setting-label">{t.group} {help('group')}</span>
            <select {...fieldAttributes("beat-group")} aria-label={t.group} value={settings.beatGroup} onChange={(event) => update({ beatGroup: Number(event.target.value) as MetronomeSettings['beatGroup'] })}><option value="0">{t.off}</option><option value="2">{t.beats(2)}</option><option value="3">{t.beats(3)}</option><option value="4">{t.beats(4)}</option></select>
          </label>
          <label className="setting-row" htmlFor="metronome-beat-sound">
            <span className="setting-label">{t.beatSound} {help('beatSound')}</span>
            <select {...fieldAttributes("beat-sound")} aria-label={t.beatSound} value={settings.beatSound} onChange={(event) => void chooseBeatSound(event.target.value as BeatSound)}><option value="tick">{t.tick}</option><option value="beep">{t.beep}</option><option value="wood">{t.wood}</option></select>
          </label>
          {([['soundEnabled', t.beatSound], ['vibrationEnabled', t.vibration], ['countInEnabled', t.countInEnabled], ['whistleEnabled', t.whistleEnabled]] as const)
            .filter(([key]) => key !== 'vibrationEnabled' || platform.haptic)
            .map(([key, label]) => <label key={key} className="check"><input {...fieldAttributes(key)} type="checkbox" checked={settings[key]} onChange={(event) => update({ [key]: event.target.checked })} /><span className="setting-label">{label} {help(key)}</span></label>)}
        </details>
        {started && <p className="resume-note">{t.resumeNote(formatTime(remaining))}</p>}
        {audioError && <p role="alert">{t.audioError}</p>}
        <section className="playback-notice" aria-labelledby="metronome-playback-notice">
          <h2 id="metronome-playback-notice">{t.playbackNotice}</h2>
          <p>{backgroundNotice ?? t.background}</p>
        </section>
        {languageStorageKey && <label className="field language-setting">
          <span>{t.language}</span>
          <select {...fieldAttributes("language")} value={languageChoice} onChange={(event) => {
            const choice = parseLanguageChoice(event.target.value);
            setLanguageChoice(choice);
            writeStorage(languageStorageKey, choice);
          }}>
            <option value="system">{t.system}</option>
            <option value="ko" lang="ko">한국어</option>
            <option value="en" lang="en">English</option>
          </select>
        </label>}
        {privacyPolicy && <PrivacyPolicyLink {...privacyPolicy} label={t.privacyPolicy} locale={locale} />}
      </div>
      <div className="bottom-action">{started && <Button variant="weak" onClick={reset}>{t.reset}</Button>}<Button display="block" onClick={() => void start()}>{started ? t.resumeWorkout : t.startWorkout}</Button></div>
    </>}
    {page === 'workout' && <section className="workout-content">
      <div className="stage">{outdoorWorkout && <div className="side-metric"><span>속도</span><strong>{location?.speedKmh ?? '—'}</strong><small>km/h · 참고값</small></div>}<div className={phase === 'playing' ? 'pendulum playing' : 'pendulum'} style={{ '--swing-duration': `${beatIntervalMs(tempo)}ms` } as CSSProperties}><i className="pivot" /><i className="arm"><i className="weight" /></i></div>{outdoorWorkout && <div className="side-metric"><span>날씨 {help('weather')}</span><strong>{weather ? `${weather.temperatureC}°` : '—'}</strong><small>{weather?.condition ?? (weatherError ? '조회 실패' : '미조회')}</small></div>}</div>
      {outdoorWorkout && <div className="outdoor-info">{locationError ? <button type="button" onClick={() => setLocationAttempt((value) => value + 1)}>위치 권한·수신 다시 시도</button> : !location ? '위치 수신 중' : !weatherAllowed ? <><span>날씨 조회 시 대략적 위치와 IP가 MET Norway에 전달됩니다.</span><button type="button" onClick={() => setWeatherAllowed(true)}>날씨 조회</button></> : null}<details><summary>날씨 정보</summary><p>예보 자료: <a href="https://api.met.no/" target="_blank" rel="noreferrer">MET Norway</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. 기온과 날씨 상태를 간추려 표시합니다.</p></details></div>}
      <div className="readout"><strong>{tempo}</strong><span>BPM</span></div>
      {segment && <p className="segment">{segment.segment === 'warmup' ? t.warmup : segment.segment === 'cooldown' ? t.cooldown : `${t[segment.segment]} · ${t.roundOf(segment.round, plan!.rounds)}`} · {t.left(formatTime(segment.segmentRemaining))}</p>}
      <p className="remaining">{t.remaining(formatTime(remaining))}</p><p className="beat-state">{phase === 'count-in' ? t.countIn(countIn) : phase === 'playing' ? t.beat(beat) : t.paused}</p>
      <div className="workout-actions"><span className="action-help"><Button onClick={() => void start()} disabled={phase !== 'idle'}>{t.resume}</Button>{help('start')}</span><span className="action-help"><Button variant="weak" onClick={pause} disabled={phase === 'idle'}>{t.pause}</Button>{help('pause')}</span><span className="action-help"><Button variant="weak" onClick={reset}>{t.reset}</Button>{help('reset')}</span></div>
      {phase !== 'idle' && <p className="screen-lock-status">{screenLockState === 'active' ? t.lockActive : screenLockState === 'unavailable' ? t.lockUnavailable : t.lockRequesting}</p>}
    </section>}
    {openHelp && <div ref={helpPanelRef} id="help-panel" className="help-panel" role="status" style={helpPosition ? { ...helpPosition } : { visibility: 'hidden' }}><div><strong>{t.helpTitle}</strong><button type="button" onClick={() => setOpenHelp(null)}>{t.close}</button></div><p>{openHelp === 'calories' && !supportsOutdoor ? t.noGpsCalorieHelp : t.help[openHelp]}</p></div>}
    {page === 'complete' && <section className="complete-content">
      <div className="complete-summary">
        <div className="complete-heading"><span className="complete-icon" aria-hidden="true">✓</span><div><p className="complete-eyebrow">{t.complete}</p><h1>{t.completeTitle}</h1></div></div>
        <div className="complete-result">
          <div><span>{t.workoutTime}</span><strong>{formatTime(total)}</strong></div>
        </div>
        <div className="complete-details">
          <div className="complete-detail-card"><span>{t.activity}</span><strong>{settings.calorieActivity ? t.activities[settings.calorieActivity] : t.unspecified}</strong>{supportsOutdoor && <small>{settings.environment === 'indoor' ? '실내' : '실외'} 운동</small>}</div>
          <div className="complete-detail-card"><span>{plan ? t.intervalSummary : t.rhythm}</span><strong>{plan ? t.roundCount(plan.rounds) : `${settings.tempo} BPM`}</strong><small>{plan ? `${settings.warmupEnabled ? `${t.warmup} ${formatTime(settings.warmupSeconds)} · ` : ''}${t.workShort} ${formatTime(plan.workSeconds)} · ${t.recoveryShort} ${formatTime(plan.recoverySeconds)}${settings.cooldownEnabled ? ` · ${t.cooldown} ${formatTime(settings.cooldownSeconds)}` : ''}` : t.groupSummary(settings.beatGroup)}</small></div>
        </div>
        {estimatedCalories !== null && <div className="complete-calories"><div><span>{t.calories}</span><strong>{t.kcal(estimatedCalories)}</strong></div><small><span>{t.calorieBasis(t.activities[settings.calorieActivity!])}</span><span>{t.calorieVariation} <a href="https://pacompendium.com/adult-compendium/" target="_blank" rel="noreferrer">{t.metSource}</a></span></small></div>}
        {estimatedCalories === null && <p className="complete-calorie-unavailable">{t.calorieUnavailable(calorieMissingReasons.join(' · ') || t.calorieCheck)}</p>}
      </div>
      <div className="complete-actions"><Button display="block" onClick={() => void start(true)}>{t.restart}</Button><Button display="block" variant="weak" onClick={reset}>{t.back}</Button></div>
    </section>}
  </div>;
}
