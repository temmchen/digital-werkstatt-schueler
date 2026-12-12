// Area "Übungen": catalogue by level, task text, hints, automatic check (as +dw/+ui/Exercises.m).
// The solution always comes from the simulator. Nothing about the student is stored.
import { simulate, signalString, counterValues } from '../core/sim.js';
import { normalizeExercise, truthTable, checkTraces, checkTable, checkEquation, findSolutionText } from '../core/exercise.js';
import { fromBars } from '../core/notation.js';
import { TimingDiagram } from './diagram.js';
import { scaffold } from './workshop.js';
import { worksheetDoc, printDocument } from './printdoc.js';
import { h, s, select } from './dom.js';
import { drawSchematic } from './schematic.js';

export class Exercises {
  constructor(app) {
    this.app = app;
    this.items = app.catalog.exercises;
    this.level = 1;
    this.current = null;
    this.results = new Map();       // this session only
    this.cache = new Map();
  }

  build(root) {
    const app = this.app;
    const t = (k) => app.t(k);
    const levels = [...new Set(this.items.map((x) => x.level))];
    const ui = {};
    ui.level = select(levels.map((l) => [l, t(`exercise.level${l}`)]), this.level, (v) => this.setLevel(Number(v)), { 'aria-label': t('exercise.level1').split(' ')[0] });
    ui.list = h('ul', { class: 'exlist' });
    ui.title = h('h2', { class: 'extitle' });
    ui.text = h('div', { class: 'extext' });
    ui.hintButton = h('button', { onclick: () => this.showHint() });
    ui.check = h('button', { class: 'strong', onclick: () => this.check() }, t('exercise.check'));
    ui.solution = h('button', { onclick: () => this.showSolution() }, t('exercise.showSolution'));
    ui.reset = h('button', { onclick: () => this.resetAnswer() }, t('exercise.reset'));
    ui.open = h('button', { class: 'strong', onclick: () => this.openInWorkshop() }, t('exercise.openWorkshop'));
    ui.score = h('span', { class: 'score', role: 'status' });
    ui.hints = h('div', { class: 'hints' });
    ui.task = h('div');
    this.ui = ui;
    root.replaceChildren(h('div', { class: 'exercises' },
      h('div', { class: 'panel' }, ui.level, ui.list),
      h('div', {}, ui.title, ui.text,
        h('div', { class: 'toolbar' }, ui.hintButton, ui.check, ui.solution, ui.reset, ui.open,
          h('button', { onclick: () => this.print('worksheet') }, t('exercise.worksheetPdf')),
          h('button', { onclick: () => this.print('solution') }, t('exercise.solutionPdf')),
          h('button', { onclick: () => this.print('result') }, t('exercise.resultPdf')), ui.score),
        ui.hints, ui.task)));
    this.fillList();
    if (this.current) this.render();
    else if (this.items.length) this.select(this.items[0].id);
  }

  resize() { this.diagram?.render(); }

  enter() { if (this.current) history.replaceState(null, '', `${location.pathname}${location.search}#exercise=${this.current.id}`); }

  async load(id) {
    if (!this.cache.has(id)) {
      const item = this.items.find((x) => x.id === id);
      if (!item) throw new Error(`Unknown exercise "${id}".`);
      const raw = await (await fetch(`${this.app.shared}/exercises/${item.file}`)).json();
      this.cache.set(id, normalizeExercise(raw, item.file));
    }
    return this.cache.get(id);
  }

  setLevel(level) {
    this.level = level;
    const first = this.items.find((x) => x.level === level);
    if (first) this.select(first.id);
  }

  async select(id) {
    // the latest choice wins, even if an earlier file arrives later (direct links at start)
    const token = (this.selectToken = (this.selectToken ?? 0) + 1);
    const ex = await this.load(id);
    if (token !== this.selectToken) return;
    this.current = ex;
    this.level = this.current.level;
    this.solution = simulate(this.current.circuit, this.current.stimulus);
    this.hintsShown = 0;
    this.resetAnswer();
  }

  resetAnswer() {
    const ex = this.current;
    this.answer = {};
    for (const id of ex.task.draw) this.answer[id] = '?'.repeat(this.solution.steps);
    for (const id of ex.task.counters) this.answer[id] = new Array(this.solution.steps).fill(NaN);
    this.findText = '';
    this.findChecked = null;
    this.tableAnswer = ex.task.table ? truthTable(ex.circuit).out.map((r) => r.map(() => NaN)) : null;
    this.checked = null;
    this.tableChecked = null;
    this.selectedCell = null;
    this.render();
  }

  setTraceValue(id, k, value) {
    if (k < 0 || k >= this.solution.steps) return;
    const a = this.answer[id];
    if (typeof a === 'string') this.answer[id] = a.slice(0, k) + value + a.slice(k + 1);
    else a[k] = value;
    this.checked = null;
    this.updateDiagram();
  }

