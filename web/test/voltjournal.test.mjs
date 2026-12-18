// Simulated workshop tab. No connection to VoltJournal or real credentials.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ladeKonfig } from '../js/zugang/api.js';
import { voltJournal } from '../js/zugang/voltjournal.js';

const origin = 'https://temmchen.github.io';
const api = 'https://journal-de-classe.temmchen.workers.dev/api/workshops/';
const code = 'a'.repeat(64), grant = 'b'.repeat(64);
const globals = new Map();
function mock(name, value) {
  globals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { value, configurable: true });
}
afterEach(() => {
  for (const [k, d] of globals) {
    if (d) Object.defineProperty(globalThis, k, d);
    else delete globalThis[k];
  }
  globals.clear();
});

function tab() {
  const values = new Map(), dialogs = new Set(), calls = [];
  const env = {
    values, dialogs, calls, status: 200,
    interval: null,
    fetch: async (url, init) => {
      calls.push({ url, init, hash: location.hash, data: JSON.parse(init.body) });
      return Response.json(url.endsWith('/exchange') ? { grant } : { ok: true }, { status: env.status });
    },
  };
  mock('location', new URL('/digital-werkstatt/web/#vj=' + code, origin));
  mock('history', { replaceState: (state, title, path) => { location.href = new URL(path, location).href; } });
  mock('sessionStorage', {
    getItem: (k) => values.get(k), removeItem: (k) => values.delete(k), setItem: (k, v) => values.set(k, v),
  });
  mock('window', new EventTarget());
  mock('document', Object.assign(new EventTarget(), {
    hidden: false, documentElement: { lang: 'de' }, body: { append() {} },
    createElement() {
      return { dataset: {}, setAttribute() {}, append() {}, showModal() { dialogs.add(this); }, remove() { dialogs.delete(this); } };
    },
  }));
  mock('setInterval', (fn, ms) => { assert.equal(ms, 45000); env.interval = fn; });
  mock('clearInterval', () => { env.interval = null; });
  return env;
}
const tick = () => new Promise((resolve) => setImmediate(resolve));

test('VoltJournal: one-time exchange strips the fragment, sends no cookies, persists only the tool grant', async () => {
  const e = tab();
  assert.equal(await voltJournal(e.fetch), true);
  const c = e.calls[0];
  assert.equal(c.url, api + 'exchange');
  assert.equal(c.hash, '');
  assert.deepEqual(c.data, { tool: 'digital-werkstatt', code });
  assert.equal(c.init.credentials, 'omit');
  assert.equal(c.init.redirect, 'error');
  assert.equal(c.init.referrerPolicy, 'no-referrer');
  assert.deepEqual([...e.values.values()], [grant]);
  assert.equal(await voltJournal(e.fetch), true); // reload
  assert.deepEqual(e.calls.at(-1).data, { tool: 'digital-werkstatt', grant });
  location.href = origin + '/digital-werkstatt-schueler/web/';
  assert.equal(await voltJournal(e.fetch), null); // different app, no new ticket
  location.hash = 'vj=' + code;
  assert.equal(await voltJournal(e.fetch), true);
  assert.equal(e.calls.at(-1).data.tool, 'digital-werkstatt-schueler');
  location.href = origin + '/werkbank-elektrotechnik/#vj=' + code;
  assert.equal(await voltJournal(e.fetch), true);
  assert.equal(e.calls.at(-1).data.tool, 'werkbank-elektrotechnik');
});

test('VoltJournal: refuse malformed and revoked codes even when a previous grant exists', async () => {
  const e = tab();
  assert.equal(await voltJournal(e.fetch), true);
  location.hash = 'vj=invalid';
  assert.equal(await voltJournal(e.fetch), false);
  assert.equal(e.calls.length, 1);
  assert.equal(e.values.size, 0);
  e.status = 401;
  location.hash = 'vj=' + code;
  assert.equal(await voltJournal(e.fetch), false);
  assert.equal(e.values.size, 0);
  assert.equal(e.dialogs.size, 2);
});

test('VoltJournal: online recheck locks on failure, resumes after a transient fault, revocation is terminal', async () => {
  const e = tab();
  assert.equal(await voltJournal(e.fetch), true);
  document.hidden = true;
  e.interval();
  assert.equal(e.calls.length, 1);
  document.hidden = false;
  e.status = 503;
  document.dispatchEvent(new Event('visibilitychange'));
  await tick();
  assert.equal(e.dialogs.size, 1);
  assert.equal(e.calls[1].url, api + 'check');
  assert.deepEqual(e.calls[1].data, { tool: 'digital-werkstatt', grant });
  e.status = 200;
  window.dispatchEvent(new Event('online'));
  await tick();
  assert.equal(e.dialogs.size, 0);
  e.status = 403;
  window.dispatchEvent(new Event('focus'));
  await tick();
  assert.equal(e.dialogs.size, 1);
  assert.equal(e.values.size, 0);
  assert.equal(e.interval, null);
  e.status = 200;
  window.dispatchEvent(new Event('focus'));
  await tick();
  assert.equal(e.calls.length, 4);
  assert.equal(e.dialogs.size, 1);
});

test('VoltJournal: unrelated URLs do not exchange codes, broken hosted configuration keeps the normal gate enabled', async () => {
  const e = tab();
  location.href = origin + '/unrelated/#vj=' + code;
  assert.equal(await voltJournal(e.fetch), null);
  assert.equal(e.calls.length, 0);
  const offline = async () => { throw new Error('offline'); };
  assert.equal((await ladeKonfig(offline)).aktiv, true);
  location.href = 'https://example.org/digital-werkstatt/web/#vj=' + code;
  assert.equal(await voltJournal(e.fetch), null);
  assert.equal(e.calls.length, 0);
  assert.equal((await ladeKonfig(offline)).aktiv, false);
});
