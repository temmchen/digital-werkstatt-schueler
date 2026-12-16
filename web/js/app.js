// Digital-Werkstatt, web version: five areas like the MATLAB app (workbench,
// switching function, circuit workshop, exercises, export). No build step, no network access
// except the files of this repository. ?lang=fr selects French; #exercise=3.2
// opens an exercise directly; #logic=Q = A ∧ B a switching function; #workshop etc. selects an area.
// On the hosted pages the access gate (zugang/tor.js, switch "aktiv" in config/zugang.json) decides
// first whether the app may start; locally, with file:// and in the stick edition everything is open.
import { Translator } from './i18n.js';
import { loadJson } from './load.js';
import { h, select } from './ui/dom.js';
import { Workbench } from './ui/workbench.js';
import { Workshop } from './ui/workshop.js';
import { LogicView } from './ui/logic.js';
import { Exercises } from './ui/exercises.js';
import { ExportView } from './ui/export.js';
import { notTree, toNodes, toUnicode } from './core/notation.js';

const SHARED = new URL('../../shared/', import.meta.url).href.replace(/\/$/, '');
const TABS = ['workbench', 'logic', 'workshop', 'exercises', 'export'];
const STORE = 'digital-werkstatt.settings';

class App {
  constructor() {
    this.shared = SHARED;
    // Browser storage may be blocked (private mode, school policy) or damaged:
    // then the app starts with the default settings instead of an empty page.
    let stored = {};
    try {
      const parsed = JSON.parse(localStorage.getItem(STORE) ?? '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) stored = parsed;
    } catch { /* blocked or damaged: defaults */ }
    this.settings = { language: '', levelNames: '01', meta: { school: '', class: '' }, ...stored };
    if (!this.settings.meta || typeof this.settings.meta !== 'object') this.settings.meta = { school: '', class: '' };
    if (!['01', 'LH'].includes(this.settings.levelNames)) this.settings.levelNames = '01';
    this.levelNames = this.settings.levelNames;
    this.presentation = false;
    this.current = 'workbench';
  }

  // NOT is written with a bar over the letter (Ā). All texts keep "¬" inside; this
  // observer replaces every "¬…" that reaches the page by the bar. Input fields keep
  // what was typed; SVG text (signal names) gets the combining bar.
  watchNotation(root = document.body) {
    const SKIP = new Set(['TEXTAREA', 'INPUT', 'OPTION', 'SELECT', 'SCRIPT', 'STYLE']);
    const fix = (node) => {
      if (node.nodeType !== Node.TEXT_NODE || !node.data.includes('¬')) return;
      const parent = node.parentElement;
      if (!parent || SKIP.has(parent.tagName) || parent.closest('.raw')) return;
      if (parent instanceof SVGElement) {
        const text = toUnicode(node.data);
        if (text !== node.data) node.data = text;
        return;
      }
      if (!notTree(node.data).some((x) => typeof x !== 'string')) return;
      node.replaceWith(...toNodes(node.data));
    };
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) { fix(node); return; }
      if (node.nodeType !== Node.ELEMENT_NODE || SKIP.has(node.tagName)) return;
      const it = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const found = [];
      for (let t = it.nextNode(); t; t = it.nextNode()) if (t.data.includes('¬')) found.push(t);
      found.forEach(fix);
    };
    walk(root);
    new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === 'characterData') fix(r.target);
        else r.addedNodes.forEach(walk);
      }
    }).observe(root, { childList: true, subtree: true, characterData: true });
  }

  async start() {
    this.watchNotation();
    const params = new URLSearchParams(location.search);
    this.catalog = await loadJson(`${SHARED}/catalog.json`);
    this.version = (await loadJson(`${SHARED}/version.json`)).version;
    this.config = await loadJson(new URL('../../config/dw-config.json', import.meta.url));
    let lang = params.get('lang') || this.settings.language || 'de';
    if (!this.catalog.languages.includes(lang)) lang = 'de';
    this.translator = await Translator.load(SHARED, lang);
    this.workbench = new Workbench(this);
    this.workshop = new Workshop(this);
    this.logic = new LogicView(this);
    this.exercises = new Exercises(this);
    this.exportView = new ExportView(this);
    this.views = { workbench: this.workbench, logic: this.logic, workshop: this.workshop, exercises: this.exercises, export: this.exportView };
    this.workshop.restoreAutosave();
    this.buildAll();
    window.addEventListener('hashchange', () => this.route());
    let resizeTimer = null;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => this.views[this.current].resize?.(), 120); });
    await this.route();
  }

  t(key, ...args) { return this.translator.t(key, ...args); }
  pick(value) { return this.translator.pick(value); }
  get language() { return this.translator.language; }

  async route() {
    const hash = decodeURIComponent(location.hash.slice(1));
    const m = hash.match(/^exercise=([\d.]+)$/);
    const sheet = hash.match(/^(worksheet|solution)=([\d.]+)$/);
    const fn = hash.match(/^logic=(.+)$/s);
    if (fn) {
      // direct link to a switching function: #logic=Q%20%3D%20A%20%E2%88%A7%20B
      this.selectTab('logic', false);
      this.logic.route(fn[1]);
    } else if (sheet) {
      // direct link to a printable sheet: #worksheet=3.2 or #solution=3.2
      await this.exercises.select(sheet[2]);
      this.selectTab('exercises', false);
      this.exercises.print(sheet[1]);
    } else if (m) {
      await this.exercises.select(m[1]);
      this.selectTab('exercises', false);
    } else if (TABS.includes(hash)) this.selectTab(hash, false);
    else this.selectTab(this.current, false);
  }

  buildAll() {
    document.documentElement.lang = this.language;
    document.body.classList.toggle('presentation', this.presentation);
    document.title = this.t('app.title');
    document.getElementById('app-title').textContent = this.t('app.title');
    document.getElementById('app-subtitle').textContent = this.t('app.subtitle');
    const langs = this.catalog.languages.map((code) => [code, code === this.language ? this.t('language.name') : code.toUpperCase()]);
    document.getElementById('app-settings').replaceChildren(
      select(langs, this.language, (v) => this.setLanguage(v), { 'aria-label': this.t('app.language'), title: this.t('app.language') }),
      select([['01', '0 / 1'], ['LH', 'L / H']], this.levelNames, (v) => this.setLevelNames(v), { 'aria-label': this.t('app.levels'), title: this.t('app.levels') }),
      h('button', { 'aria-pressed': String(this.presentation), onclick: () => this.setPresentation(!this.presentation) }, this.t('app.presentation')),
      h('button', { onclick: () => this.help() }, this.t('app.help')),
      h('span', { class: 'version' }, this.version));
    document.getElementById('tabs').replaceChildren(...TABS.map((name) => h('button', {
      role: 'tab', id: `tab-${name}`, 'aria-selected': String(name === this.current), 'aria-controls': `view-${name}`,
      onclick: () => this.selectTab(name),
    }, this.t(`tab.${name}`))));
    for (const name of TABS) this.views[name].build(document.getElementById(`view-${name}`));
    this.showCurrent();
  }

  selectTab(name, updateHash = true) {
    this.views[this.current]?.leave?.();
    this.current = name;
    this.showCurrent();
    if (updateHash && location.hash !== `#${name}`) history.replaceState(null, '', `${location.pathname}${location.search}#${name}`);
    this.views[name].enter?.();
  }

  showCurrent() {
    for (const name of TABS) {
      document.getElementById(`view-${name}`).hidden = name !== this.current;
      document.getElementById(`tab-${name}`)?.setAttribute('aria-selected', String(name === this.current));
    }
    requestAnimationFrame(() => this.views[this.current].resize?.());
  }

  async setLanguage(code) {
    this.translator = await Translator.load(SHARED, code);
    this.settings.language = code;
    this.save();
    const url = new URL(location.href);
    url.searchParams.set('lang', code);
    history.replaceState(null, '', url);
    this.buildAll();
  }

  setLevelNames(names) {
    this.levelNames = names;
    this.settings.levelNames = names;
    this.save();
    this.buildAll();
  }

  setPresentation(on) {
    this.presentation = on;
    this.buildAll();
  }

  setMeta(meta) {
    // a student's name is never stored
    this.settings.meta = { school: meta.school ?? '', class: meta.class ?? '' };
    this.save();
  }

  save() {
    try { localStorage.setItem(STORE, JSON.stringify(this.settings)); } catch { /* storage blocked: settings last for this visit */ }
  }

  help() {
    // a "…Web" text replaces the shared one where the browser works differently (downloads, print dialog)
    const web = `help.${this.current}Web`;
    const key = this.t(web) !== `[${web}]` ? web : `help.${this.current}`;
    this.alert(this.t(key), `${this.t('app.help')} – ${this.t(`tab.${this.current}`)}`);
  }

  alert(text, title = this.t('app.title')) {
    document.getElementById('dialog-title').textContent = title;
    document.getElementById('dialog-text').replaceChildren(...String(text).split('\n').map((line) => h('p', {}, line)));
    document.getElementById('dialog').showModal();
  }
}

// Access gate (docs/ZUGANG.md): shows its own sign-in mask until access is granted. If the gate
// itself cannot be loaded, the app opens (same rule as the other workshops of this service).
async function checkAccess() {
  try {
    const { pruefeZugang } = await import('./zugang/tor.js');
    return await pruefeZugang();
  } catch (err) {
    console.warn('Zugang nicht geladen – offen', err);
    return { frei: true, name: '', art: 'offen' };
  }
}

const app = new App();
window.digitalWerkstatt = app;      // for the browser console and the tests
checkAccess().then((access) => { app.access = access; return app.start(); }).catch((err) => {
  document.getElementById('views').replaceChildren(h('p', { class: 'error' }, String(err.message ?? err)));
  throw err;
});
