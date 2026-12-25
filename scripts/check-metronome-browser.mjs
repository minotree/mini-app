import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { withChrome, delay } from './browser-cdp.mjs';

const diagnostics = new Set();
const openedWindows = [];
let currentPage = '';
await withChrome(async ({ send, evaluate, waitFor }) => {
  await Promise.all([send('Log.enable'), send('Audits.enable')]);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    const toss = location.port === '5182';
    const systemLanguage = new URLSearchParams(location.search).get('language') ?? 'ko-KR';
    Object.defineProperty(navigator, 'language', { value: systemLanguage });
    const scope = toss ? 'toss.' : location.port === '5184' ? 'mobile.' : '';
    window.settingsKey = 'mini-apps.workout-metronome.' + scope + 'settings.v1';
    window.runtimeKey = 'mini-apps.workout-metronome.' + scope + 'runtime.v1';
    if (!localStorage.getItem(window.settingsKey)) localStorage.setItem(window.settingsKey, JSON.stringify({environment:'outdoor',tempo:123,durationSeconds:600,beatSound:'wood',calorieActivity:'outdoorCycling',weightKg:70,soundEnabled:true,countInEnabled:true,vibrationEnabled:true}));
    if (!toss) {
      window.vibrationCalls = 0;
      Object.defineProperty(navigator, 'vibrate', { value: () => {
        window.vibrationCalls++;
        return true;
      } });
      window.outdoorCalls = {location:0,weather:0};
      Object.defineProperty(navigator, 'geolocation', {
        get() { window.outdoorCalls.location++; throw Error('Unexpected location access'); },
      });
      const fetch = window.fetch.bind(window);
      window.fetch = (input, ...options) => {
        if (String(input?.url ?? input).includes('api.met.no')) {
          window.outdoorCalls.weather++; throw Error('Unexpected weather request');
        }
        return fetch(input, ...options);
      };
    }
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
  const openAllDetails = async () => {
    await evaluate(`document.querySelectorAll('details').forEach(details => { details.open = true; })`);
    await waitFor(`[...document.querySelectorAll('.settings-disclosure-content')]
      .every(content => content.getClientRects().length > 0)`);
  };
  const pressKey = async (key, code, windowsVirtualKeyCode) => {
    const params = { key, code, windowsVirtualKeyCode };
    const text = key === 'Enter' ? '\r' : key === ' ' ? ' ' : '';
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...params, text });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...params });
  };
  const attachPlatformMocks = async (toss) => evaluate(`(async () => {
    const platformModule = performance.getEntriesByType('resource').find(entry => new URL(entry.name).pathname === '/src/platform.ts');
    if (!platformModule) throw Error('Platform module was not loaded');
    const { platform } = await import(platformModule.name);
    window.platform = platform;
    window.counts = {location:0,cleanup:0,weather:0,audio:0,wake:0,release:0,haptic:0,adLoad:0,adShow:0};
    if (${toss}) {
      if (!platform.subscribeLocation || !platform.loadWeather) throw Error('Toss outdoor features missing');
      if (typeof platform.haptic !== 'function') throw Error('Toss haptics adapter missing');
      platform.haptic = async () => { window.counts.haptic++; };
      platform.subscribeLocation = (update) => {
        window.counts.location++; update({speedKmh:7.2,latitude:37.12345,longitude:127.12345});
        return () => window.counts.cleanup++;
      };
      platform.loadWeather = async () => { window.counts.weather++; return {temperatureC:12,condition:'맑음'}; };
    } else if (platform.subscribeLocation || platform.loadWeather || platform.completionAd || platform.haptic) {
      throw Error('Unexpected outdoor, ad or haptics adapter');
    }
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

  for (const [port, name, toss] of [[5181, 'pwa', false], [5182, 'toss', true], [5184, 'android', false]]) {
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
    await waitFor(`!!document.querySelector('.home-scroll')`);
    assert.equal(await evaluate(`document.querySelector('.home-scroll .playback-notice h2')?.textContent`), '재생 안내');
    await attachPlatformMocks(toss);
    assert.equal(await evaluate(`document.querySelector('#metronome-vibrationEnabled')?.checked ?? null`), toss ? true : null);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem(settingsKey)).vibrationEnabled`), true);
    assert.equal(await evaluate(`!!document.querySelector('.language-setting')`), !toss);
    assert.equal(await evaluate(`document.querySelectorAll('.privacy-policy a').length`), toss ? 0 : 1);
    assert.equal(await evaluate(`document.querySelector('.weight-unit-setting select')?.value ?? null`), toss ? null : 'kg');
    assert.equal(await evaluate(`document.querySelector('.calorie-settings input').nextElementSibling.textContent`), 'kg');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem(settingsKey)).tempo`), 123);
    assert.equal(await evaluate(`document.querySelector('input[aria-label="템포"]').value`), '123');
    assert.equal(await evaluate(`counts.location + counts.weather`), 0);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem(settingsKey)).environment`), 'outdoor');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem(settingsKey)).calorieActivity`), 'outdoorCycling');
    assert.equal(await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === '실외')`), toss);
    if (toss) await click('실외');
    // Model an engine that discards :has() rules and display: contents declarations.
    await evaluate(`(() => {
      const sharedStyles = [...document.styleSheets].find(sheet =>
        [...sheet.cssRules].some(rule => rule.selectorText === '.settings-disclosure-content'));
      if (!sharedStyles) throw Error('Shared disclosure stylesheet missing');
      for (let index = sharedStyles.cssRules.length - 1; index >= 0; index--) {
        const rule = sharedStyles.cssRules[index];
        if (rule.selectorText?.includes(':has(')) sharedStyles.deleteRule(index);
        else if (rule.style?.display === 'contents') rule.style.removeProperty('display');
      }
    })()`);
    for (const index of [0, 1]) {
      const heading = `document.querySelectorAll('.settings-disclosure')[${index}]`;
      const summary = `${heading}.querySelector('summary')`;
      const content = `document.getElementById(${summary}.getAttribute('aria-controls'))`;
      const expanded = `${heading}.querySelector('details').open`;
      const visible = `${content}.getClientRects().length > 0`;
      assert.equal(await evaluate(visible), false);
      await evaluate(`${heading}.querySelector('.help-trigger').click()`);
      await waitFor(`!!document.querySelector('.help-panel')`);
      assert.equal(await evaluate(expanded), false);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
      await waitFor(`!document.querySelector('.help-panel')`);
      await evaluate(`${summary}.focus()`);
      assert.ok(await evaluate(`document.activeElement === ${summary}`));
      await pressKey('Enter', 'Enter', 13);
      await waitFor(expanded);
      await waitFor(visible);
      await evaluate(`${content}.querySelector('button, select').focus()`);
      assert.ok(await evaluate(`${content}.contains(document.activeElement)`));
      await evaluate(`${heading}.querySelector('.help-trigger').click()`);
      await waitFor(`!!document.querySelector('.help-panel')`);
      assert.ok(await evaluate(`${expanded} && ${visible}`));
      await pressKey('Escape', 'Escape', 27);
      await waitFor(`!document.querySelector('.help-panel')`);
      await evaluate(`${summary}.focus()`);
      await pressKey(' ', 'Space', 32);
      await waitFor(`!${expanded} && !(${visible})`);
    }
    await openAllDetails();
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
    await writeFile(`node_modules/.cache/metronome-${name}.png`, Buffer.from(shot.data, 'base64'));
    await click('운동 시작');
    await waitFor(`!!document.querySelector('.workout-content') && document.querySelector('.beat-state').textContent.includes('시작까지')`);
    assert.equal(await evaluate(`!!document.querySelector('.screen-lock-status') && !document.querySelector('.playback-notice, .background-note')`), true);
    assert.ok(await evaluate(`(() => {
      const centerOf = (element) => {
        const { left, width } = element.getBoundingClientRect();
        return left + width / 2;
      };
      const statusCenter = centerOf(document.querySelector('.screen-lock-status'));
      return [...document.querySelectorAll('.action-help > button:first-child')]
        .every(button => Math.abs(centerOf(button) - statusCenter) < 1);
    })()`), 'Wake lock status and workout buttons should share a centerline');
    if (!toss) {
      const gaps = await evaluate(`(() => {
        const workout = document.querySelector('.workout-content');
        const bounds = workout.getBoundingClientRect();
        return [
          workout.firstElementChild.getBoundingClientRect().top - bounds.top,
          bounds.bottom - workout.lastElementChild.getBoundingClientRect().bottom,
        ];
      })()`);
      assert.ok(Math.abs(gaps[0] - gaps[1]) < 2, `Expected balanced workout spacing, got ${gaps}`);
    }
    assert.equal(await evaluate(`counts.weather`), 0, 'Weather requires explicit consent');
    await waitFor(`document.querySelector('.beat-state').textContent.includes('박자')`);
    if (toss) await waitFor(`counts.haptic > 0`);
    else assert.equal(await evaluate(`window.vibrationCalls`), 0);
    if (!toss) assert.equal(await evaluate(`navigator.mediaSession.playbackState`), 'playing');
    assert.equal(await evaluate(`document.querySelector('.readout strong').textContent`), '123');
    if (toss) {
      await click('날씨 조회');
      await waitFor(`document.querySelector('.stage').textContent.includes('12°')`);
      assert.equal(await evaluate(`counts.location`), 1);
      assert.equal(await evaluate(`document.querySelector('.side-metric strong')?.textContent`), '7.2');
    } else {
      assert.equal(await evaluate(`!!document.querySelector('.outdoor-info,.side-metric')`), false);
    }
    await click('일시정지');
    await waitFor(`document.querySelector('.beat-state').textContent.includes('일시정지') && counts.release > 0`);
    if (!toss) assert.equal(await evaluate(`navigator.mediaSession.playbackState`), 'none');
    assert.equal(await evaluate(`counts.adShow`), 0);
    await click('설정');
    await waitFor(`!!document.querySelector('.home-scroll') && counts.cleanup === ${toss ? 1 : 0}`);
    await openAllDetails();
    await evaluate(`(() => { const select = [...document.querySelectorAll('select')].find(s => s.querySelector('option[value="beep"]')); select.value = 'beep'; select.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    const audioBeforeResume = await evaluate(`counts.audio`);
    await click('운동 이어하기');
    await waitFor(`document.querySelector('.beat-state')?.textContent.includes('박자')`);
    assert.equal(await evaluate(`counts.audio`), audioBeforeResume + 1, 'Settings resume replaces the previous output session');
    assert.equal(await evaluate(`window.resumedDuringClose`), true, 'Resume runs before asynchronous close completes');
    await evaluate(`window.clockOffset = 700000`);
    await waitFor(`!!document.querySelector('.complete-content')`);
    assert.ok(await evaluate(`document.querySelector('.complete-calories').textContent.includes('kcal')`));
    assert.equal(await evaluate(`document.querySelector('.complete-detail-card strong').textContent`), '실외 자전거');
    assert.equal(await evaluate(`document.querySelector('.complete-detail-card').querySelector('small')?.textContent ?? null`), toss ? '실외 운동' : null);
    assert.equal(await evaluate(`counts.adShow`), toss ? 1 : 0);
    assert.equal(await evaluate(`localStorage.getItem(runtimeKey)`), null);
    await click('같은 설정으로 다시');
    await waitFor(`document.querySelector('.beat-state')?.textContent.includes('시작까지')`);
    assert.ok(await evaluate(`counts.audio >= 2`), 'Fresh session creates a new audio context');
    await click('초기화');
    await waitFor(`!!document.querySelector('.home-scroll')`);
    assert.equal(await evaluate(`counts.adShow`), toss ? 1 : 0, 'Reset does not show ads');
    if (!toss) assert.deepEqual(await evaluate('outdoorCalls'), { location: 0, weather: 0 });
    // Verify legacy runtime format is restored as paused rather than auto-playing.
    await evaluate(`localStorage.setItem(runtimeKey, JSON.stringify({total:600,remaining:222,endAt:null,started:true}))`);
    await send('Page.reload');
    await waitFor(`document.querySelector('.beat-state')?.textContent.includes('일시정지')`);
    assert.ok(await evaluate(`document.querySelector('.remaining').textContent.includes('03:42')`));
    await click('초기화');
    await waitFor(`!!document.querySelector('.home-scroll')`);
    await openAllDetails();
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
    if (!toss) assert.deepEqual(await evaluate('outdoorCalls'), { location: 0, weather: 0 });
    console.log(`${name}: settings, warmup/cooldown, count-in/audio, pause/resume, completion/calories, restart, runtime restore${toss ? ', GPS, weather consent, completion-only ad' : ', zero location/weather calls'} passed`);
  }

  const chooseOption = (selector, choice) => evaluate(`(() => {
    const select = document.querySelector(${JSON.stringify(selector)});
    select.value = ${JSON.stringify(choice)};
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  const chooseLanguage = (choice) => chooseOption('.language-setting select', choice);
  const chooseWeightUnit = (choice) => chooseOption('.weight-unit-setting select', choice);
  const enterWeight = (value) => evaluate(`(() => {
    const input = document.querySelector('.calorie-settings input');
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(value)});
    input.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  const weightInput = "document.querySelector('.calorie-settings input')";
  const expectWeightDisplay = (value) => waitFor(`${weightInput}.value === ${JSON.stringify(value)}`);
  const blurWeight = () => evaluate(`${weightInput}.blur()`);
  const savedWeight = () => evaluate(`JSON.parse(localStorage.getItem(settingsKey)).weightKg`);
  const noHorizontalOverflow = () => evaluate(`[...document.querySelectorAll(
    '.home-scroll,.field,.interval-grid label,.complete-content,.complete-calories,.action-help,.bottom-action,.playback-notice'
  )].filter(el => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1).map(el => el.className)`);
  await send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
  for (const port of [5181, 5184]) {
    const policyUrl = (locale) => `https://mnuappstudio.com${locale === 'en' ? '/en' : ''}/privacy/beat/${port === 5184 ? 'android' : 'web'}/`;
    const policyHref = () => evaluate("document.querySelector('.privacy-policy a').href");
    for (const [systemLanguage, locale, name] of [
      ['ko-KR', 'ko', '모두의 비트'], ['en-US', 'en', 'Modu Beat'], ['ja-JP', 'en', 'Modu Beat'],
    ]) {
      await send('Page.navigate', { url: `http://127.0.0.1:${port}/?language=${systemLanguage}` });
      await waitFor(`document.querySelector('.language-setting select')?.value === 'system' && document.documentElement.lang === '${locale}'`);
      assert.equal(await evaluate('document.title'), name);
      assert.equal(await evaluate(`document.querySelector('.app-title strong').textContent`), name);
      assert.equal(await evaluate(`document.querySelector('.playback-notice p')?.textContent`), locale === 'ko'
        ? '화면을 잠그거나 다른 앱으로 전환하면 비트가 멈출 수 있어요.'
        : 'The beat may stop when you lock your screen or switch apps.');
      assert.equal(await policyHref(), policyUrl(locale));
      if (systemLanguage !== 'ja-JP') {
        await openAllDetails();
        for (const scheme of ['light', 'dark']) {
          await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
          assert.equal(await evaluate(`getComputedStyle(document.documentElement).colorScheme`), 'dark');
          assert.ok(await evaluate(`[...document.querySelectorAll('.settings-disclosure-content')]
            .every(content => content.getBoundingClientRect().height > 0 && content.scrollWidth <= content.clientWidth + 1)`));
        }
        await send('Emulation.setEmulatedMedia', { features: [] });
      }
    }
    await openAllDetails();
    const originalWeight = await savedWeight();
    assert.equal(originalWeight, 70);
    await expectWeightDisplay('70');
    await enterWeight('70.123456');
    await expectWeightDisplay('70.123456');
    await blurWeight();
    await expectWeightDisplay('70.1');
    assert.equal(await savedWeight(), 70.123456);
    for (const unit of ['lb', 'kg', 'lb', 'kg', 'lb']) {
      await chooseWeightUnit(unit);
      await expectWeightDisplay(unit === 'lb' ? '154.6' : '70.1');
      assert.equal(await savedWeight(), 70.123456);
    }
    await enterWeight('100.0');
    await blurWeight();
    await expectWeightDisplay('100');
    assert.equal(await savedWeight(), 45.359237);
    await chooseWeightUnit('kg');
    await expectWeightDisplay('45.4');
    await evaluate(`${weightInput}.focus()`);
    await blurWeight();
    assert.equal(await savedWeight(), 45.359237);
    await chooseWeightUnit('lb');
    await expectWeightDisplay('100');
    assert.equal(await savedWeight(), 45.359237);
    await enterWeight('');
    await blurWeight();
    await expectWeightDisplay('');
    assert.equal(await savedWeight(), null);
    assert.equal(await evaluate(`${weightInput}.placeholder`), '44.10–661.38');
    for (const [input, expected] of [['44.09', null], ['661.39', null], ['44.10', 20.003423517], ['661.38', 299.9969216706], ['150.65', 68.3336905405]]) {
      await enterWeight(input);
      const actual = await savedWeight();
      if (expected === null) assert.equal(actual, null);
      else assert.ok(actual !== null && Math.abs(actual - expected) < 1e-8, `${input}: ${actual}`);
    }
    await blurWeight();
    await expectWeightDisplay('150.7');
    assert.equal(await evaluate(`document.querySelector('.language-setting select').value`), 'system');
    assert.ok(await evaluate(`document.body.textContent.includes('Add warm-up') && document.body.textContent.includes('Add cool-down') && document.body.textContent.includes('Calorie estimate settings')`));
    assert.deepEqual(await noHorizontalOverflow(), []);
    await evaluate(`document.querySelector('.help-trigger').click()`);
    await waitFor(`document.querySelector('.help-panel')?.textContent.includes('Beats per minute')`);
    await click('Close');
    await click('Start workout');
    await waitFor(`document.querySelector('.segment')?.textContent.includes('Warm-up') && document.querySelector('.beat-state')?.textContent.includes('Beat')`);
    assert.deepEqual(await noHorizontalOverflow(), []);
    await click('Settings');
    await waitFor(`!!document.querySelector('.resume-note')`);
    const saved = await evaluate(`[localStorage.getItem(settingsKey), localStorage.getItem(runtimeKey)]`);
    const expectedEnglishPolicyUrl = policyUrl('en');
    await evaluate(`document.querySelector('.privacy-policy a').click()`);
    for (let attempt = 0; !openedWindows.includes(expectedEnglishPolicyUrl) && attempt < 20; attempt++) await delay(50);
    assert.ok(openedWindows.includes(expectedEnglishPolicyUrl));
    assert.deepEqual(await evaluate(`[localStorage.getItem(settingsKey), localStorage.getItem(runtimeKey)]`), saved);
    await chooseLanguage('ko');
    await waitFor(`document.documentElement.lang === 'ko'`);
    assert.equal(await policyHref(), policyUrl('ko'));
    await evaluate(`document.querySelector('.calorie-settings details').open = true`);
    await waitFor(`document.querySelector('#metronome-calorie-settings').getClientRects().length > 0`);
    assert.equal(await evaluate(`document.querySelector('.weight-unit-setting select').value`), 'lb');
    assert.ok(await evaluate(`document.querySelector('.weight-unit-setting').textContent.includes('몸무게 단위')`));
    await expectWeightDisplay('150.7');
    assert.deepEqual(await noHorizontalOverflow(), []);
    assert.deepEqual(await evaluate(`[localStorage.getItem(settingsKey), localStorage.getItem(runtimeKey)]`), saved);
    await send('Page.reload');
    await waitFor(`document.documentElement.lang === 'ko' && !!document.querySelector('.workout-content')`);
    assert.deepEqual(await evaluate(`[localStorage.getItem(settingsKey), localStorage.getItem(runtimeKey)]`), saved);
    await click('설정');
    await waitFor(`document.querySelector('.language-setting select')?.value === 'ko'`);
    assert.equal(await policyHref(), policyUrl('ko'));
    assert.equal(await evaluate(`document.querySelector('.weight-unit-setting select').value`), 'lb');
    await expectWeightDisplay('150.7');
    await chooseLanguage('en');
    await waitFor(`document.documentElement.lang === 'en'`);
    assert.equal(await policyHref(), policyUrl('en'));
    await click('Resume workout');
    await waitFor(`document.querySelector('.beat-state')?.textContent.includes('Beat')`);
    assert.equal(await evaluate(`!!document.querySelector('.screen-lock-status') && !document.querySelector('.playback-notice, .background-note')`), true);
    await evaluate(`window.clockOffset = 3600000`);
    await waitFor(`document.querySelector('.complete-calories')?.textContent.includes('kcal')`);
    // With the short interval plan, the rounded 150.7 lb would yield 211 kcal.
    assert.equal(await evaluate(`document.querySelector('.complete-calories strong').textContent`), 'About 210 kcal');
    assert.ok(await evaluate(`document.body.textContent.includes('Workout complete') && document.body.textContent.includes('Outdoor cycling')`));
    assert.deepEqual(await noHorizontalOverflow(), []);
    await click('Back to settings');
    await waitFor(`document.querySelector('.language-setting select')?.value === 'en'`);
    await chooseLanguage('system');
    assert.equal(await evaluate(`localStorage.getItem(settingsKey + '.language')`), 'system');
    console.log(`${port}: independent language/weight preferences, weight limits and precision, workout recovery and 320px Korean/English layout passed`);

    for (const [locale, label] of [['ko', '개인정보처리방침'], ['en', 'Privacy Policy']]) {
      await chooseLanguage(locale);
      await waitFor(`document.documentElement.lang === '${locale}'`);
      for (const width of [320, 375, 390, 440]) {
        await send('Emulation.setDeviceMetricsOverride', { width, height: 640, deviceScaleFactor: 1, mobile: true });
        const link = await evaluate(`(() => {
          const language = document.querySelector('.language-setting');
          const link = language.nextElementSibling.querySelector('a');
          const button = document.querySelector('.bottom-action button');
          const startY = button.getBoundingClientRect().top;
          const rect = link.getBoundingClientRect();
          language.querySelector('select').focus();
          return { href: link.href, label: link.textContent, width: rect.width, height: rect.height,
            center: (rect.left + rect.right) / 2, target: link.target, startY };
        })()`);
        assert.equal(link.href, policyUrl(locale));
        assert.equal(link.label, label);
        assert.equal(link.target, '_blank');
        assert.ok(link.width >= 44 && link.height >= 44);
        assert.ok(Math.abs(link.center - width / 2) <= 1);
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        assert.ok(await evaluate(`document.activeElement.matches('.privacy-policy a:focus-visible')
          && getComputedStyle(document.activeElement).outlineStyle === 'solid'`));
        assert.equal(await evaluate(`document.querySelector('.bottom-action button').getBoundingClientRect().top`), link.startY);
        assert.deepEqual(await noHorizontalOverflow(), []);
      }
    }
    const previousTimeOrigin = await evaluate('performance.timeOrigin');
    await send('Page.reload');
    await waitFor(`performance.timeOrigin !== ${previousTimeOrigin}
      && document.querySelector('.language-setting select')?.value === 'en' && document.documentElement.lang === 'en'`);
    assert.equal(await policyHref(), policyUrl('en'));
    await send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
    console.log(`${port}: localized privacy link, keyboard focus, 44px target and pinned start at 320/375/390/440px passed`);
  }

  await send('Page.navigate', { url: 'http://127.0.0.1:4181/?language=ko-KR' });
  await waitFor(`document.querySelector('link[rel="manifest"]')?.getAttribute('href') === '/manifest-ko.webmanifest'`);
  const manifests = await evaluate(`Promise.all(['/manifest-ko.webmanifest', '/manifest.webmanifest'].map(async path => (await fetch(path)).json()))`);
  assert.deepEqual(manifests.map(({lang, name}) => [lang, name]), [['ko', '모두의 비트'], ['en', 'Modu Beat']]);
  assert.deepEqual(manifests.map(({id, scope, start_url}) => [id, scope, start_url]), [['/', '/', '/'], ['/', '/', '/']]);
  await waitFor(`!!navigator.serviceWorker.controller`);
  assert.deepEqual((await send('Page.getInstallabilityErrors')).installabilityErrors, []);
  await chooseLanguage('en');
  await waitFor(`document.querySelector('link[rel="manifest"]')?.getAttribute('href') === '/manifest.webmanifest'`);
  assert.deepEqual((await send('Page.getInstallabilityErrors')).installabilityErrors, []);
  assert.ok(await evaluate(`caches.match('/manifest-ko.webmanifest', {ignoreSearch:true}).then(Boolean)`));
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await send('Page.navigate', { url: 'http://127.0.0.1:4181/' });
  await waitFor(`document.querySelector('.language-setting select')?.value === 'en'`);
  assert.equal(await evaluate('document.title'), 'Modu Beat');
  console.log('PWA: localized install manifests, stable identity, installability and offline startup passed');
  console.log('Chrome console warnings/errors and DevTools Issues:', [...diagnostics]);
}, (method, params) => {
  if (method === 'Page.frameNavigated' && !params.frame.parentId) currentPage = params.frame.url;
  if (method === 'Page.windowOpen') openedWindows.push(params.url);
  if (method === 'Audits.issueAdded') {
    const { code, details } = params.issue;
    diagnostics.add(`Issue: ${code} ${details.genericIssueDetails?.errorType ?? ''} (${currentPage})`);
  }
  if (method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(params.type)) {
    diagnostics.add(`Console ${params.type}: ${params.args.map(arg => arg.value ?? arg.description).join(' ')}`);
  }
  if (method === 'Log.entryAdded' && ['warning', 'error'].includes(params.entry.level)) {
    diagnostics.add(`Log ${params.entry.level}: ${params.entry.text} ${params.entry.url ?? ''}`.trim());
  }
});
