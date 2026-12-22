import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import assert from 'node:assert/strict';

export const delay = (ms) => new Promise((done) => setTimeout(done, ms));

export async function withChrome(check, onEvent) {
  const profile = await mkdtemp(join(tmpdir(), 'mini-apps-browser-'));
  const chrome = spawn(process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0',
      `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  let socket;
  try {
    const endpoint = await new Promise((done, fail) => {
      let output = '';
      chrome.on('error', fail);
      chrome.stderr.on('data', (chunk) => {
        output += chunk;
        const match = output.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (match) done(match[1]);
      });
      chrome.once('exit', (code) => fail(new Error(`Chrome exited: ${code}`)));
    });
    const port = new URL(endpoint).port;
    const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    socket = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
    await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
    let id = 0;
    const pending = new Map();
    const errors = [];
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.method) onEvent?.(message.method, message.params);
      if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
      const handler = pending.get(message.id);
      if (handler) {
        pending.delete(message.id);
        message.error ? handler.fail(message.error) : handler.done(message.result);
      }
    };
    const send = (method, params = {}) => new Promise((done, fail) => {
      const requestId = ++id;
      pending.set(requestId, { done, fail });
      socket.send(JSON.stringify({ id: requestId, method, params }));
    });
    const evaluate = async (expression) => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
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
    await check({ send, evaluate, waitFor });
    assert.deepEqual(errors, [], 'No browser runtime exceptions');
  } finally {
    socket?.close();
    if (chrome.exitCode === null) {
      const exited = new Promise((done) => chrome.once('exit', done));
      chrome.kill();
      await exited;
    }
    assert.equal(resolve(dirname(profile)), resolve(tmpdir()));
    assert.ok(profile.includes('mini-apps-browser-'));
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}
