// Area "Schaltungs-Werkstatt": function block diagram editor and simulation (as +dw/+ui/Workshop.m).
// Everything works by single clicks: choose a block and click a free place;
// click an output pin and then an input pin to connect them; select an
// element, press "move" and click the new place.
import { compile, simulate } from '../core/sim.js';
import { normalizeCircuit, circuitToJson, parseCircuit } from '../core/circuit.js';
import { layout } from '../core/layout.js';
import { truthTable, checkCircuit } from '../core/exercise.js';
import { LiveSim } from './livesim.js';
import { drawSchematic, updateLevels, svgPoint, hitTest, bodies } from './schematic.js';
import { paramControls } from './params.js';
import { h, s, download } from './dom.js';
import { loadText } from '../load.js';

const EXTENT = [-2.5, -1.5, 45.5, 23.5];
const MAX_BLOCKS = 60;
const AUTOSAVE = 'digital-werkstatt.autosave';
const TOOLS = ['select', 'and', 'or', 'not', 'rs', 'counter_up', 'counter_down', 'input', 'output', 'probe'];
const SYMBOLS = { and: '&', or: '≥1', not: '1 ○', rs: 'RS', counter_up: 'CTR +', counter_down: 'CTR −' };

export const emptyCircuit = () => normalizeCircuit({ format: 'digital-werkstatt/1' });

export function scaffold(ex) {
  // Starting circuit of a build task: given inputs and outputs only (or the faulty circuit).
  const c = structuredClone(ex.task.faulty ?? { ...ex.circuit, blocks: [], wires: [], probes: [] });
  c.stimulus = {};
  return normalizeCircuit(c);
}

function freeId(items, prefix, maximum) {
  const used = new Set(items.map((x) => x.id));
  for (let n = 1; n <= maximum; n++) if (!used.has(`${prefix}${n}`)) return `${prefix}${n}`;
  return '';
}

export class Workshop {
  constructor(app) {
    this.app = app;
    this.sim = new LiveSim(app);
    this.sim.onChange = () => this.simChanged();
    this.circuit = emptyCircuit();
    this.selected = '';
    this.tool = 'select';
    this.armed = '';
    this.moveArmed = false;
    this.mode = 'edit';
    this.context = null;
    this.messages = [];
    this.undoStack = [];
    this.redoStack = [];
  }

