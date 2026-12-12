// Area "Schaltfunktion": an equation or a truth table becomes a circuit; the truth
// table is then run through step by step (animation) with schematic, table and
// timing diagram side by side. Same area as +dw/+ui/LogicView.m.
import { fromBars } from '../core/notation.js';
import { h, s, select } from './dom.js';
import { drawSchematic, updateLevels } from './schematic.js';
import { TimingDiagram } from './diagram.js';
import { simulate, compile } from '../core/sim.js';
import { truthTable, expression, isCombinational } from '../core/exercise.js';
import {
  fromEquations, fromTable, format, minimize, canonical, sumOfProducts, rowOrder, LogicError,
} from '../core/logic.js';

const OPERATORS = ['¬', '∧', '∨', '⊕', '(', ')'];
const SPEEDS = [[2000, '0,5×'], [1000, '1×'], [500, '2×'], [250, '4×']];
const EXAMPLE = 'Q = A ∧ ¬B ∨ C';

export class LogicView {
  constructor(app) {
    this.app = app;
    this.mode = 'equation';
    this.text = EXAMPLE;
    this.kind = 'min';
    this.order = 'binary';
    this.speed = 1000;
    this.spec = { inputs: ['A', 'B', 'C'], outputs: ['Q'], cols: ['01011101'] };   // = EXAMPLE
    this.result = null;
    this.k = 0;
    this.timer = null;
    this.message = '';
  }