  showHint() {
    const hints = this.app.pick(this.current.hints) ?? [];
    this.hintsShown = Math.min(hints.length, this.hintsShown + 1);
    this.renderHints();
  }

  check() {
    const ex = this.current;
    let points = 0;
    let maxPoints = 0;
    if (ex.task.draw.length || ex.task.counters.length) {
      this.checked = checkTraces(ex, this.answer);
      points += this.checked.points;
      maxPoints += this.checked.maxPoints;
    }
    if (ex.task.find.length) {
      this.findChecked = checkEquation(ex, this.findText);
      points += this.findChecked.points;
      maxPoints += this.findChecked.maxPoints;
      this.renderFind();
    }
    if (ex.task.table) {
      this.tableChecked = checkTable(ex, this.tableAnswer);
      points += this.tableChecked.points;
      maxPoints += this.tableChecked.maxPoints;
    }
    if (maxPoints > 0) this.reportResult(ex.id, points, maxPoints);
    this.updateDiagram();
    this.updateTable();
    return [points, maxPoints];
  }

  showSolution() {
    const ex = this.current;
    for (const id of ex.task.draw) this.answer[id] = signalString(this.solution, id);
    for (const id of ex.task.counters) this.answer[id] = counterValues(this.solution, id);
    if (ex.task.table) this.tableAnswer = truthTable(ex.circuit).out.map((r) => r.slice());
    if (ex.task.find.length) {
      this.findText = findSolutionText(ex, this.solution);
      this.findChecked = null;
      if (this.findInput) this.findInput.value = this.findText;
      this.renderFind();
    }
    this.checked = null;
    this.tableChecked = null;
    this.updateDiagram();
    this.updateTable();
    if (this.ui) this.ui.score.textContent = this.app.t('exercise.solutionShown');
  }

  openInWorkshop() {
    const ex = this.current;
    const ws = this.app.workshop;
    if (ex.task.build || ex.task.faulty) ws.loadCircuit(scaffold(ex), { ex, kind: ex.task.faulty ? 'fault' : 'build' });
    else {
      ws.loadCircuit(ex.circuit, { ex, kind: 'demo' });
      ws.setMode('sim');
    }
    this.app.selectTab('workshop');
  }

  reportResult(id, points, maxPoints) {
    this.results.set(id, [points, maxPoints]);
    this.fillList();
    this.renderScore();
  }

  print(kind) {
    const meta = this.app.exportView.meta();
    const opts = kind === 'solution' ? { solution: true }
      : kind === 'result' ? { answer: { traces: this.answer, table: this.tableAnswer, find: this.findText, points: this.results.get(this.current.id) } } : {};
    printDocument(this.app, worksheetDoc(this.app, this.current, meta, opts));
  }

  // ----- rendering ---------------------------------------------------------
  fillList() {
    if (!this.ui) return;
    this.ui.level.value = this.level;
    this.ui.list.replaceChildren(...this.items.filter((x) => x.level === this.level).map((x) => {
      const r = this.results.get(x.id);
      const mark = r ? `  ${r[0]}/${r[1]}${r[0] === r[1] ? ' ✓' : ''}` : '';
      return h('li', {}, h('button', { 'aria-current': String(this.current?.id === x.id), onclick: () => this.select(x.id) },
        `${x.id} (${x.type}) ${this.app.pick(x.title)}${mark}`));
    }));
  }

