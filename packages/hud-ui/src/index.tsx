import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { DEFAULT_HUD_SETTINGS, isDriveSafetyLocked, loadHudSettings, type HudSettings, type HudPlatform, type HudWakeLock, type PositionState } from '@mini-apps/hud-core';

type View = 'safety' | 'hud' | 'complete';

export type HudAppProps = {
  platform: HudPlatform;
  locationNotice: string;
  allowFinish?: boolean;
  previewOnResize?: boolean;
  speedLabel?: string;
  waitingMessage?: string;
};

export function HudApp({ platform, locationNotice, allowFinish = false, previewOnResize = false,
  speedLabel = 'GPS SPEED', waitingMessage = 'GPS 신호를 확인하는 중입니다.' }: HudAppProps) {
  const [view, setView] = useState<View>('safety');
  const [position, setPosition] = useState<PositionState>({ kind: 'idle' });
  const [settings, setSettings] = useState<HudSettings>(() => {
    try { return loadHudSettings(platform.readSettings()); }
    catch { return DEFAULT_HUD_SETTINGS; }
  });
  const [retryKey, setRetryKey] = useState(0);
  const [previewDriving, setPreviewDriving] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [screenLock, setScreenLock] = useState('화면 유지 요청 중');
  const closingRef = useRef(false);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState(false);

  const closeApp = async () => {
    if (!platform.closeApp || closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    setCloseError(false);
    try { await platform.closeApp(); }
    catch { setCloseError(true); }
    finally { closingRef.current = false; setClosing(false); }
  };

  useEffect(() => {
    if (view !== 'hud') return;
    let active = true;
    let pending = false;
    let lock: HudWakeLock | null = null;
    const request = async () => {
      if (!active || pending || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
      pending = true;
      setScreenLock('화면 유지 요청 중');
      try {
        const next = await platform.requestWakeLock();
        if (!active || document.visibilityState !== 'visible') {
          void next.release().catch(() => {});
          return;
        }
        lock = next;
        next.addEventListener('release', () => {
          if (active && lock === next) setScreenLock('화면 유지 해제됨 · 자동 잠금될 수 있습니다');
        });
        setScreenLock(next.released ? '화면 유지 해제됨 · 자동 잠금될 수 있습니다' : '화면 유지 중');
      } catch {
        if (active) setScreenLock('화면 유지 불가 · 기기의 자동 잠금 설정을 확인하세요');
      } finally { pending = false; }
    };
    const onVisibility = () => { if (document.visibilityState === 'visible') void request(); };
    void request();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibility);
      if (lock && !lock.released) void lock.release().catch(() => {});
    };
  }, [platform, view]);

  useEffect(() => {
    try {
      platform.writeSettings(JSON.stringify(settings));
      setStorageError(false);
    } catch { setStorageError(true); }
  }, [platform, settings]);

  useEffect(() => {
    if (view !== 'hud') {
      setPosition({ kind: 'idle' });
      return;
    }
    setPosition({ kind: 'waiting' });
    let active = true;
    const unsubscribe = platform.subscribe((next) => {
      if (active) setPosition(next);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [platform, view, retryKey]);

  const speed = position.kind === 'ready' ? position.speedKmh : 0;
  const isSafetyLocked = isDriveSafetyLocked(speed);
  const speedDigits = String(speed).length;
  const displayTransform = [settings.rotate180 ? 'rotate(180deg)' : '', settings.mirror ? 'scaleX(-1)' : '']
    .filter(Boolean)
    .join(' ');

  if (view === 'safety') {
    return (
      <main className="disclaimer">
        <section aria-labelledby="safety-title">
          <p className="eyebrow">HUD · 참고용 도구</p>
          <h1 id="safety-title">안전하게 고정한 뒤 사용하세요</h1>
          <p>운전 중 앱을 조작하지 마세요. 기기는 시야, 에어백, 차량 조작을 방해하지 않도록 안전하게 고정해야 합니다.</p>
          <p>화면을 위로 두고 스마트폰의 물리적 상단이 운전자 쪽을 향하게 배치한 뒤, 정차 상태에서 전면 유리의 표시가 바르게 읽히는지 확인하세요.</p>
          <p>{locationNotice}</p>
          <button type="button" onClick={() => setView('hud')}>안내를 확인했고 시작하기</button>
        </section>
      </main>
    );
  }

  if (view === 'complete') {
    return (
      <main className="completion">
        <section aria-labelledby="completion-title">
          <p className="eyebrow">HUD 사용 종료</p>
          <h1 id="completion-title">위치 확인을 종료했습니다</h1>
          <p>GPS 위치 구독을 해제했습니다. 다시 사용할 때는 기기를 안전하게 고정하고 정차 상태에서 표시 방향을 확인하세요.</p>
          <div className="completion-actions">
            {platform.closeApp ? <>
              <button type="button" disabled={closing} onClick={() => void closeApp()}>종료하기</button>
              <button className="secondary" type="button" disabled={closing} onClick={() => { setCloseError(false); setView('hud'); }}>계속 이용하기</button>
            </> : <>
              <button type="button" onClick={() => setView('hud')}>같은 설정으로 다시 시작</button>
              <button className="secondary" type="button" onClick={() => setView('safety')}>안전 안내 다시 보기</button>
            </>}
          </div>
          {closeError && <p role="alert">앱을 종료하지 못했습니다. 다시 종료하거나 토스 상단 닫기 버튼을 이용해 주세요.</p>}
        </section>
      </main>
    );
  }

  return (
    <main className={`hud-shell${isSafetyLocked ? ' driving' : previewDriving ? ' preview-driving' : ''}`} style={{ '--hud-color': settings.color, '--hud-font-scale': settings.fontScale } as CSSProperties}>
      <section className="hud" style={{ transform: displayTransform || undefined }} aria-label="현재 주행 속도">
        <p>{speedLabel}</p>
        <output className={`digits-${Math.min(speedDigits, 3)}`} aria-live="polite" style={{ fontWeight: settings.fontWeight }}>{speed}</output>
        <span>km/h</span>
        <small role="status">{screenLock}</small>
        {position.kind === 'waiting' && <small>{waitingMessage}</small>}
        {position.kind === 'ready' && position.accuracy !== null && <small>정확도 약 ±{position.accuracy}m</small>}
        {position.kind === 'error' && <small role="alert">{position.message} <button className="retry" type="button" onClick={() => setRetryKey((value) => value + 1)}>다시 시도</button></small>}
        {isSafetyLocked && <small className="driving-status" role="status">주행 중: 설정 메뉴를 숨겼습니다.</small>}
      </section>

      {!isSafetyLocked && <section className="controls" aria-label="HUD 설정">
        <p>정차 중 화면 표시를 조절하세요.</p>
        {storageError && <p role="status">설정을 저장하지 못했습니다. 현재 화면에는 적용됩니다.</p>}
        <div>
          <label>
            표시 색상
            <input type="color" value={settings.color} onChange={(event) => setSettings((value) => ({ ...value, color: event.target.value }))} disabled={isSafetyLocked} />
          </label>
          <label>
            글자 크기
            <input type="range" min="0.75" max="1.25" step="0.05" value={settings.fontScale} onFocus={() => setPreviewDriving(previewOnResize)} onBlur={() => setPreviewDriving(false)} onChange={(event) => setSettings((value) => ({ ...value, fontScale: Number(event.target.value) }))} disabled={isSafetyLocked} />
          </label>
          <label>
            글자 두께
            <select value={settings.fontWeight} onChange={(event) => setSettings((value) => ({ ...value, fontWeight: Number(event.target.value) as HudSettings['fontWeight'] }))} disabled={isSafetyLocked}>
              <option value={400}>보통</option>
              <option value={700}>굵게</option>
              <option value={900}>매우 굵게</option>
            </select>
          </label>
          <button type="button" aria-pressed={settings.rotate180} onClick={() => setSettings((value) => ({ ...value, rotate180: !value.rotate180 }))} disabled={isSafetyLocked}>
            표시 180° {settings.rotate180 ? '끄기' : '켜기'}
          </button>
          <button type="button" aria-pressed={settings.mirror} onClick={() => setSettings((value) => ({ ...value, mirror: !value.mirror }))} disabled={isSafetyLocked}>
            반사 모드 {settings.mirror ? '끄기' : '켜기'}
          </button>
          {allowFinish && <button className="finish" type="button" onClick={() => setView('complete')}>
            HUD 사용 종료
          </button>}
        </div>
      </section>}
    </main>
  );
}
