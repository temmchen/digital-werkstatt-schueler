// Live simulation panel: input buttons, lamps, mode bar and timing diagram (as +dw/+ui/LiveSim.m).
// Modes: 'step' (every input change is a new step), 'run' (steps by a timer that
// stops after 2 minutes without input), 'plan' (input patterns drawn by clicking).
import { compile, reset as resetState, step, inputLevel, simulate, buildTraces } from '../core/sim.js';
import { normalizeCircuit } from '../core/circuit.js';
import { TimingDiagram } from './diagram.js';
import { h, select } from './dom.js';

export class LiveSim {
  constructor(app) {
    this.app = app;
    this.circuit = null;
    this.net = null;
    this.mode = 'step';
    this.autoStep = true;
    this.running = false;
    this.period = 0.5;
    this.window = 16;
    this.viewStart = 0;
    this.cursor = NaN;
    this.busFormat = 'dec';
    this.labelMode = 'both';
    this.onChange = null;
    this.timer = null;
    this.lastInput = Date.now();
    this.root = null;
  }

  setCircuit(circuit) {
    this.pause();
    this.circuit = normalizeCircuit(circuit);
    this.net = compile(this.circuit);
    this.mode = 'step';
    this.reset();
    this.buildControls();
  }

  reset() {
    if (!this.net) return;
    this.pause();
    const n = this.net.nIn;
    this.patterns = new Array(n).fill('');
    this.pulse = new Array(n).fill(false);
    this.levels = this.net.inputs.map((inp) => inputLevel(inp, '', 0));
    this.steps = 0;
    this.rec = { matrix: [], unstable: [], unstableSig: [], forbidden: [], counters: [] };
    this.viewStart = 0;
    this.cursor = NaN;
    if (this.mode === 'plan') this.startPlan(16);
    else this.advance();
  }

  // ----- user interface --------------------------------------------------
  build(parent) {
    const app = this.app;
    const t = (k) => app.t(k);
    this.controls = h('div', { class: 'sim-controls' });
    this.ui = {};
    this.ui.mode = select([['step', t('sim.modeStep')], ['run', t('sim.modeRun')], ['plan', t('sim.modePlan')]], this.mode,
      (v) => this.setMode(v), { title: t('sim.mode') });
    this.ui.step = h('button', { class: 'strong', onclick: () => this.stepClicked() }, t('sim.step'));
    this.ui.auto = h('label', { title: t('sim.autoStepTip') },
      h('input', { type: 'checkbox', checked: this.autoStep, onchange: (e) => { this.autoStep = e.target.checked; } }), ' ', t('sim.autoStep'));
    this.ui.run = h('button', { onclick: () => this.toggleRun() }, t('sim.start'));
    this.ui.period = select([[0.2, '0,2 s'], [0.5, '0,5 s'], [1, '1 s'], [2, '2 s']], this.period,
      (v) => { this.period = Number(v); if (this.running) { this.pause(); this.toggleRun(); } }, { title: t('sim.period') });
    this.ui.less = h('button', { onclick: () => this.changePlanLength(-8) }, t('sim.fewerSteps'));
    this.ui.more = h('button', { onclick: () => this.changePlanLength(8) }, t('sim.moreSteps'));
    this.ui.status = h('span', { class: 'status' });
    this.ui.stepLabel = h('span', { class: 'steplabel' });
    const bar = h('div', { class: 'toolbar sim-bar' },
      this.ui.mode, this.ui.step, this.ui.auto, this.ui.run, this.ui.period, this.ui.less, this.ui.more,
      h('button', { title: t('sim.clearTip'), onclick: () => this.reset() }, t('sim.clear')),
      this.ui.status, h('span', { class: 'spacer' }),
      h('button', { title: t('sim.scrollLeft'), 'aria-label': t('sim.scrollLeft'), onclick: () => this.scroll(-1) }, '◀'),
      h('button', { title: t('sim.scrollRight'), 'aria-label': t('sim.scrollRight'), onclick: () => this.scroll(1) }, '▶'),
      h('button', { title: t('sim.zoomOut'), 'aria-label': t('sim.zoomOut'), onclick: () => this.zoom(2) }, '−'),
      h('button', { title: t('sim.zoomIn'), 'aria-label': t('sim.zoomIn'), onclick: () => this.zoom(0.5) }, '+'),
      h('button', { onclick: () => this.showAll() }, t('sim.showAll')),
      h('button', { title: t('sim.cursorTip'), onclick: () => this.setCursor(NaN) }, t('sim.cursorOff')),
      select([['dec', t('sim.busDec')], ['bin', t('sim.busBin')], ['hex', t('sim.busHex')]], this.busFormat, (v) => { this.busFormat = v; this.render(false); }, { title: t('sim.busFormat') }),
      this.ui.stepLabel);
    const plot = h('div', { class: 'diagram-box' });
    this.root = h('div', { class: 'livesim' }, this.controls, bar, plot);
    parent.replaceChildren(this.root);
    this.diagram = new TimingDiagram(plot, {
      style: app.presentation ? 'beamer' : 'screen', levelNames: app.levelNames, stepLabel: t('diagram.step'),
      onClick: (k, trace) => this.diagramClicked(k, trace),
    });
    this.buildControls();
    this.updateButtons();
    this.render(false);
  }