  render() {
    if (!this.ui || !this.current) return;
    const app = this.app;
    const t = (k) => app.t(k);
    const ex = this.current;
    this.fillList();
    if (app.current === 'exercises') history.replaceState(null, '', `${location.pathname}${location.search}#exercise=${ex.id}`);
    this.ui.title.textContent = `${app.t('pdf.exercise', ex.id)} – ${app.pick(ex.title)}`;
    this.ui.text.replaceChildren(h('p', {}, app.pick(ex.text)), h('p', {}, h('em', {}, `${t('pdf.practice')}: `), app.pick(ex.practice)));
    this.renderHints();
    const find = ex.task.find.length > 0;
    const hasTraces = ex.task.draw.length || ex.task.counters.length;
    const checkable = hasTraces || ex.task.table || find;
    this.ui.check.disabled = !checkable;
    this.ui.solution.disabled = !checkable;
    this.ui.reset.disabled = !checkable;
    this.ui.open.disabled = !(ex.task.build || ex.task.faulty || ex.task.free || !checkable);
    const parts = [];
    this.diagram = null;
    this.tableBox = null;
    if (checkable && !find && !(ex.task.build && !ex.task.faulty)) {
      // the circuit belongs to the task (as on the worksheet): which flip-flop is "the upper one" etc.
      const svg = s('svg', { role: 'img', 'aria-label': t('pdf.circuit') });
      parts.push(h('div', { class: 'ex-schematic' }, svg));
      drawSchematic(svg, ex.task.faulty ?? ex.circuit);
    }
    if (hasTraces) {
      this.counterLabel = h('span');
      this.counterInput = h('input', { type: 'number', min: 0, max: 255, step: 1, value: 0, 'aria-label': t('diagram.counterValue'),
        onkeydown: (e) => { if (e.key === 'Enter') this.counterEntered(Number(e.target.value)); } });
      const entry = ex.task.counters.length ? h('span', { class: 'counter-entry' }, this.counterLabel, this.counterInput,
        h('button', { onclick: () => this.counterEntered(Number(this.counterInput.value)) }, t('exercise.enter'))) : null;
      const box = h('div', { class: 'diagram-box' });
      parts.push(h('div', { class: 'toolbar' }, h('span', {}, t('exercise.drawHint')), entry), box);
      this.diagram = new TimingDiagram(box, {
        style: app.presentation ? 'beamer' : 'screen', levelNames: app.levelNames, labelMode: 'name', showValue: false,
        stepLabel: t('diagram.step'), guides: ex.task.draw, onClick: (k, trace, upper) => this.diagramClicked(k, trace, upper),
      });
    }
    if (find) {
      // the diagram is given completely; the student writes the equation
      const box = h('div', { class: 'diagram-box' });
      parts.push(box);
      this.diagram = new TimingDiagram(box, {
        style: app.presentation ? 'beamer' : 'screen', levelNames: app.levelNames, labelMode: 'name', showValue: false,
        stepLabel: t('diagram.step'),
      });
      this.findInput = h('textarea', {
        rows: Math.max(1, ex.task.find.length), spellcheck: 'false', class: 'logic-input', 'aria-label': t('exercise.findLabel'),
        placeholder: ex.task.find.map((id) => `${ex.circuit.outputs.find((o) => o.id === id).name} = …`).join('\n'),
        oninput: (e) => { this.findText = e.target.value; this.findChecked = null; this.renderFind(); },
      });
      this.findInput.value = this.findText;
      const ops = ['¬', '∧', '∨', '⊕', '(', ')'].map((op) => h('button', { class: 'op', onclick: () => {
        const ta = this.findInput;
        const a = ta.selectionStart ?? ta.value.length;
        ta.value = ta.value.slice(0, a) + op + ta.value.slice(ta.selectionEnd ?? a);
        ta.selectionStart = ta.selectionEnd = a + op.length;
        this.findText = ta.value;
        this.findChecked = null;
        this.renderFind();
        ta.focus();
      } }, op));
      this.findPreview = h('div', { class: 'logic-preview', 'aria-live': 'polite' });
      this.findMessage = h('p', { class: 'status', role: 'status' });
      parts.push(h('div', { class: 'find-box' }, h('strong', {}, t('exercise.findLabel')), h('span', { class: 'small' }, t('exercise.findHint')),
        this.findInput, this.findPreview, h('div', { class: 'toolbar' }, ...ops), this.findMessage));
    }
    if (ex.task.table) {
      this.tableBox = h('div', { class: 'table-scroll' });
      parts.push(this.tableBox);
    }
    if (!parts.length) {
      const key = ex.task.free ? 'infoFree' : ex.task.faulty ? 'infoFault' : ex.task.build ? 'infoBuild' : 'infoDemo';
      parts.push(h('p', {}, t(`exercise.${key}`)));
    }
    this.ui.task.replaceChildren(...parts);
    if (!find) { this.findInput = null; this.findPreview = null; }
    requestAnimationFrame(() => { this.updateDiagram(); this.updateTable(); this.renderFind(); });
    this.renderScore();
  }

  renderHints() {
    const hints = this.app.pick(this.current.hints) ?? [];
    this.ui.hints.replaceChildren(...hints.slice(0, this.hintsShown).map((x, i) => h('p', {}, `${this.app.t('exercise.hint')} ${i + 1}: ${x}`)));
    this.ui.hintButton.textContent = `${this.app.t('exercise.hint')} (${this.hintsShown}/${hints.length})`;
    this.ui.hintButton.disabled = !hints.length;
  }

  renderScore() {
    if (!this.ui || !this.current) return;
    const r = this.results.get(this.current.id);
    this.ui.score.textContent = !r ? '' : r[0] === r[1] ? this.app.t('exercise.correct', r[0], r[1]) : this.app.t('exercise.points', r[0], r[1]);
  }

