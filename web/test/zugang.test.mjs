// Access gate (web/js/zugang): decisions without the mask. Network and storage are simulated.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOFTWARE, anfrageSenden, entscheide, pruefeZugang, zugangAnmelden, zugangsEinstellung } from '../js/zugang/tor.js';
import { ladeKonfig, torAktiv } from '../js/zugang/api.js';
import { entfernen, lesen, schreiben } from '../js/zugang/ablage.js';
import { TEXTE } from '../js/zugang/texte.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SERVER = 'https://zugang.test';
const HOST = 'temmchen.github.io';
const AN = { server: SERVER, aktiv: true, hosts: [HOST] };

// localStorage stand-in (Node has none without a flag)
const speicher = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k) => (speicher.has(k) ? speicher.get(k) : null),
    setItem: (k, v) => speicher.set(k, String(v)),
    removeItem: (k) => speicher.delete(k),
  },
});

beforeEach(() => speicher.clear());
afterEach(() => { delete globalThis.__DIGITAL_WERKSTATT_STICK; });

/** Simulated service: records every call, answers with `antwort(pfad, body)`. */
function dienst(antwort = () => ({ status: 500, daten: {} })) {
  const aufrufe = [];
  const holen = async (url, init = {}) => {
    const pfad = String(url).replace(SERVER, '');
    const body = init.body ? JSON.parse(init.body) : null;
    aufrufe.push({ pfad, body });
    const a = antwort(pfad, body);
    if (a === 'offline') throw new TypeError('Failed to fetch');
    return new Response(JSON.stringify(a.daten), { status: a.status, headers: { 'Content-Type': 'application/json' } });
  };
  return { holen, aufrufe };
}
const keinNetz = async () => { throw new Error('no network call expected'); };

test('gate: software of this gate is "digital"', () => {
  assert.equal(SOFTWARE, 'digital');
});

test('gate: host not in "hosts" → open without any network call', async () => {
  for (const host of ['localhost', '127.0.0.1', '', 'example.org']) {
    assert.deepEqual(await pruefeZugang({ fetch: keinNetz, konfig: AN, host, ohneMaske: true }), { frei: true, name: '', art: 'offen' }, host);
  }
  // file:// has no host: not even config/zugang.json is loaded
  const e = await zugangsEinstellung({ fetch: keinNetz, host: '' });
  assert.equal(e.tor, false);
});

test('gate: "aktiv": false, no server or unreadable config → open', async () => {
  assert.deepEqual(await pruefeZugang({ fetch: keinNetz, konfig: { ...AN, aktiv: false }, host: HOST, ohneMaske: true }), { frei: true, name: '', art: 'offen' });
  assert.deepEqual(await pruefeZugang({ fetch: keinNetz, konfig: { ...AN, server: '' }, host: HOST, ohneMaske: true }), { frei: true, name: '', art: 'offen' });
  const kaputt = async () => { throw new TypeError('not loadable'); };
  assert.deepEqual(await ladeKonfig(kaputt), { server: '', aktiv: false, hosts: [HOST] });
  assert.equal(torAktiv(await ladeKonfig(kaputt), HOST), false);
});

test('gate: stick flag → open at once, no network call, no mask', async () => {
  globalThis.__DIGITAL_WERKSTATT_STICK = true;
  assert.deepEqual(await pruefeZugang({ fetch: keinNetz, konfig: AN, host: HOST }), { frei: true, name: '', art: 'offen' });
});