  buildControls() {
    if (!this.controls || !this.net) return;
    const t = (k) => this.app.t(k);
    this.ui.inputs = this.net.inputs.map((inp, i) => {
      if (inp.type === 'switch') return h('button', { class: 'input-btn', 'aria-pressed': 'false', title: t('inputType.switch'), onclick: () => this.toggleInput(i) });
      if (inp.type.startsWith('pushbutton')) return h('button', { class: 'input-btn push', title: t(`inputType.${inp.type}`), onclick: () => this.pressInput(i) });
      return h('span', { class: 'input-fixed', title: t(`inputType.${inp.type}`) });
    });
    this.ui.lamps = this.circuit.outputs.map(() => h('span', { class: 'lamp' }));
    this.controls.replaceChildren(
      h('strong', {}, `${t('group.input')}:`), ...this.ui.inputs, h('span', { class: 'spacer' }),
      h('strong', {}, `${t('group.output')}:`), ...this.ui.lamps);
    this.updateControls();
  }

  updateControls() {
    if (!this.ui?.inputs || this.ui.inputs.length !== this.net.nIn || this.ui.lamps.length !== this.circuit.outputs.length) return;
    const names = this.app.levelNames;
    this.net.inputs.forEach((inp, i) => {
      const el = this.ui.inputs[i];
      const level = this.levels[i] ? 1 : 0;
      el.textContent = `${inp.name}: ${names[level]}`;
      el.classList.toggle('high', level === 1);
      if (inp.type === 'switch') el.setAttribute('aria-pressed', level ? 'true' : 'false');
    });
    const k = this.displayStep();
    this.circuit.outputs.forEach((out, j) => {
      const src = this.net.outSrc[j];
      const on = k >= 0 && src > 0 && this.rec.matrix[k]?.[src - 1];
      const el = this.ui.lamps[j];
      el.textContent = `${out.name}: ${names[on ? 1 : 0]}`;
      el.classList.toggle('lit', Boolean(on));
    });
  }

  updateButtons() {
    if (!this.ui?.mode) return;
    const plan = this.mode === 'plan';
    this.ui.mode.value = this.mode;
    this.ui.step.disabled = plan || this.running;
    this.ui.auto.hidden = this.mode !== 'step';
    this.ui.run.hidden = this.mode !== 'run';
    this.ui.period.hidden = this.mode !== 'run';
    this.ui.less.hidden = !plan;
    this.ui.more.hidden = !plan;
    this.ui.run.textContent = this.app.t(this.running ? 'sim.pause' : 'sim.start');
  }

  // ----- actions -----------------------------------------------------------
  toggleInput(i) {
    this.touch();
    this.levels[i] = !this.levels[i];
    if (this.mode === 'step' && this.autoStep) this.advance();
    else this.updateControls();
  }

  pressInput(i) {
    this.touch();
    this.levels[i] = !inputLevel(this.net.inputs[i], '', 0);
    this.pulse[i] = true;
    if (this.mode === 'step' && this.autoStep) { this.advance(); this.advance(); } else this.updateControls();
  }

  stepClicked() {
    this.touch();
    if (this.mode !== 'plan') this.advance();
  }

  setMode(mode) {
    this.pause();
    const previous = this.mode;
    this.mode = mode;
    if (mode === 'plan' && previous !== 'plan') this.startPlan(Math.max(16, this.steps));
    else if (mode !== 'plan' && previous === 'plan') {
      this.levels = this.net.inputs.map((inp, i) => inputLevel(inp, this.patterns[i], this.steps));
    }
    this.updateButtons();
    this.render();
  }

  toggleRun() {
    if (this.running) { this.pause(); return; }
    if (this.mode !== 'run') this.setMode('run');
    this.touch();
    this.running = true;
    this.timer = setInterval(() => this.tick(), this.period * 1000);
    this.updateButtons();
  }

