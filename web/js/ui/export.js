// Area "Export": protocol, worksheet, solution (print dialog → PDF), diagram as SVG/PNG,
// raw data (CSV), TikZ and the circuit as JSON (as +dw/+ui/ExportView.m).
import { simulate } from '../core/sim.js';
import { circuitToJson } from '../core/circuit.js';
import { toCsv, toTikz } from '../core/export.js';
import { TimingDiagram } from './diagram.js';
import { protocolDoc, worksheetDoc, printDocument } from './printdoc.js';
import { h, select, download, today } from './dom.js';

const KINDS = ['protocol', 'worksheet', 'solution', 'diagramSvg', 'diagramPng', 'csv', 'tikz', 'circuitJson'];

export class ExportView {
  constructor(app) {
    this.app = app;
    this.source = 'workshop';
    this.title = '';
    this.name = '';                 // only for the printout, never stored
    this.date = today('de');
    this.log = [];
  }

  build(root) {
    const app = this.app;
    const t = (k) => app.t(k);
    const meta = app.settings.meta;
    const field = (key, value, fn) => [h('label', { for: `export-${key}` }, t(`export.${key}`)),
      h('input', { type: 'text', id: `export-${key}`, value, onchange: (e) => fn(e.target.value.trim()) })];
    this.logList = h('ul', { class: 'log' });
    root.replaceChildren(h('div', { class: 'export' },
      h('div', { class: 'form' },
        h('label', {}, h('strong', {}, t('export.source'))),
        select(['workshop', 'workbench', 'exercise'].map((x) => [x, t(`export.source_${x}`)]), this.source, (v) => { this.source = v; }),
        ...field('title', this.title, (v) => { this.title = v; }),
        ...field('school', meta.school, (v) => app.setMeta({ ...app.settings.meta, school: v })),
        ...field('class', meta.class, (v) => app.setMeta({ ...app.settings.meta, class: v })),
        ...field('name', this.name, (v) => { this.name = v; }),
        ...field('date', this.date, (v) => { this.date = v; }),
        h('p', { class: 'note' }, t('export.note'))),
      h('div', {},
        h('div', { class: 'buttons' }, KINDS.map((kind) => h('button', { onclick: () => this.runSafely(kind) }, this.label(kind)))),
        h('h2', {}, t('export.result')), this.logList)));
    this.renderLog();
  }

  label(kind) {
    if (kind === 'diagramSvg') return this.app.t('export.diagramPdf').replace('PDF', 'SVG');
    return this.app.t(`export.${kind}`);
  }

  meta() {
    const m = this.app.settings.meta;
    return { school: m.school, class: m.class, name: this.name, date: this.date, title: this.title };
  }

  sourceData() {
    const app = this.app;
    if (this.source === 'workbench') {
      const sim = app.workbench.sim;
      const circuit = { ...sim.circuit, stimulus: sim.stimulus() };
      return { circuit, result: simulate(circuit, circuit.stimulus, sim.steps), ex: null, labelMode: 'name' };
    }
    if (this.source === 'exercise' && app.exercises.current) {
      const ex = app.exercises.current;
      return { circuit: ex.circuit, result: simulate(ex.circuit, ex.stimulus), ex, labelMode: 'name' };
    }
    return { circuit: app.workshop.circuitWithStimulus(), result: app.workshop.currentResult(), ex: null, labelMode: 'both' };
  }

  fileName(kind, ext, circuit, ex) {
    const title = this.title || (ex ? this.app.pick(ex.title) : this.app.pick(circuit.title)) || 'schaltung';
    const slug = title.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'schaltung';
    return `${kind.toLowerCase()}_${slug}_${today()}.${ext}`;
  }

  async run(kind) {
    const app = this.app;
    const { circuit, result, ex, labelMode } = this.sourceData();
    const asExercise = () => ex ?? {
      id: '', title: this.title ? { de: this.title, fr: this.title } : circuit.title, text: { de: '', fr: '' }, practice: { de: '', fr: '' },
      hints: { de: [], fr: [] }, circuit, stimulus: circuit.stimulus ?? {},
      task: { draw: circuit.outputs.map((o) => o.id), counters: result.net.blocks.filter((b) => b.category === 'counter').map((b) => b.id), table: true, build: false, test: {}, faulty: null, free: false, blocks: [] },
    };
    let name;
    switch (kind) {
      case 'protocol': printDocument(app, protocolDoc(app, circuit, result, this.meta(), labelMode)); name = app.t('export.protocol'); break;
      case 'worksheet': printDocument(app, worksheetDoc(app, asExercise(), this.meta())); name = app.t('export.worksheet'); break;
      case 'solution': printDocument(app, worksheetDoc(app, asExercise(), this.meta(), { solution: true })); name = app.t('export.solution'); break;
      case 'csv': name = this.fileName(kind, 'csv', circuit, ex); download(name, toCsv(result, labelMode), 'text/csv'); break;
      case 'tikz': name = this.fileName(kind, 'tex', circuit, ex); download(name, toTikz(result, labelMode), 'text/x-tex'); break;
      case 'circuitJson': name = this.fileName('schaltung', 'json', circuit, ex); download(name, circuitToJson(circuit), 'application/json'); break;
      default: {
        const svgText = this.diagramSvg(result, labelMode);
        if (kind === 'diagramSvg') { name = this.fileName('diagram', 'svg', circuit, ex); download(name, svgText, 'image/svg+xml'); } else {
          name = this.fileName('diagram', 'png', circuit, ex);
          download(name, await this.toPng(svgText), 'image/png');
        }
      }
    }
    this.log.unshift(name);
    this.renderLog();
    return name;
  }

  async runSafely(kind) {
    try { await this.run(kind); } catch (err) { this.app.alert(err.message); }
  }

  diagramSvg(result, labelMode) {
    const box = h('div', { style: { width: `${Math.min(1400, Math.max(420, 120 + result.steps * 26))}px`, position: 'absolute', left: '-9999px' } });
    document.body.append(box);
    const d = new TimingDiagram(box, { labelMode, showValue: false, levelNames: this.app.levelNames, stepLabel: this.app.t('diagram.step') });
    d.setState(result.traces, result.steps, [0, result.steps]);
    const text = d.toSvgText();
    box.remove();
    return text;
  }

  toPng(svgText) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width * 2;
        canvas.height = img.height * 2;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG'))), 'image/png');
      };
      img.onerror = () => reject(new Error('PNG'));
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
    });
  }

  renderLog() {
    if (this.logList) this.logList.replaceChildren(...this.log.map((x) => h('li', {}, `✓ ${x}`)));
  }
}