  // equation preview with bars, check message
  renderFind() {
    if (!this.findPreview) return;
    const lines = fromBars(this.findText).split(/[;\n]/).map((x) => x.trim()).filter(Boolean);
    this.findPreview.textContent = lines.join('   ·   ');
    const c = this.findChecked;
    this.findMessage.textContent = !c ? '' : c.error ? this.app.t(c.error.key, ...c.error.args)
      : `${c.passed ? this.app.t('exercise.correct', c.points, c.maxPoints) : this.app.t('exercise.points', c.points, c.maxPoints)} · ${
        this.app.t('exercise.findLegend', this.current.circuit.outputs.find((o) => o.id === this.current.task.find[0]).name)}`;
    this.findMessage.className = `status${c && !c.passed ? ' bad' : ''}`;
    this.updateDiagram();
  }

  answerTraces() {
    const ex = this.current;
    if (ex.task.find.length) {
      // after the check: the course of the student's equation under the given output
      const out = [];
      for (const t of this.solution.traces) {
        out.push(t);
        const got = this.findChecked?.got?.[t.id];
        if (got) out.push({ ...t, id: `${t.id}_eq`, name: this.app.t('exercise.findYours', t.name), label: this.app.t('exercise.findYours', t.label ?? t.name),
          hatch: t.hatch.map(() => false), values: [...got].map(Number) });
      }
      return out;
    }
    return this.solution.traces.map((t) => {
      const a = this.answer[t.id];
      if (ex.task.draw.includes(t.id)) return { ...t, hatch: t.hatch.map(() => false), values: t.values.map((_, k) => (a[k] === '1' ? 1 : a[k] === '0' ? 0 : NaN)) };
      if (ex.task.counters.includes(t.id) && t.kind === 'bus') return { ...t, hatch: t.hatch.map(() => false), values: t.values.map((_, k) => (Number.isFinite(a[k]) ? a[k] : NaN)) };
      return t;
    });
  }

  updateDiagram() {
    if (!this.diagram) return;
    const findWrong = Object.fromEntries(Object.entries(this.findChecked?.wrong ?? {}).filter(([id]) => this.findChecked.got[id]).map(([id, w]) => [`${id}_eq`, w]));
    this.diagram.set({ wrong: { ...(this.checked?.wrong ?? {}), ...findWrong } });
    this.diagram.setState(this.answerTraces(), this.solution.steps, [0, this.solution.steps], this.selectedCell ? this.selectedCell[1] : NaN);
  }

  updateTable() {
    if (!this.tableBox) return;
    const names = this.app.levelNames;
    const tt = truthTable(this.current.circuit);
    const wrong = this.tableChecked?.wrong;
    this.tableBox.replaceChildren(h('table', { class: 'tt' },
      h('thead', {}, h('tr', {}, [...tt.inputNames, ...tt.outputNames, ''].map((n) => h('th', {}, n)))),
      h('tbody', {}, tt.in.map((row, r) => h('tr', {},
        row.map((v) => h('td', {}, names[v])),
        this.tableAnswer[r].map((v, c) => h('td', { class: wrong?.[r][c] ? 'bad' : '' },
          select([['', '–'], [0, names[0]], [1, names[1]]], Number.isFinite(v) ? v : '', (x) => {
            this.tableAnswer[r][c] = x === '' ? NaN : Number(x);
            this.tableChecked = null;
          }, { 'aria-label': `${tt.outputNames[c]} ${r + 1}` }))),
        h('td', {}, !this.tableChecked ? '' : wrong[r].some(Boolean) ? '✗' : '✓'))))));
  }

  diagramClicked(k, trace, upper) {
    const t = this.solution.traces[trace];
    if (!t || k >= this.solution.steps) return;
    const ex = this.current;
    if (ex.task.draw.includes(t.id)) {
      let value = upper ? '1' : '0';
      if (this.answer[t.id][k] === value) value = '?';
      this.selectedCell = null;
      this.setTraceValue(t.id, k, value);
    } else if (ex.task.counters.includes(t.id) && t.kind === 'bus') {
      this.selectedCell = [trace, k];
      this.counterLabel.textContent = this.app.t('exercise.counterAt', k);
      this.counterInput.max = 2 ** t.bits - 1;
      const current = this.answer[t.id][k];
      if (Number.isFinite(current)) this.counterInput.value = current;
      this.counterInput.focus();
      this.updateDiagram();
    }
  }

  counterEntered(value) {
    if (!this.selectedCell || !Number.isFinite(value)) return;
    const [trace, k] = this.selectedCell;
    const id = this.solution.traces[trace].id;
    this.selectedCell = [trace, Math.min(k + 1, this.solution.steps - 1)];
    this.counterLabel.textContent = this.app.t('exercise.counterAt', this.selectedCell[1]);
    this.setTraceValue(id, k, Math.round(value));
  }
}
