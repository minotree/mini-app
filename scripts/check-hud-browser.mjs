import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import assert from 'node:assert/strict';

// Uses installed Chrome and Node's CDP/WebSocket APIs; no browser dependency download.
const profile = await mkdtemp(join(tmpdir(), 'mini-apps-hud-'));
const chrome = spawn(process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9333',
    `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let socket;
try {
  let targets;
  for (let i = 0; i < 100; i++) {
    try { targets = await (await fetch('http://127.0.0.1:9333/json')).json(); break; }
    catch { await delay(100); }
  }
  assert.ok(targets, 'Chrome debugging endpoint');
  socket = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
    const handler = pending.get(message.id);
    if (handler) { pending.delete(message.id); message.error ? handler.reject(message.error) : handler.resolve(message.result); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const requestId = ++id;
    pending.set(requestId, { resolve, reject });
    socket.send(JSON.stringify({ id: requestId, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    assert.ok(!result.exceptionDetails, JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const waitFor = async (expression) => {
    for (let i = 0; i < 100; i++) { if (await evaluate(expression)) return; await delay(100); }
    throw new Error(`Timed out: ${expression}`);
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    localStorage.setItem('mini-apps.hud.settings.v1', JSON.stringify({color:'#00ffff',fontScale:1.2,fontWeight:700,mirror:true,rotate180:false}));
    window.nativeWatches = 0;
    if (navigator.geolocation) navigator.geolocation.watchPosition = () => { window.nativeWatches++; return 1; };
  ` });
  for (const [port, toss] of [[5173, false], [5183, true]]) {
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
    await waitFor(`!!document.querySelector('#safety-title')`);
    assert.equal(await evaluate('window.nativeWatches'), 0, 'No location request before consent');
    await evaluate(`(async () => {
      const { platform } = await import('/src/platform.ts');
      window.subscriptions = 0; window.cleanups = 0;
      window.closeCalls = 0;
      window.resumeHud = () => document.querySelector(${JSON.stringify(toss ? '.completion-actions .secondary' : '.completion-actions button')}).click();
      ${toss ? `platform.closeApp = async () => {
        window.closeCalls++;
        if (window.deferClose) await new Promise(resolve => { window.resolveClose = resolve; });
        if (window.rejectClose) throw Error('Close failed');
      };` : ''}
      window.wakeRequests = 0; window.wakeReleases = 0;
      platform.requestWakeLock = async () => {
        window.wakeRequests++;
        if (window.rejectWake) throw Error('Wake lock unavailable');
        const lock = new EventTarget();
        lock.released = false;
        lock.release = async () => {
          lock.released = true; window.wakeReleases++;
          lock.dispatchEvent(new Event('release'));
        };
        window.hudWakeLock = lock;
        return lock;
      };
      platform.subscribe = callback => {
        window.subscriptions++; window.emitPosition = callback;
        return () => { window.cleanups++; };
      };
      document.querySelector('.disclaimer button').click();
    })()`);
    await waitFor(`!!document.querySelector('.controls') && window.subscriptions === 1`);
    await waitFor(`document.body.textContent.includes('화면 유지 중') && window.wakeRequests === 1`);
    await evaluate(`window.hudWakeLock.release()`);
    await waitFor(`document.body.textContent.includes('화면 유지 해제됨')`);
    await evaluate(`document.dispatchEvent(new Event('visibilitychange'))`);
    await waitFor(`window.wakeRequests === 2 && document.body.textContent.includes('화면 유지 중')`);
    assert.equal(await evaluate(`document.querySelector('input[type=color]').value`), '#00ffff', 'Saved settings loaded');
    assert.equal(await evaluate(`document.querySelector('input[type=range]').value`), '1.2');
    await evaluate(`window.emitPosition({kind:'ready',speedKmh:36,accuracy:4})`);
    await waitFor(`document.querySelector('output')?.textContent === '36' && !document.querySelector('.controls')`);
    await evaluate(`window.emitPosition({kind:'ready',speedKmh:0,accuracy:4})`);
    await waitFor(`!!document.querySelector('.controls')`);
    // Explicit label lookup works with the finish button on both platforms.
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('반사 모드')).click()`);
    await delay(100);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('mini-apps.hud.settings.v1')).mirror`), false);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('mini-apps.hud.settings.v1')).fontScale`), 1.2);
    {
      await evaluate(`document.querySelector('input[type=range]').focus()`);
      await waitFor(`document.querySelector('main').classList.contains('preview-driving')`);
      assert.equal(await evaluate(`getComputedStyle(document.querySelector('.hud > p')).display`), 'none', 'Preview hides GPS title');
      assert.equal(await evaluate(`getComputedStyle(document.querySelector('.hud output')).transformOrigin.split(' ')[1] === getComputedStyle(document.querySelector('.hud output')).height`), true, 'Speed grows upward from its bottom edge');
      await evaluate(`document.querySelector('input[type=range]').blur()`);
      await waitFor(`!document.querySelector('main').classList.contains('preview-driving')`);
      await evaluate(`document.querySelector('button.finish').click()`);
      await waitFor(`!!document.querySelector('#completion-title') && window.cleanups === 1`);
      await waitFor(`window.wakeReleases === 2`);
      if (toss) {
        assert.equal(await evaluate(`document.querySelector('.completion-actions button').textContent`), '종료하기');
        assert.equal(await evaluate(`document.querySelector('.completion-actions .secondary').textContent`), '계속 이용하기');
        await evaluate(`window.deferClose = true; document.querySelector('.completion-actions button').click(); document.querySelector('.completion-actions button').click()`);
        await waitFor(`window.closeCalls === 1 && !!window.resolveClose`);
        assert.equal(await evaluate(`document.querySelector('.completion-actions .secondary').disabled`), true);
        assert.equal(await evaluate(`window.subscriptions - window.cleanups`), 0, 'No location while closing');
        await evaluate(`window.resolveClose(); window.deferClose = false`);
        await waitFor(`!document.querySelector('.completion-actions button').disabled`);
        await evaluate(`window.rejectClose = true; document.querySelector('.completion-actions button').click()`);
        await waitFor(`!!document.querySelector('.completion [role=alert]')`);
        assert.equal(await evaluate(`window.subscriptions`), 1, 'Close failure does not restart location');
        assert.equal(await evaluate(`window.wakeRequests`), 2, 'Close failure does not restart wake lock');
      } else {
        assert.equal(await evaluate(`document.querySelector('.completion-actions button').textContent`), '같은 설정으로 다시 시작');
        assert.equal(await evaluate(`document.querySelector('.completion-actions .secondary').textContent`), '안전 안내 다시 보기');
      }
      await evaluate(`window.emitPosition({kind:'ready',speedKmh:90,accuracy:4})`);
      assert.equal(await evaluate(`!!document.querySelector('#completion-title')`), true);
      await evaluate(`window.resumeHud(); window.resumeHud()`);
      await waitFor(`window.subscriptions === 2 && !!document.querySelector('.controls')`);
      await waitFor(`window.wakeRequests === 3 && document.body.textContent.includes('화면 유지 중')`);
      assert.equal(await evaluate(`window.subscriptions - window.cleanups`), 1, 'Exactly one active subscription after resume');
      assert.equal(await evaluate(`document.querySelector('input[type=range]').value`), '1.2', 'Resume preserves settings');
      await evaluate(`document.querySelector('button.finish').click()`);
      await waitFor(`!!document.querySelector('#completion-title')`);
      await evaluate(`window.rejectWake = true; window.resumeHud()`);
      await waitFor(`document.body.textContent.includes('화면 유지 불가')`);
      await evaluate(`document.querySelector('button.finish').click()`);
      await waitFor(`!!document.querySelector('#completion-title')`);
      await evaluate(`(async () => {
        const { platform } = await import('/src/platform.ts');
        platform.requestWakeLock = () => new Promise(resolve => { window.resolveWake = resolve; });
        window.resumeHud();
      })()`);
      await waitFor(`!!window.resolveWake && !!document.querySelector('button.finish')`);
      await evaluate(`document.querySelector('button.finish').click()`);
      await waitFor(`!!document.querySelector('#completion-title')`);
      const releases = await evaluate(`window.wakeReleases`);
      await evaluate(`window.hudWakeLock.released = false; window.resolveWake(window.hudWakeLock)`);
      await waitFor(`window.wakeReleases === ${releases + 1}`);
    }
    console.log(`${toss ? 'Toss React 18' : 'PWA React 19'}: consent, persisted settings, speed, safety lock, preview, cleanup, restart passed`);
  }
  assert.deepEqual(errors, [], 'No browser runtime exceptions');
} finally {
  socket?.close();
  chrome.kill();
  await new Promise((resolve) => chrome.once('exit', resolve));
  assert.equal(resolve(dirname(profile)), resolve(tmpdir()));
  assert.ok(profile.includes('mini-apps-hud-'));
  await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
