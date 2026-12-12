// Area "Werkbank": one block with parameters, symbol, table, logic function and timing diagram.
import { registry, blockParams } from '../core/blocks.js';
import { truthTable, expression } from '../core/exercise.js';
import { LiveSim } from './livesim.js';
import { drawSchematic, updateLevels } from './schematic.js';
import { paramControls } from './params.js';
import { h, s, select } from './dom.js';

const ORDER = ['and', 'or', 'not', 'rs', 'counter_up', 'counter_down'];

export class Workbench {
  constructor(app) {
    this.app = app;
    this.block = { id: 'B1', type: 'and', inputs: 2, negated: [] };
    this.inputTypes = {};
    this.sim = new LiveSim(app);
    this.sim.labelMode = 'name';
    this.sim.onChange = () => this.simChanged();
    this.sim.setCircuit(this.makeCircuit());
  }

  build(root) {
    const app = this.app;
    const types = [...ORDER.filter((t) => registry[t]), ...Object.keys(registry).filter((t) => !ORDER.includes(t))];
    this.ui = {
      type: select(types.map((t) => [t, app.t(`block.${t}`)]), this.block.type, (v) => this.setType(v), { 'aria-label': app.t('workbench.block') }),
      params: h('div'),
      inputTypes: h('div', { class: 'params' }),
      svg: s('svg', { role: 'img', 'aria-label': app.t('workbench.symbol') }),
      equation: h('div', { class: 'equation' }),
      tableTitle: h('h2'),
      table: h('div', { class: 'table-scroll' }),
      sim: h('div'),
      toLogic: h('button', { onclick: () => { if (this.app.logic.showCircuit(this.sim.circuit)) this.app.selectTab('logic'); } }, app.t('logic.runTable')),
    };
    root.replaceChildren(h('div', { class: 'workbench' },
      h('div', { class: 'panel' }, h('h2', {}, app.t('workbench.block')), this.ui.type, this.ui.params, h('hr'), this.ui.inputTypes),
      h('div', { class: 'panel' }, h('h2', {}, app.t('workbench.symbol')), h('div', { class: 'symbol-box' }, this.ui.svg), this.ui.equation),
      h('div', { class: 'panel' }, this.ui.tableTitle, this.ui.table, this.ui.toLogic),
      h('div', { class: 'panel sim-panel' }, h('h2', {}, app.t('diagram.title')), this.ui.sim)));
    this.sim.build(this.ui.sim);
    this.refreshStatic();
  }

  resize() { this.sim.resize(); }

  setType(type) {
    this.block = { id: 'B1', type };
    this.inputTypes = {};
    this.apply();
  }

  setBlock(block) {
    if (block.bits && block.modulo) block.modulo = Math.min(block.modulo, 2 ** block.bits);
    if (block.inputs && Array.isArray(block.negated)) block.negated = block.negated.filter((n) => n <= block.inputs);
    this.block = block;
    this.apply();
  }

  makeCircuit() {
    const def = registry[this.block.type];
    const p = blockParams(def, this.block);
    const pins = def.pins(p);
    const circuit = { format: 'digital-werkstatt/1', title: { de: '', fr: '' }, inputs: [], outputs: [], wires: [], probes: [] };
    pins.in.forEach((pin, i) => {
      let name = pin;
      let type = 'switch';
      if (def.category === 'gate') name = String.fromCharCode(65 + i);
      if (def.category === 'counter') type = 'pushbutton_no';
      type = this.inputTypes[pin] ?? type;
      circuit.inputs.push({ id: `I${i + 1}`, name, type, period: 2, high: 1, x: 0, y: 2 + i });
      circuit.wires.push({ from: `I${i + 1}`, to: `B1.${pin}` });
    });
    pins.out.forEach((pin, j) => {
      let name = pin;
      if (pin === 'NQ') name = '¬Q';
      if (pin === 'GE') name = `Z≥${p.threshold}`;
      circuit.outputs.push({ id: `Q${j + 1}`, name, x: 14, y: 2 + j });
      circuit.wires.push({ from: `B1.${pin}`, to: `Q${j + 1}` });
    });
    circuit.blocks = [{ ...this.block, x: 7, y: 1 }];
    return circuit;
  }

