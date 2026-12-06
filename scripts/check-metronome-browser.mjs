import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { withChrome, delay } from './browser-cdp.mjs';

await withChrome(async ({ send, evaluate, waitFor }) => {
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    const toss = location.port === '5182';
    window.settingsKey = toss ? 'mini-apps.workout-metronome.toss.settings.v1' : 'mini-apps.workout-metronome.settings.v1';
    window.runtimeKey = toss ? 'mini-apps.workout-metronome.toss.runtime.v1' : 'mini-apps.workout-metronome.runtime.v1';
    if (!localStorage.getItem(window.settingsKey)) localStorage.setItem(window.settingsKey, JSON.stringify({tempo:123,durationSeconds:600,beatSound:'wood',calorieActivity:'walking',weightKg:70,soundEnabled:true,countInEnabled:true}));
    window.clockOffset = 0;
    const now = Date.now;
    Date.now = () => now() + window.clockOffset;
  ` });
  const click = async (label) => {
    await evaluate(`(() => {
      const button = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(label)});
      if (!button || button.disabled) throw Error('Button unavailable: ' + ${JSON.stringify(label)});
      button.click();
    })()`);
  };
  const attachPlatformMocks = async (toss) => evaluate(`(async () => {
    const { platform } = await import('/src/platform.ts');
    window.platform = platform;
    window.counts = {location:0,cleanup:0,weather:0,audio:0,wake:0,release:0,haptic:0,adLoad:0,adShow:0};
    if (${!toss} && platform.completionAd) throw Error('PWA must not have ads');
    platform.subscribeLocation = (update) => {
      window.counts.location++; update({speedKmh:7.2,latitude:37.12345,longitude:127.12345});
      return () => window.counts.cleanup++;
    };
    platform.loadWeather = async () => { window.counts.weather++; return {temperatureC:12,condition:'맑음'}; };
    platform.haptic = async () => { window.counts.haptic++; };
    platform.requestWakeLock = async () => {
      window.counts.wake++;
      const lock = new EventTarget(); lock.release = async () => { window.counts.release++; lock.dispatchEvent(new Event('release')); };
      return lock;
    };
    const create = platform.createAudioContext;
    platform.createAudioContext = () => {
      window.counts.audio++;
      const context = create();
      const close = context.close.bind(context);
      context.close = () => {
        const result = close();
        // Model a slow native teardown; the next resume must not wait for it.
        window.audioClosePending = true;
        return result.then(() => new Promise(resolve => setTimeout(() => {
          window.audioClosePending = false; resolve();
        }, 500)));
      };
      const resume = context.resume.bind(context);
      context.resume = () => {
        window.resumedDuringClose = !!window.audioClosePending;
        return resume();
      };
      return context;
    };
    if (${toss}) platform.completionAd = {
      preload: onLoaded => { window.counts.adLoad++; onLoaded(); return () => {}; },
      show: () => { window.counts.adShow++; return () => {}; },
    };
  })()`);

  for (const [port, toss] of [[5181, false], [5182, true]]) {
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
    await waitFor(`!!document.querySelector('.home-scroll')`);
    await attachPlatformMocks(toss);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem(settingsKey)).tempo`), 123);
    assert.equal(await evaluate(`document.querySelector('input[aria-label="템포"]').value`), '123');
    assert.equal(await evaluate(`counts.location + counts.weather`), 0);
    await click('실외');
    await evaluate(`document.querySelectorAll('details').forEach(d => d.open = true)`);
    await click('짧은 반복');
    await waitFor(`document.body.textContent.includes('워밍업 사용')`);
    assert.ok(await evaluate(`document.body.textContent.includes('워밍업 사용') && document.body.textContent.includes('쿨다운 사용') && document.body.textContent.includes('몸무게')`));
    await click('사용 안 함');
    await evaluate(`document.querySelector('.help-trigger').click()`);
    await waitFor(`!!document.querySelector('.help-panel')`);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
    await waitFor(`!document.querySelector('.help-panel')`);
    await mkdir('node_modules/.cache', { recursive: true });
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(`node_modules/.cache/metronome-${toss ? 'toss' : 'pwa'}.png`, Buffer.from(shot.data, 'base64'));
    await click('운동 시작');
    await waitFor(`!!document.querySelector('.workout-content') && document.querySelector('.beat-state').textContent.includes('시작까지')`);
    assert.equal(await evaluate(`counts.weather`), 0, 'Weather requires explicit consent');
    await waitFor(`document.querySelector('.beat-state').textContent.includes('박자')`);
    if (!toss) assert.equal(await evaluate(`navigator.mediaSession.playbackState`), 'playing');
    assert.equal(await evaluate(`document.querySelector('.readout strong').textContent`), '123');
    await click('날씨 조회');
    await waitFor(`document.querySelector('.stage').textContent.includes('12°')`);
    await click('일시정지');
    await waitFor(`document.querySelector('.beat-state').textContent.includes('일시정지') && counts.release > 0`);
    if (!toss) assert.equal(await evaluate(`navigator.mediaSession.playbackState`), 'none');
    assert.equal(await evaluate(`counts.adShow`), 0);
    await click('설정');
    await waitFor(`!!document.querySelector('.home-scroll') && counts.cleanup === 1`);
    await evaluate(`document.querySelectorAll('details').forEach(d => d.open = true)`);
    await evaluate(`(() => { const select = [...document.querySelectorAll('select')].find(s => s.querySelector('option[value="beep"]')); select.value = 'beep'; select.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    const audioBeforeResume = await evaluate(`counts.audio`);
    await click('운동 이어하기');
    await waitFor(`document.querySelector('.beat-state')?.textContent.includes('박자')`);
    assert.equal(await evaluate(`counts.audio`), audioBeforeResume + 1, 'Settings resume replaces the previous output session');
    assert.equal(await evaluate(`window.resumedDuringClose`), true, 'Resume runs before asynchronous close completes');
    await evaluate(`window.clockOffset = 700000`);
    await waitFor(`!!document.querySelector('.complete-content')`);
    assert.ok(await evaluate(`document.querySelector('.complete-calories').textContent.includes('kcal')`));
    assert.equal(await evaluate(`counts.adShow`), toss ? 1 : 0);
    assert.equal(await evaluate(`localStorage.getItem(runtimeKey)`), null);
    await click('같은 설정으로 다시');
    await waitFor(`document.querySelector('.beat-state')?.textContent.includes('시작까지')`);
    assert.ok(await evaluate(`counts.audio >= 2`), 'Fresh session creates a new audio context');
    await click('초기화');
    await waitFor(`!!document.querySelector('.home-scroll')`);
    assert.equal(await evaluate(`counts.adShow`), toss ? 1 : 0, 'Reset does not show ads');
    // Verify legacy Toss runtime format is restored as paused rather than auto-playing.
    await evaluate(`localStorage.setItem(runtimeKey, JSON.stringify({total:600,remaining:222,endAt:null,started:true}))`);
    await send('Page.reload');
    await waitFor(`document.querySelector('.beat-state')?.textContent.includes('일시정지')`);
    assert.ok(await evaluate(`document.querySelector('.remaining').textContent.includes('03:42')`));
    await click('초기화');
    await waitFor(`!!document.querySelector('.home-scroll')`);
    await evaluate(`document.querySelectorAll('details').forEach(d => d.open = true)`);
    await click('짧은 반복');
    await waitFor(`document.body.textContent.includes('총 30:00')`);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem(settingsKey)).intervalMode`), 'short');
    await attachPlatformMocks(toss);
    await click('운동 시작');
    await waitFor(`document.querySelector('.beat-state')?.textContent.includes('박자')`);
    assert.ok(await evaluate(`document.querySelector('.segment').textContent.includes('워밍업')`));
    await evaluate(`window.clockOffset += 301000`);
    await waitFor(`document.querySelector('.segment')?.textContent.includes('빠른 구간')`);
    assert.equal(await evaluate(`document.querySelector('.readout strong').textContent`), '180');
    await evaluate(`window.clockOffset += 1200000`);
    await waitFor(`document.querySelector('.segment')?.textContent.includes('쿨다운')`);
    assert.equal(await evaluate(`document.querySelector('.readout strong').textContent`), '100');
    await click('초기화');
    await waitFor(`!!document.querySelector('.home-scroll')`);
    assert.equal(await evaluate(`counts.adShow`), 0, 'Resetting an interval is not normal completion');
    console.log(`${toss ? 'Toss React 18/TDS' : 'PWA React 19'}: settings, warmup/cooldown, count-in/audio, weather consent, pause/resume, completion/calories, restart, runtime restore${toss ? ', completion-only ad' : ', no Toss ads'} passed`);
  }
});