  // ----- user interface -----------------------------------------------------
  build(root) {
    const app = this.app;
    const t = (k) => app.t(k);
    const ui = {};
    ui.bannerText = h('strong');
    ui.bannerResult = h('span', { class: 'score' });
    ui.banner = h('div', { class: 'banner' }, ui.bannerText, ui.bannerResult,
      h('button', { class: 'strong', onclick: () => this.checkExercise() }, t('exercise.check')),
      h('button', { onclick: () => this.leaveExercise() }, t('exercise.back')));
    ui.tools = TOOLS.map((tool) => h('button', {
      class: 'tool', 'aria-pressed': 'false', title: t(`workshop.tip_${tool}`),
      onclick: () => this.setTool(tool),
    }, SYMBOLS[tool] ?? t(`workshop.tool_${tool}`)));
    ui.mode = h('button', { class: 'strong', title: t('workshop.simulateTip'), onclick: () => this.setMode(this.mode === 'sim' ? 'edit' : 'sim') });
    ui.file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: (e) => this.loadFromInput(e.target) });
    const action = (name, fn) => h('button', { 'data-action': name, onclick: fn }, t(`workshop.${name}`));
    ui.actions = [
      action('move', () => this.armMove()), action('delete', () => this.deleteSelected()),
      action('undo', () => this.undo()), action('redo', () => this.redo()),
      action('check', () => this.check()), action('truthTable', () => this.showTruthTable()), action('toLogic', () => this.toLogic()),
      action('new', () => this.newCircuit()), action('load', () => ui.file.click()), action('save', () => this.saveDownload()),
    ];
    ui.examples = h('select', { 'aria-label': t('workshop.examples'), onchange: (e) => this.loadExample(e.target) },
      h('option', { value: '' }, t('workshop.examples')),
      this.app.catalog.examples.map((ex) => h('option', { value: ex.file }, app.pick(ex.title))));
    ui.svg = s('svg', { role: 'application', 'aria-label': t('tab.workshop') });
    ui.svg.addEventListener('click', (e) => this.canvasClicked(svgPoint(ui.svg, e)));
    ui.hint = h('p', { class: 'hint' });
    ui.params = h('div');
    ui.messages = h('ul', { class: 'messages' });
    ui.table = h('div', { class: 'table-scroll' });
    ui.sim = h('div');
    ui.simPanel = h('div', { class: 'panel sim-panel' }, h('h2', {}, t('diagram.title')), ui.sim);
    this.ui = ui;
    root.replaceChildren(h('div', { class: 'workshop' },
      ui.banner,
      h('div', { class: 'toolbars' }, h('div', { class: 'toolbar' }, ui.tools, ui.mode), h('div', { class: 'toolbar' }, ui.actions, ui.examples, ui.file)),
      h('div', { class: 'canvas' }, ui.svg),
      h('div', { class: 'side' }, ui.hint, h('div', { class: 'panel' }, h('h2', {}, t('workshop.properties')), ui.params),
        h('div', { class: 'panel' }, ui.messages, ui.table)),
      ui.simPanel));
    this.sim.build(ui.sim);
    this.applyMode();
    this.redraw();
  }

  resize() { if (this.mode === 'sim') this.sim.resize(); }

  // ----- circuit handling ---------------------------------------------------
  loadCircuit(circuit, context = null) {
    this.context = context;
    this.circuit = normalizeCircuit(circuit);
    this.undoStack = [];
    this.redoStack = [];
    this.selected = '';
    this.armed = '';
    this.messages = [];
    this.mode = 'edit';
    this.tool = 'select';
    if (this.ui) { this.ui.bannerResult.textContent = ''; this.applyMode(); this.redraw(); }
  }

  newCircuit() {
    if (this.context) this.loadCircuit(scaffold(this.context.ex), this.context);
    else { this.loadCircuit(emptyCircuit()); this.autosave(); }
  }

  restoreAutosave() {
    try {
      const text = localStorage.getItem(AUTOSAVE);
      if (text) this.loadCircuit(parseCircuit(text));
    } catch { /* a damaged autosave is ignored */ }
  }

  autosave() {
    if (this.context) return;
    try { localStorage.setItem(AUTOSAVE, circuitToJson(this.circuit)); } catch { /* storage full or blocked */ }
  }

  commit(circuit) {
    this.undoStack.push(this.circuit);
    if (this.undoStack.length > 100) this.undoStack.shift();
    this.redoStack = [];
    this.circuit = circuit;
    this.autosave();
    this.redraw();
  }

  undo() {
    if (!this.undoStack.length || this.mode !== 'edit') return;
    this.redoStack.push(this.circuit);
    this.circuit = this.undoStack.pop();
    this.selected = '';
    this.autosave();
    this.redraw();
  }

  redo() {
    if (!this.redoStack.length || this.mode !== 'edit') return;
    this.undoStack.push(this.circuit);
    this.circuit = this.redoStack.pop();
    this.selected = '';
    this.autosave();
    this.redraw();
  }

  setTool(tool) {
    this.tool = tool;
    this.moveArmed = false;
    this.armed = '';
    this.redraw();
  }

  armMove() {
    if (this.selected && !this.selected.startsWith('wire:') && this.mode === 'edit') {
      this.moveArmed = true;
      this.setHint(this.app.t('workshop.hintMove'));
    }
  }

  setMode(mode) {
    if (mode === 'sim') {
      try { this.sim.setCircuit(this.circuit); } catch (err) { this.showMessages([err.message]); mode = 'edit'; }
    } else this.sim.pause();
    this.mode = mode;
    this.selected = '';
    this.armed = '';
    this.moveArmed = false;
    this.applyMode();
    this.redraw();
    this.sim.resize();
  }

  canvasClicked(point) {
    const hit = hitTest(this.geo, point);
    if (this.mode === 'sim') {
      if (hit.kind === 'element' && hit.id.startsWith('I')) {
        const i = this.circuit.inputs.findIndex((x) => x.id === hit.id);
        const type = this.circuit.inputs[i].type;
        if (type === 'switch') this.sim.toggleInput(i);
        else if (type.startsWith('pushbutton')) this.sim.pressInput(i);
      }
      return;
    }
    const c = structuredClone(this.circuit);
    if (this.moveArmed) { this.moveArmed = false; this.moveSelected(point.map(Math.round)); return; }
    if (this.tool === 'probe') {
      const source = hit.kind === 'outpin' ? hit.name : hit.kind === 'wire' ? c.wires[hit.index].from : '';
      if (source) {
        const id = freeId(c.probes, 'M', 16);
        c.probes.push({ id, name: id, source });
        this.selected = id;
        this.commit(c);
      }
      return;
    }
    switch (hit.kind) {
      case 'outpin':
        if (this.armed && this.geo.pinIn.has(this.armed)) this.connect(hit.name, this.armed);
        else { this.armed = hit.name; this.redraw(); this.setHint(this.app.t('workshop.hintWire')); }
        break;
      case 'inpin':
        if (this.armed && this.geo.pinOut.has(this.armed)) this.connect(this.armed, hit.name);
        else { this.armed = hit.name; this.redraw(); this.setHint(this.app.t('workshop.hintWireBack')); }
        break;
      case 'element': this.selected = hit.id; this.armed = ''; this.redraw(); break;
      case 'wire': this.selected = `wire:${hit.index}`; this.armed = ''; this.redraw(); break;
      default:
        if (this.tool === 'select') { this.selected = ''; this.armed = ''; this.redraw(); } else this.place(this.tool, point.map(Math.round));
    }
  }

  fixedTerminals() { return this.context && this.context.kind !== 'demo'; }

  place(type, pos) {
    const c = structuredClone(this.circuit);
    const t = (k, ...a) => this.app.t(k, ...a);
    let id;
    if (type === 'input' || type === 'output') {
      if (this.fixedTerminals()) { this.setHint(t('workshop.fixedTerminals')); return; }
      const list = type === 'input' ? c.inputs : c.outputs;
      id = freeId(list, type === 'input' ? 'I' : 'Q', 8);
      if (!id) { this.setHint(t(type === 'input' ? 'workshop.limitInputs' : 'workshop.limitOutputs')); return; }
      list.push(type === 'input' ? { id, name: id, type: 'switch', x: pos[0], y: pos[1] } : { id, name: id, x: pos[0], y: pos[1] });
    } else {
      if (c.blocks.length >= MAX_BLOCKS) { this.setHint(t('workshop.limitBlocks', MAX_BLOCKS)); return; }
      id = freeId(c.blocks, 'B', 99);
      c.blocks.push({ id, type, x: pos[0], y: pos[1] });
    }
    if (!this.fits(c, id)) { this.setHint(t('workshop.noRoom')); return; }
    this.selected = id;
    this.commit(c);
  }

  connect(from, to) {
    const c = structuredClone(this.circuit);
    c.wires = c.wires.filter((w) => w.to !== to);
    c.wires.push({ from, to });
    this.armed = '';
    this.setHint('');
    this.commit(c);
  }

  deleteSelected() {
    if (!this.selected || this.mode !== 'edit') return;
    const c = structuredClone(this.circuit);
    const id = this.selected;
    if (id.startsWith('wire:')) c.wires.splice(Number(id.slice(5)), 1);
    else {
      if (this.fixedTerminals() && 'IQ'.includes(id[0])) { this.setHint(this.app.t('workshop.fixedTerminals')); return; }
      for (const list of ['inputs', 'outputs', 'blocks', 'probes']) c[list] = c[list].filter((x) => x.id !== id);
      const touches = (name) => name === id || name.startsWith(`${id}.`);
      c.wires = c.wires.filter((w) => !touches(w.from) && !touches(w.to));
      c.probes = c.probes.filter((p) => !touches(p.source));
    }
    this.selected = '';
    this.commit(c);
  }

  updateItem(item) {
    const c = structuredClone(this.circuit);
    for (const list of ['inputs', 'outputs', 'blocks', 'probes']) {
      const k = c[list].findIndex((x) => x.id === item.id);
      if (k < 0) continue;
      if (list === 'blocks') {
        if (item.bits && item.modulo) item.modulo = Math.min(item.modulo, 2 ** item.bits);
        if (item.inputs && Array.isArray(item.negated)) item.negated = item.negated.filter((n) => n <= item.inputs);
      }
      c[list][k] = item;
    }
    const geo = layout({ ...c, wires: [] });
    c.wires = c.wires.filter((w) => geo.pinOut.has(w.from) && geo.pinIn.has(w.to));
    c.probes = c.probes.filter((p) => geo.pinOut.has(p.source));
    this.commit(c);
  }

  check() {
    const t = (k, ...a) => this.app.t(k, ...a);
    const c = this.circuit;
    let net;
    try { net = compile(c); } catch (err) { return this.showMessages([err.message]); }
    const messages = net.open.map((name) => (name.includes('.') ? t('workshop.msgOpenInput', name) : t('workshop.msgOpenOutput', name)));
    const used = [...c.wires.map((w) => w.from), ...c.probes.map((p) => p.source)];
    for (const b of c.blocks) if (!used.some((u) => u === b.id || u.startsWith(`${b.id}.`))) messages.push(t('workshop.msgUnusedBlock', b.id));
    for (const i of c.inputs) if (!used.includes(i.id)) messages.push(t('workshop.msgUnusedInput', i.id));
    if (this.geo?.failed.some(Boolean)) messages.push(t('workshop.msgUnrouted'));
    if (simulate(c, {}, 2).unstable.some(Boolean)) messages.push(t('diagram.unstable'));
    return this.showMessages(messages.length ? messages : [t('workshop.msgOk')]);
  }

  // the circuit as a switching function: table run, equations (combinational circuits only)
  toLogic() {
    if (!this.app.logic.showCircuit(this.circuit)) { this.showMessages([this.app.t('workshop.msgNoTable')]); return false; }
    this.app.selectTab('logic');
    return true;
  }

  showTruthTable() {
    const tt = truthTable(this.circuit);
    if (!tt.valid) { this.showMessages([this.app.t('workshop.msgNoTable')]); return tt; }
    const names = this.app.levelNames;
    this.ui?.messages.replaceChildren();
    this.ui?.table.replaceChildren(h('table', { class: 'tt' },
      h('thead', {}, h('tr', {}, [...tt.inputNames, ...tt.outputNames].map((n) => h('th', {}, n)))),
      h('tbody', {}, tt.in.map((r, i) => h('tr', {}, [...r, ...tt.out[i]].map((v) => h('td', {}, names[v])))))));
    return tt;
  }

  checkExercise() {
    if (!this.context) return null;
    const t = (k, ...a) => this.app.t(k, ...a);
    const ex = this.context.ex;
    const res = checkCircuit(ex, this.circuit);
    const text = res.passed ? t('exercise.correct', res.points, res.maxPoints) : t('exercise.points', res.points, res.maxPoints);
    const messages = [text];
    if (res.error) messages.push(t('exercise.cannotSimulate'));
    for (const p of res.locked) messages.push(t('exercise.lockedParam', p));
    const names = ex.circuit.inputs.map((x) => x.name);
    const outName = (id) => ex.circuit.outputs.find((o) => o.id === id)?.name ?? id;
    for (const m of res.mismatch.slice(0, 4)) {
      if (res.combinational) messages.push(t('exercise.mismatchCombination', names.map((n, i) => `${n} = ${m.inputs[i]}`).join(', '), outName(m.output), m.expected, m.got));
      else messages.push(t('exercise.mismatchStep', m.step, outName(m.output), m.expected, m.got));
    }
    if (res.unstable.length) messages.push(t('diagram.unstable'));
    if (this.ui) this.ui.bannerResult.textContent = text;
    this.showMessages(messages);
    this.app.exercises.reportResult(ex.id, res.points, res.maxPoints);
    return res;
  }

  leaveExercise() {
    this.context = null;
    this.applyMode();
    this.app.selectTab('exercises');
  }

  currentResult() {
    return this.mode === 'sim' && this.sim.steps > 0 ? simulate(this.circuit, this.sim.stimulus(), this.sim.steps) : simulate(this.circuit);
  }

  circuitWithStimulus() {
    const c = structuredClone(this.circuit);
    if (this.mode === 'sim' && this.sim.steps > 0) c.stimulus = this.sim.stimulus();
    return c;
  }

  // ----- internals ---------------------------------------------------------
  applyMode() {
    if (!this.ui) return;
    const t = (k) => this.app.t(k);
    const sim = this.mode === 'sim';
    this.ui.banner.hidden = !this.context;
    if (this.context) this.ui.bannerText.textContent = `${t('pdf.exercise').replace('{1}', this.context.ex.id)} – ${this.app.pick(this.context.ex.title)}`;
    this.ui.simPanel.hidden = !sim;
    this.ui.mode.textContent = t(sim ? 'workshop.edit' : 'workshop.simulate');
    this.ui.mode.setAttribute('aria-pressed', String(sim));
    const allowed = this.context?.ex.task.blocks?.length ? [...this.context.ex.task.blocks, 'select', 'probe'] : TOOLS;
    this.ui.tools.forEach((b, i) => {
      b.disabled = sim || !allowed.includes(TOOLS[i]);
      b.setAttribute('aria-pressed', String(TOOLS[i] === this.tool));
    });
    for (const b of this.ui.actions) b.disabled = sim && !['check', 'truthTable', 'save'].includes(b.dataset.action);
    this.ui.examples.disabled = sim;
  }

  redraw() {
    if (!this.ui) { this.geo = layout(this.circuit); return; }
    const edit = this.mode === 'edit';
    this.geo = drawSchematic(this.ui.svg, this.circuit, { extent: EXTENT, grid: edit, selected: this.selected, armed: this.armed, open: true });
    this.ui.tools.forEach((b, i) => b.setAttribute('aria-pressed', String(TOOLS[i] === this.tool)));
    this.updateParams();
    if (!edit) this.simChanged();
    const c = this.circuit;
    if (!c.inputs.length && !c.blocks.length && !c.outputs.length) this.setHint(this.app.t('workshop.hintEmpty'));
    else if (!this.moveArmed && !this.armed) this.setHint(this.app.t(edit ? 'workshop.hint_edit' : 'workshop.hint_sim'));
    this.ui.messages.replaceChildren(...this.messages.map((m) => h('li', {}, m)));
  }

  simChanged() {
    if (this.mode !== 'sim' || !this.geo?.handles || !this.sim.steps) return;
    const k = this.sim.displayStep();
    if (k >= 0) updateLevels(this.geo, this.sim.net, this.sim.signalsAt(k), this.sim.rec.counters[k], this.app.levelNames);
  }

  updateParams() {
    const id = this.selected;
    const c = this.circuit;
    for (const [list, kind] of [['inputs', 'input'], ['outputs', 'output'], ['blocks', 'block'], ['probes', 'probe']]) {
      const item = id && !id.startsWith('wire:') && this.mode === 'edit' && c[list].find((x) => x.id === id);
      if (item) {
        this.ui.params.replaceChildren(paramControls(this.app, kind, item, (it) => this.updateItem(it), this.fixedTerminals()));
        return;
      }
    }
    this.ui.params.replaceChildren(h('p', {}, this.app.t('workshop.nothingSelected')));
  }

  showMessages(messages) {
    this.messages = messages;
    if (this.ui) {
      this.ui.table.replaceChildren();
      this.ui.messages.replaceChildren(...messages.map((m) => h('li', {}, m)));
    }
    return messages;
  }

  setHint(text) { if (this.ui) this.ui.hint.textContent = text; }

  moveSelected(pos) {
    const c = structuredClone(this.circuit);
    for (const list of ['inputs', 'outputs', 'blocks']) {
      const item = c[list].find((x) => x.id === this.selected);
      if (item) { item.x = pos[0]; item.y = pos[1]; }
    }
    if (this.fits(c, this.selected)) this.commit(c);
    else this.setHint(this.app.t('workshop.noRoom'));
  }

  fits(circuit, id) {
    const rects = bodies(layout({ ...circuit, wires: [] }));
    const k = rects.findIndex(([x]) => x === id);
    const r = rects[k][1].map((v, i) => v + [-0.5, -0.5, 0.5, 0.5][i]);
    const e = EXTENT;
    let ok = r[0] >= e[0] && r[1] >= e[1] && r[2] <= e[2] && r[3] <= e[3];
    rects.forEach(([, q], i) => { if (i !== k && r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]) ok = false; });
    return ok;
  }

  saveDownload() {
    download('schaltung.json', circuitToJson(this.circuit), 'application/json');
  }

  async loadFromInput(input) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      this.loadCircuit(parseCircuit(await file.text()));
      this.autosave();
    } catch (err) { this.app.alert(err.message); }
  }

  async loadExample(sel) {
    const file = sel.value;
    sel.value = '';
    if (!file) return;
    const text = await loadText(`${this.app.shared}/examples/${file}`);
    this.loadCircuit(parseCircuit(text));
    this.autosave();
  }
}