  // ----- building ------------------------------------------------------------
  build(root) {
    const app = this.app;
    const t = (k, ...a) => app.t(k, ...a);
    this.stop();
    const ui = {};
    this.ui = ui;
    ui.modeEq = h('button', { 'aria-pressed': String(this.mode === 'equation'), onclick: () => this.setMode('equation') }, t('logic.modeEquation'));
    ui.modeTable = h('button', { 'aria-pressed': String(this.mode === 'table'), onclick: () => this.setMode('table') }, t('logic.modeTable'));
    ui.text = h('textarea', {
      rows: 2, spellcheck: 'false', class: 'logic-input', 'aria-label': t('logic.modeEquation'),
      oninput: (e) => { this.text = e.target.value; this.showPreview(); },
      onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.generate(); } },
    });
    ui.text.value = this.text;
    ui.preview = h('div', { class: 'logic-preview', 'aria-live': 'polite' });
    const opNames = ['not', 'and', 'or', 'xor', 'lpar', 'rpar'];
    ui.ops = OPERATORS.map((op, i) => h('button', { class: 'op', title: t(`logic.op_${opNames[i]}`), onclick: () => this.insert(op) }, op));
    ui.eqBox = h('div', { class: 'logic-eq' },
      h('div', { class: 'toolbar' }, ui.text),
      ui.preview,
      h('div', { class: 'toolbar' }, ...ui.ops, h('span', { class: 'steplabel' }, t('logic.syntax'))));
    ui.tableBox = h('div', { class: 'logic-tableedit' });
    ui.kind = select([['min', t('logic.kindMin')], ['dnf', t('logic.kindDnf')]], this.kind, (v) => { this.kind = v; }, { 'aria-label': t('logic.kind') });
    ui.generate = h('button', { class: 'strong', onclick: () => this.generate() }, t('logic.generate'));
    ui.message = h('p', { class: 'status', role: 'status' });
    ui.equations = h('div', { class: 'table-scroll' });
    ui.table = h('div', { class: 'table-scroll logic-tt' });
    ui.svg = s('svg', { role: 'img', 'aria-label': t('pdf.circuit') });
    ui.row = h('p', { class: 'logic-row', 'aria-live': 'polite' });
    ui.play = h('button', { class: 'strong', onclick: () => (this.timer ? this.stop() : this.play()) });
    ui.diagramBox = h('div', { class: 'diagram-box' });
    ui.open = h('button', { onclick: () => this.openInWorkshop() }, t('logic.openWorkshop'));
    root.replaceChildren(h('div', { class: 'logic' },
      h('div', { class: 'panel logic-source' },
        h('div', { class: 'toolbar' }, h('strong', {}, `${t('logic.input')}:`), ui.modeEq, ui.modeTable),
        ui.eqBox, ui.tableBox,
        h('div', { class: 'toolbar' }, ui.generate, h('label', {}, `${t('logic.kind')}: `, ui.kind), ui.open),
        ui.message, ui.equations),
      h('div', { class: 'panel' }, h('h2', {}, t('pdf.truthTable')), ui.table),
      h('div', { class: 'panel logic-schematic' }, h('h2', {}, t('pdf.circuit')), h('div', { class: 'ex-schematic' }, ui.svg)),
      h('div', { class: 'panel logic-run' },
        h('div', { class: 'toolbar' },
          h('strong', {}, `${t('logic.run')}:`),
          h('button', { title: t('logic.first'), onclick: () => this.go(0) }, '⏮'),
          h('button', { title: t('logic.back'), onclick: () => this.go(this.k - 1) }, '◀'),
          ui.play,
          h('button', { title: t('logic.forward'), onclick: () => this.go(this.k + 1) }, '▶'),
          h('button', { title: t('logic.last'), onclick: () => this.go(this.steps() - 1) }, '⏭'),
          h('label', {}, `${t('logic.speed')}: `, select(SPEEDS, this.speed, (v) => { this.speed = Number(v); if (this.timer) { this.stop(); this.play(); } }, { 'aria-label': t('logic.speed') })),
          h('label', {}, `${t('logic.order')}: `, select([['binary', t('logic.orderBinary')], ['gray', t('logic.orderGray')]], this.order,
            (v) => { this.order = v; this.prepareRun(); this.go(0); }, { 'aria-label': t('logic.order') }))),
        ui.row, ui.diagramBox)));
    this.diagram = new TimingDiagram(ui.diagramBox, {
      style: app.presentation ? 'beamer' : 'screen', levelNames: app.levelNames, labelMode: 'name', showValue: false, stepLabel: t('diagram.step'),
    });
    this.fillTableEditor();
    this.showPreview();
    this.applyMode();
    if (this.result) this.show(); else this.generate();
  }

  enter() { history.replaceState(null, '', `${location.pathname}${location.search}#logic`); }
  leave() { this.stop(); }
  resize() { this.renderRun(); }

  setMode(mode) {
    this.mode = mode;
    this.applyMode();
  }

  applyMode() {
    if (!this.ui) return;
    this.ui.modeEq.setAttribute('aria-pressed', String(this.mode === 'equation'));
    this.ui.modeTable.setAttribute('aria-pressed', String(this.mode === 'table'));
    this.ui.eqBox.hidden = this.mode !== 'equation';
    this.ui.tableBox.hidden = this.mode !== 'table';
    this.ui.kind.parentElement.hidden = this.mode !== 'table';
  }

  // the typed equations as written in class: NOT as a bar (the page observer draws it)
  showPreview() {
    if (!this.ui?.preview) return;
    const lines = fromBars(this.text ?? '').split(/[;\n]/).map((x) => x.trim()).filter(Boolean);
    this.ui.preview.textContent = lines.join('   ·   ');
  }

  insert(op) {
    const ta = this.ui.text;
    const a = ta.selectionStart ?? ta.value.length;
    const b = ta.selectionEnd ?? a;
    ta.value = ta.value.slice(0, a) + op + ta.value.slice(b);
    ta.selectionStart = ta.selectionEnd = a + op.length;
    this.text = ta.value;
    this.showPreview();
    ta.focus();
  }

  // ----- truth-table editor ---------------------------------------------------
  fillTableEditor() {
    const app = this.app;
    const t = (k, ...a) => app.t(k, ...a);
    const sp = this.spec;
    const n = sp.inputs.length;
    const names = app.levelNames;
    const nIn = select([1, 2, 3, 4, 5].map((v) => [v, String(v)]), n, (v) => this.resizeSpec(Number(v), sp.outputs.length), { 'aria-label': t('logic.nInputs') });
    const nOut = select([1, 2, 3].map((v) => [v, String(v)]), sp.outputs.length, (v) => this.resizeSpec(n, Number(v)), { 'aria-label': t('logic.nOutputs') });
    const nameField = (list, i) => h('input', {
      type: 'text', value: list[i], size: 3, 'aria-label': t('logic.name'),
      onchange: (e) => { list[i] = e.target.value.trim() || list[i]; this.fillTableEditor(); },
    });
    const cell = (j, r) => {
      const v = sp.cols[j][r];
      return h('td', {}, h('button', {
        class: `ttcell v${v}`, title: t('logic.cellTip'),
        onclick: () => {
          const next = { 0: '1', 1: 'x', x: '0' }[v];
          sp.cols[j] = sp.cols[j].slice(0, r) + next + sp.cols[j].slice(r + 1);
          this.fillTableEditor();
        },
      }, v === 'x' ? '×' : names[Number(v)]));
    };
    const rows = [];
    for (let r = 0; r < 2 ** n; r++) {
      rows.push(h('tr', {}, sp.inputs.map((_, i) => h('td', {}, names[(r >> (n - 1 - i)) & 1])), sp.outputs.map((_, j) => cell(j, r))));
    }
    this.ui.tableBox.replaceChildren(
      h('div', { class: 'toolbar' }, h('label', {}, `${t('logic.nInputs')}: `, nIn), h('label', {}, `${t('logic.nOutputs')}: `, nOut),
        h('button', { onclick: () => { sp.cols = sp.cols.map((c) => '0'.repeat(c.length)); this.fillTableEditor(); } }, t('logic.clearTable'))),
      h('p', { class: 'steplabel' }, t('logic.tableHint')),
      h('div', { class: 'table-scroll logic-tt' }, h('table', { class: 'tt' },
        h('thead', {}, h('tr', {}, sp.inputs.map((_, i) => h('th', {}, nameField(sp.inputs, i))), sp.outputs.map((_, j) => h('th', {}, nameField(sp.outputs, j))))),
        h('tbody', {}, rows))));
  }

  resizeSpec(n, m) {
    const sp = this.spec;
    const letters = 'ABCDEF';
    sp.inputs = Array.from({ length: n }, (_, i) => sp.inputs[i] ?? letters[i]);
    sp.outputs = Array.from({ length: m }, (_, j) => sp.outputs[j] ?? (m === 1 ? 'Q' : `Q${j + 1}`));
    if (m > 1 && sp.outputs[0] === 'Q') sp.outputs[0] = 'Q1';
    sp.cols = sp.outputs.map((_, j) => {
      const old = sp.cols[j] ?? '';
      return old.length === 2 ** n ? old : '0'.repeat(2 ** n);
    });
    this.fillTableEditor();
  }

  // ----- results --------------------------------------------------------------
  generate() {
    const app = this.app;
    try {
      const r = this.mode === 'equation' ? fromEquations(this.text) : fromTable(this.spec.inputs, this.spec.outputs, this.spec.cols, this.kind);
      this.setResult(r.circuit, r.equations.map((e) => format(e.ast)), this.mode === 'equation' ? 'equation' : 'table');
      if (this.mode === 'equation') {
        // keep the table editor in step with the equation
        const n = r.table.inputs.length;
        if (n >= 1 && n <= 5 && r.table.outputs.length <= 3) {
          this.spec = { inputs: [...r.table.inputs], outputs: [...r.table.outputs], cols: r.table.outputs.map((_, j) => r.table.out.map((row) => String(row[j])).join('')) };
          this.fillTableEditor();
        }
      }
      this.message = '';
    } catch (err) {
      if (!(err instanceof LogicError)) throw err;
      const where = err.pos >= 0 ? ` ${app.t('logic.atPos', err.pos + 1)}` : '';
      this.message = app.t(err.key, ...err.args) + where;
      if (this.ui && err.pos >= 0 && this.mode === 'equation') { this.ui.text.focus(); this.ui.text.setSelectionRange(err.pos, err.pos + 1); }
    }
    if (this.ui) this.ui.message.textContent = this.message;
    if (this.result) this.show();
  }

  // a circuit from the workshop or the workbench (combinational only)
  showCircuit(circuit) {
    if (!isCombinational(circuit) || !truthTable(circuit).valid) return false;
    const tt = truthTable(circuit);
    this.setResult(circuit, tt.outputs.map((id) => expression(circuit, id)), 'circuit');
    this.message = '';
    if (this.ui) { this.ui.message.textContent = ''; this.show(); }
    return true;
  }

  setResult(circuit, given, origin) {
    this.stop();
    const tt = truthTable(circuit);
    // generated circuits may hold constant inputs: they are not table columns
    const keep = tt.inputs.map((id) => circuit.inputs.find((i) => i.id === id)?.type !== 'const');
    const cols = keep.map((k, i) => (k ? i : -1)).filter((i) => i >= 0);
    const table = { inputs: cols.map((i) => tt.inputs[i]), inputNames: cols.map((i) => tt.inputNames[i]), outputs: tt.outputs, outputNames: tt.outputNames, in: [], out: [] };
    const n = cols.length;
    const seen = new Map();
    tt.in.forEach((row, r) => {
      const key = cols.map((i) => row[i]).join('');
      // constant inputs keep their value in the circuit: take the matching rows
      const constOk = tt.inputs.every((id, i) => keep[i] || row[i] === (circuit.inputs.find((x) => x.id === id).value ? 1 : 0));
      if (constOk && !seen.has(key)) seen.set(key, tt.out[r]);
    });
    for (let r = 0; r < 2 ** n; r++) {
      const bits = Array.from({ length: n }, (_, i) => (r >> (n - 1 - i)) & 1);
      table.in.push(bits);
      table.out.push(seen.get(bits.join('')) ?? tt.out[0]);
    }
    const lines = table.outputs.map((id, j) => {
      const values = table.out.map((row) => String(row[j])).join('');
      return {
        name: table.outputNames[j], given: given[j] ?? '',
        dnf: format(sumOfProducts(canonical(values, n), table.inputNames)),
        min: format(sumOfProducts(minimize(values, n), table.inputNames)),
      };
    });
    this.result = { circuit, table, lines, origin };
    this.prepareRun();
    this.k = 0;
  }

  prepareRun() {
    if (!this.result) return;
    const { circuit, table } = this.result;
    const n = table.inputs.length;
    this.sequence = rowOrder(n, this.order);
    const stim = {};
    table.inputs.forEach((id, i) => { stim[id] = this.sequence.map((r) => (r >> (n - 1 - i)) & 1).join(''); });
    this.sim = simulate(circuit, stim, this.sequence.length);
    this.net = compile(circuit);
  }

  steps() { return this.sequence?.length ?? 0; }

  show() {
    if (!this.ui || !this.result) return;
    const app = this.app;
    const t = (k, ...a) => app.t(k, ...a);
    const { circuit, table, lines } = this.result;
    const names = app.levelNames;
    // a table has no "given" equation: only the normal form and the simplified one
    const given = this.result.origin !== 'table';
    this.ui.equations.replaceChildren(h('table', { class: 'tt logic-lines' },
      h('thead', {}, h('tr', {}, h('th', {}, ''), given ? h('th', {}, this.result.origin === 'circuit' ? t('logic.fromCircuit') : t('logic.given')) : null,
        h('th', {}, t('logic.dnf')), h('th', {}, t('logic.min')))),
      h('tbody', {}, lines.map((l) => h('tr', {}, h('th', {}, l.name), given ? h('td', {}, l.given) : null, h('td', {}, l.dnf), h('td', {}, h('strong', {}, l.min)))))));
    const head = [...table.inputNames, ...table.outputNames];
    this.rows = table.in.map((r, i) => h('tr', {}, [...r, ...table.out[i]].map((v, c) => h('td', { class: c >= r.length ? 'out' : '' }, names[v])), h('td', { class: 'mark' })));
    this.ui.table.replaceChildren(h('table', { class: 'tt' }, h('thead', {}, h('tr', {}, head.map((x) => h('th', {}, x)), h('th', {}, ''))), h('tbody', {}, this.rows)));
    this.geo = drawSchematic(this.ui.svg, circuit);
    this.ui.open.disabled = false;
    this.go(this.k);
  }

  // ----- running through the table --------------------------------------------
  play() {
    if (!this.result) return;
    if (this.k >= this.steps() - 1) this.go(0);
    this.timer = setInterval(() => {
      if (this.k >= this.steps() - 1) { this.stop(); return; }
      this.go(this.k + 1);
    }, this.speed);
    this.updatePlay();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.updatePlay();
  }

  updatePlay() {
    if (!this.ui) return;
    this.ui.play.textContent = this.timer ? `⏸ ${this.app.t('logic.pause')}` : `▶ ${this.app.t('logic.play')}`;
  }

  go(k) {
    if (!this.result) return;
    this.k = Math.max(0, Math.min(this.steps() - 1, k));
    this.renderRun();
  }

  renderRun() {
    if (!this.ui || !this.result || !this.sim) return;
    const app = this.app;
    const names = app.levelNames;
    const { table } = this.result;
    const k = this.k;
    const row = this.sequence[k];
    const prevRow = k > 0 ? this.sequence[k - 1] : -1;
    const out = table.out[row];
    const prevOut = prevRow >= 0 ? table.out[prevRow] : null;
    this.rows?.forEach((tr, i) => {
      tr.classList.toggle('current', i === row);
      tr.classList.toggle('done', this.sequence.slice(0, k).includes(i) && i !== row);
      const changed = i === row && prevOut ? table.outputNames.filter((_, j) => out[j] !== prevOut[j]) : [];
      tr.lastChild.textContent = i === row ? (changed.length ? '◀ ⚡' : '◀') : '';
    });
    // keep the current row visible inside the table box (never scroll the page)
    const box = this.ui.table;
    const tr = this.rows?.[row];
    if (tr && box.scrollHeight > box.clientHeight) {
      const top = tr.offsetTop - box.firstChild.offsetTop;
      if (top < box.scrollTop + 30) box.scrollTop = Math.max(0, top - 30);
      else if (top + tr.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top + tr.offsetHeight - box.clientHeight;
    }
    updateLevels(this.geo, this.net, this.sim.matrix[k], this.sim.counters[k], names);
    // text: which input changed, which output changed
    const n = table.inputs.length;
    const bits = (r) => Array.from({ length: n }, (_, i) => (r >> (n - 1 - i)) & 1);
    const now = bits(row);
    const parts = [app.t('logic.rowText', k + 1, this.steps(), table.inputNames.map((x, i) => `${x} = ${names[now[i]]}`).join(', '),
      table.outputNames.map((x, j) => `${x} = ${names[out[j]]}`).join(', '))];
    if (prevRow >= 0) {
      const before = bits(prevRow);
      const ins = table.inputNames.filter((_, i) => before[i] !== now[i]);
      const outs = table.outputNames.map((x, j) => (out[j] !== prevOut[j] ? `${x}: ${names[prevOut[j]]} → ${names[out[j]]}` : '')).filter(Boolean);
      parts.push(app.t('logic.changedIn', ins.join(', ')));
      parts.push(outs.length ? app.t('logic.changedOut', outs.join(', ')) : app.t('logic.unchangedOut'));
    }
    this.ui.row.replaceChildren(...parts.map((p, i) => h(i === 2 && prevRow >= 0 && p.includes('→') ? 'strong' : 'span', {}, p)));
    // diagram grows step by step; the current step is marked
    const traces = this.sim.traces.map((tr) => ({ ...tr, values: tr.values.slice(0, k + 1), hatch: tr.hatch?.slice(0, k + 1) }));
    this.diagram.set({ levelNames: names });
    this.diagram.setState(traces, k + 1, [0, this.steps()], k);
    this.updatePlay();
  }

  openInWorkshop() {
    if (!this.result) return;
    this.stop();
    this.app.views.workshop.loadCircuit(this.result.circuit);
    this.app.selectTab('workshop');
  }

  // direct link #logic=<equation>
  route(text) {
    this.mode = 'equation';
    this.text = text;
    if (this.ui) { this.ui.text.value = text; this.showPreview(); this.applyMode(); }
    this.generate();
  }
}