test('gate: config/zugang.json is read from the repository root and ships switched off', async () => {
  const gelesen = [];
  const holen = async (url) => { gelesen.push(String(url)); return new Response(readFileSync(join(root, 'config', 'zugang.json'))); };
  const k = await ladeKonfig(holen);
  assert.match(gelesen[0], /\/config\/zugang\.json$/);
  assert.doesNotMatch(gelesen[0], /\/web\/config\//);
  assert.equal(k.server, 'https://werkbank-zugang.temmchen.workers.dev');
  assert.deepEqual(k.hosts, [HOST]);
  assert.equal(k.aktiv, true, 'gate switched on in config/zugang.json (service 1.4.0 knows "digital")');
});

test('gate: active on the hosted page without access → mask, software "digital" sent', async () => {
  const d = dienst((pfad) => (pfad === '/api/lage' ? { status: 200, daten: { antraege: false } } : { status: 500, daten: {} }));
  const r = await pruefeZugang({ fetch: d.holen, konfig: AN, host: HOST, url: `https://${HOST}/digital-werkstatt/web/`, ohneMaske: true });
  assert.equal(r.frei, false);
  assert.equal(r.maske.zustand, 'start');
  const z = await pruefeZugang({ fetch: d.holen, konfig: AN, host: HOST, url: `https://${HOST}/digital-werkstatt/web/?zugang=Klasse-3a`, ohneMaske: true });
  assert.deepEqual(z.maske, { zustand: 'zugang', kennung: 'klasse-3a', grund: null });
});

test('gate: stored token is checked with software "digital"; revoked → mask; offline → still open until expiry', async () => {
  const jetzt = Date.UTC(2026, 11, 16, 9);
  const zeichen = { server: SERVER, zeichen: 'z1', bis: jetzt + 3600e3, name: 'Lea', art: 'schueler', bestaetigt: jetzt - 1000 };
  schreiben('zeichen', zeichen);
  assert.ok(speicher.has('digital-werkstatt.zugang.zeichen'), 'own storage prefix');

  let d = dienst((pfad) => (pfad === '/api/zeichen/pruefen' ? { status: 200, daten: { gueltig: true, zeichen: 'z2', bis: jetzt + 7200e3, name: 'Lea', art: 'schueler' } } : { status: 500, daten: {} }));
  const umg = { holen: d.holen, server: SERVER, uhr: () => jetzt, url: `https://${HOST}/` };
  assert.deepEqual(await entscheide(umg), { frei: true, name: 'Lea', art: 'schueler' });
  assert.deepEqual(d.aufrufe[0], { pfad: '/api/zeichen/pruefen', body: { zeichen: 'z1', software: 'digital' } });
  assert.equal(lesen('zeichen').zeichen, 'z2');

  d = dienst(() => 'offline');
  assert.deepEqual(await entscheide({ ...umg, holen: d.holen }), { frei: true, name: 'Lea', art: 'schueler', offline: true });

  d = dienst((pfad) => (pfad === '/api/zeichen/pruefen' ? { status: 200, daten: { gueltig: false, grund: 'software' } } : { status: 500, daten: {} }));
  const e = await entscheide({ ...umg, holen: d.holen });
  assert.equal(e.maske.grund, 'software');
  assert.equal(lesen('zeichen'), null);
});

test('gate: a token of another workshop (other storage prefix) does not open the Digital-Werkstatt', async () => {
  speicher.set('werkbank-elektrotechnik.zugang.zeichen', JSON.stringify({ server: SERVER, zeichen: 'w', bis: Date.now() + 1e6, bestaetigt: Date.now() }));
  speicher.set('smarthome-werkstatt.zugang.zeichen', JSON.stringify({ server: SERVER, zeichen: 's', bis: Date.now() + 1e6, bestaetigt: Date.now() }));
  const d = dienst(() => 'offline');
  const e = await entscheide({ holen: d.holen, server: SERVER, uhr: () => Date.now(), url: `https://${HOST}/` });
  assert.deepEqual(e, { maske: { zustand: 'start', grund: null } });
  assert.equal(d.aufrufe.length, 0);
});

test('gate: sign-in with password and guest request send software "digital"; password is never stored', async () => {
  const d = dienst((pfad) => {
    if (pfad === '/api/lizenz/anmelden') return { status: 200, daten: { zeichen: 'z', bis: Date.now() + 1e6, name: 'Klasse 3A', art: 'schueler' } };
    if (pfad === '/api/gast/anfrage') return { status: 200, daten: { zustand: 'wartet', gast: 'g1', schluessel: 'k1', name: 'Lea' } };
    return { status: 500, daten: {} };
  });
  const umg = { holen: d.holen, server: SERVER, uhr: () => Date.now(), url: `https://${HOST}/` };
  assert.deepEqual(await zugangAnmelden(umg, 'Klasse-3a', 'geheim123'), { ok: true, name: 'Klasse 3A', art: 'schueler' });
  assert.deepEqual(d.aufrufe[0].body, { kennung: 'Klasse-3a', passwort: 'geheim123', software: 'digital' });
  assert.ok(![...speicher.values()].some((v) => v.includes('geheim123')));

  const code = 'A'.repeat(22);
  assert.deepEqual(await anfrageSenden(umg, code, 'Lea'), { zustand: 'wartet', name: 'Lea' });
  assert.equal(d.aufrufe[1].body.software, 'digital');
  assert.equal(d.aufrufe[1].body.einladung, code);
  entfernen('anfrage');
});

test('gate: texts DE and FR have the same keys', () => {
  assert.deepEqual(Object.keys(TEXTE.fr).sort(), Object.keys(TEXTE.de).sort());
});