  apply() {
    this.sim.setCircuit(this.makeCircuit());
    this.refreshStatic();
  }

  refreshStatic() {
    if (!this.ui) return;
    const app = this.app;
    this.ui.type.value = this.block.type;
    this.ui.params.replaceChildren(paramControls(app, 'block', this.block, (b) => this.setBlock(b)));
    const def = registry[this.block.type];
    const pins = def.pins(blockParams(def, this.block)).in;
    const types = ['switch', 'pushbutton_no', 'pushbutton_nc', 'clock'];
    this.ui.inputTypes.replaceChildren(...this.sim.circuit.inputs.flatMap((inp, i) => [
      h('strong', {}, inp.name),
      select(types.map((t) => [t, app.t(`inputType.${t}`)]), inp.type, (v) => { this.inputTypes[pins[i]] = v; this.apply(); }, { 'aria-label': inp.name }),
    ]));
    this.geo = drawSchematic(this.ui.svg, this.sim.circuit);
    this.fillTable();
    this.simChanged();
  }

  fillTable() {
    const app = this.app;
    const names = app.levelNames;
    const def = registry[this.block.type];
    const p = blockParams(def, this.block);
    let head;
    let rows;
    this.kind = def.category;
    this.ui.toLogic.hidden = def.category !== 'gate';
    if (def.category === 'gate') {
      const tt = truthTable(this.sim.circuit);
      head = [...tt.inputNames, ...tt.outputNames];
      rows = tt.in.map((r, i) => [...r, ...tt.out[i]].map((v) => names[v]));
      this.ui.tableTitle.textContent = app.t('pdf.truthTable');
      this.ui.equation.textContent = `Q = ${expression(this.sim.circuit, 'Q1')}`;
    } else if (def.category === 'flipflop') {
      const both = p.priority === 'reset' ? names[0] : p.priority === 'set' ? names[1] : app.t('workbench.forbidden');
      head = ['S', 'R', 'Q'];
      rows = [[names[0], names[0], app.t('workbench.keep')], [names[0], names[1], names[0]], [names[1], names[0], names[1]], [names[1], names[1], both]];
      this.ui.tableTitle.textContent = app.t('workbench.stateTable');
      this.ui.equation.textContent = { reset: 'Q := (S ∨ Q) ∧ ¬R', set: 'Q := S ∨ (Q ∧ ¬R)' }[p.priority]
        ?? `S = R = 1: ${app.t('workbench.forbidden')}`;
    } else {
      head = ['Z', ...Array.from({ length: p.bits }, (_, i) => `Q${p.bits - 1 - i}`)];
      rows = Array.from({ length: p.modulo }, (_, v) => [v, ...Array.from({ length: p.bits }, (_, i) => names[(v >> (p.bits - 1 - i)) & 1])]);
      this.ui.tableTitle.textContent = app.t('workbench.countTable');
      this.ui.equation.textContent = `Z := (Z ${def.direction > 0 ? '+' : '−'} 1) mod ${p.modulo}`;
    }
    this.rows = rows.map((r) => h('tr', {}, r.map((v) => h('td', {}, v)), h('td', { class: 'mark' })));
    this.ui.table.replaceChildren(h('table', { class: 'tt' }, h('thead', {}, h('tr', {}, head.map((x) => h('th', {}, x)), h('th', {}, ''))), h('tbody', {}, this.rows)));
  }

  simChanged() {
    if (!this.geo || !this.rows) return;
    const sim = this.sim;
    const k = sim.displayStep();
    if (k < 0) return;
    const sig = sim.signalsAt(k);
    const counts = sim.rec.counters[k];
    updateLevels(this.geo, sim.net, sig, counts, this.app.levelNames);
    const nIn = sim.net.nIn;
    const row = this.kind === 'counter' ? counts[0] : sig.slice(0, nIn).reduce((a, v) => a * 2 + (v ? 1 : 0), 0);
    this.rows.forEach((tr, i) => {
      tr.classList.toggle('current', i === row);
      tr.lastChild.textContent = i === row ? '◀' : '';
    });
    if (this.rows.length > 12) this.rows[row]?.scrollIntoView({ block: 'nearest' });
  }
}