  pause() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.running = false;
    this.updateButtons();
  }

  tick() {
    if (!this.running) return;
    if (Date.now() - this.lastInput > 120000) {
      this.pause();
      if (this.ui?.status) this.ui.status.textContent = this.app.t('sim.autoPaused');
      return;
    }
    this.advance();
  }

  changePlanLength(delta) {
    if (this.mode === 'plan') this.startPlan(Math.min(512, Math.max(8, this.steps + delta)));
  }

  togglePlanCell(i, k) {
    if (k < 0 || k >= this.steps) return;
    const p = this.patterns[i].split('');
    p[k] = p[k] === '0' ? '1' : '0';
    this.patterns[i] = p.join('');
    this.recompute();
    this.render();
  }

  scroll(direction) {
    this.viewStart = Math.max(0, this.viewStart + direction * Math.max(1, Math.round(this.window / 2)));
    this.render(false);
  }

  zoom(factor) {
    this.window = Math.min(512, Math.max(8, Math.round(this.window * factor)));
    this.viewStart = Math.max(0, this.steps - this.window);
    this.render(false);
  }

  showAll() {
    this.window = Math.min(512, Math.max(8, this.steps));
    this.viewStart = Math.max(0, this.steps - this.window);
    this.render(false);
  }

  setCursor(k) {
    this.cursor = k;
    this.render(false);
    this.onChange?.();
  }

  displayStep() {
    return Number.isFinite(this.cursor) && this.cursor < this.steps ? this.cursor : this.steps - 1;
  }

  signalsAt(k) { return this.rec.matrix[k]; }

  stimulus() {
    return Object.fromEntries(this.net.inputs.map((inp, i) => [inp.id, this.patterns[i]]));
  }

  signal(id) {
    const j = this.circuit.outputs.findIndex((o) => o.id === id);
    const src = j >= 0 ? this.net.outSrc[j] : this.net.index.get(id);
    return this.rec.matrix.slice(0, this.steps).map((row) => (src > 0 && row[src - 1] ? '1' : '0')).join('');
  }

  // ----- internals ---------------------------------------------------------
  touch() { this.lastInput = Date.now(); }

  advance() {
    const k = this.steps;
    this.net.inputs.forEach((inp, i) => {
      if (inp.type === 'clock' || inp.type === 'const') this.levels[i] = inputLevel(inp, '', k);
      this.patterns[i] += this.levels[i] ? '1' : '0';
    });
    const [state, rec] = step(this.net, k === 0 ? resetState(this.net) : this.state, this.levels);
    this.state = state;
    this.rec.matrix.push(rec.sig);
    this.rec.unstable.push(rec.unstable);
    this.rec.unstableSig.push(rec.unstableSig);
    this.rec.forbidden.push(rec.forbidden);
    this.rec.counters.push(rec.count);
    this.steps = k + 1;
    this.pulse.forEach((p, i) => { if (p) this.levels[i] = inputLevel(this.net.inputs[i], '', 0); });
    this.pulse.fill(false);
    if (this.steps > this.viewStart + this.window) this.viewStart = this.steps - this.window;
    this.render();
  }

  recompute() {
    const n = Math.max(1, ...this.patterns.map((p) => p.length));
    const res = simulate(this.circuit, this.stimulus(), n);
    this.rec = { matrix: res.matrix, unstable: res.unstable, unstableSig: res.unstableSig, forbidden: res.forbidden, counters: res.counters };
    this.state = res.state;
    this.steps = n;
  }

  startPlan(n) {
    this.net.inputs.forEach((inp, i) => {
      let p = this.patterns[i];
      for (let k = p.length; k < n; k++) p += inputLevel(inp, p, k) ? '1' : '0';
      this.patterns[i] = p.slice(0, n);
    });
    this.recompute();
    this.window = Math.min(512, Math.max(8, n));
    this.viewStart = 0;
    this.render();
  }

  diagramClicked(k, trace) {
    this.touch();
    if (this.mode === 'plan' && trace >= 0 && trace < this.net.nIn) {
      const type = this.net.inputs[trace].type;
      if (type !== 'clock' && type !== 'const') { this.togglePlanCell(trace, k); return; }
    }
    if (k < this.steps) this.setCursor(k);
  }

  traces() {
    const r = this.rec;
    return buildTraces(this.net, r.matrix, r.unstableSig, r.forbidden, r.counters);
  }

  render(notify = true) {
    if (this.diagram && this.steps > 0) {
      const d = this.diagram;
      d.set({ levelNames: this.app.levelNames, labelMode: this.labelMode, busFormat: this.busFormat });
      const traces = this.traces();
      d.setState(traces, this.steps, [this.viewStart, this.viewStart + this.window], this.cursor);
      const k = this.displayStep();
      this.ui.stepLabel.textContent = `k = ${k}`;
      const unstable = this.rec.unstable[k];
      const forbidden = this.rec.forbidden[k]?.some(Boolean);
      this.ui.status.textContent = unstable ? this.app.t('diagram.unstable') : forbidden ? this.app.t('diagram.forbidden') : '';
    }
    this.updateControls();
    if (notify) this.onChange?.();
  }

  resize() { this.diagram?.render(); }
}
