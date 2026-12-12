// Printable documents (protocol, worksheet, solution, result sheet) for the browser's
// print dialog ("Save as PDF"). Same content as +dw/+export/protocol.m and worksheet.m.
import { simulate } from '../core/sim.js';
import { registry, blockParams } from '../core/blocks.js';
import { truthTable, expression, checkTraces, checkTable, checkEquation, findSolutionText } from '../core/exercise.js';
import { TimingDiagram } from './diagram.js';
import { drawSchematic } from './schematic.js';
import { h, s } from './dom.js';

function header(app, kind, title, meta, showFields) {
  const fields = showFields ? h('table', { class: 'fields' }, h('tr', {},
    ['school', 'class', 'name', 'date'].map((f) => h('td', {}, h('span', {}, `${app.t(`pdf.${f}`)}: `), meta[f] || '\u00a0')))) : null;
  return h('header', { class: 'doc-head' }, h('div', { class: 'doc-kind' }, kind), h('h1', {}, title), fields);
}

function schematic(circuit) {
  const svg = s('svg', { class: 'schematic print' });
  drawSchematic(svg, circuit);
  return h('div', { class: 'doc-figure' }, svg);
}

function diagram(app, result, options) {
  // drawn at the width of an A4 text column (680 px); the print style scales it to the page
  const box = h('div', { class: 'doc-diagram', style: { position: 'absolute', left: '-10000px', width: '680px' } });
  document.body.append(box);
  const d = new TimingDiagram(box, { style: 'screen', showValue: false, levelNames: app.levelNames, stepLabel: app.t('diagram.step'), ...options });
  d.setState(options.traces ?? result.traces, result.steps, [0, result.steps]);
  box.remove();
  box.removeAttribute('style');
  return box;
}

function ttTable(app, tt, values, wrong) {
  const names = app.levelNames;
  return h('table', { class: 'tt doc-tt' },
    h('thead', {}, h('tr', {}, [...tt.inputNames, ...tt.outputNames].map((n) => h('th', {}, n)))),
    h('tbody', {}, tt.in.map((row, r) => h('tr', {},
      row.map((v) => h('td', {}, names[v])),
      values[r].map((v, c) => h('td', { class: wrong?.[r]?.[c] ? 'bad' : '' }, Number.isFinite(v) ? names[v] : '\u00a0'))))));
}

function blockList(app, circuit) {
  const rows = [];
  for (const i of circuit.inputs) rows.push([i.id, app.t(`inputType.${i.type}`), i.type === 'clock' ? clockText(app, i) : '', i.name]);
  for (const b of circuit.blocks) {
    const def = registry[b.type];
    const p = blockParams(def, b);
    const params = def.params.map((sp) => {
      const v = p[sp.name];
      if (v === null || (Array.isArray(v) && !v.length)) return '';
      return `${app.t(`param.${sp.name}`)}${app.t('param.colon')}${sp.kind === 'enum' ? app.t(`param.${sp.name}_${v}`) : Array.isArray(v) ? v.join(', ') : v}`;
    }).filter(Boolean).join('; ');
    rows.push([b.id, app.t(`block.${b.type}`), params, '']);
  }
  for (const o of circuit.outputs) rows.push([o.id, app.t('param.lamp'), '', o.name]);
  return h('table', { class: 'doc-list' },
    h('thead', {}, h('tr', {}, ['colId', 'colType', 'colParams', 'colName'].map((c) => h('th', {}, app.t(`pdf.${c}`))))),
    h('tbody', {}, rows.map((r) => h('tr', {}, r.map((v) => h('td', {}, v))))));
}

// "Periode 3, Schritte auf 1: 2" – same text and limits as the MATLAB block list
function clockText(app, input) {
  const period = Math.max(2, Math.round(Number(input.period ?? 2)));
  const high = Math.min(Math.max(1, Math.round(Number(input.high ?? 1))), period - 1);
  return `${app.t('param.period')} ${period}, ${app.t('param.high')}${app.t('param.colon')}${high}`;
}

export function protocolDoc(app, circuit, result, meta, labelMode = 'both') {
  const parts = [header(app, app.t('pdf.protocol'), meta.title || app.pick(circuit.title) || app.t('pdf.protocol'), meta, true)];
  parts.push(h('h2', {}, app.t('pdf.circuit')), schematic(circuit));
  // block list and (equation, truth table) side by side, so that the protocol fits one page
  const left = h('div', {}, h('h2', {}, app.t('pdf.blockList')), blockList(app, circuit));
  const tt = truthTable(circuit);
  if (tt.valid) {
    const right = h('div', {}, h('h2', {}, app.t('pdf.equation')),
      tt.outputs.map((id, i) => h('p', { class: 'eq' }, `${tt.outputNames[i]} = ${expression(circuit, id)}`)),
      h('h2', {}, app.t('pdf.truthTable')), ttTable(app, tt, tt.out));
    parts.push(h('div', { class: 'cols' }, left, right));
  } else {
    parts.push(left);
  }
  parts.push(h('h2', {}, app.t('diagram.title')), diagram(app, result, { labelMode }));
  if (result.unstable.some(Boolean) || result.forbidden.some((r) => r.some(Boolean))) parts.push(h('p', { class: 'small' }, app.t('diagram.hatchLegend')));
  parts.push(h('h2', {}, app.t('pdf.observations')), h('div', { class: 'lines' }));
  return parts;
}

export function worksheetDoc(app, ex, meta, { solution = false, answer = null } = {}) {
  const result = simulate(ex.circuit, ex.stimulus);
  const task = ex.task;
  const kind = solution ? app.t('pdf.solution') : answer ? app.t('pdf.result') : app.t('pdf.worksheet');
  const title = ex.id ? `${app.t('pdf.exercise', ex.id)} – ${app.pick(ex.title)}` : app.pick(ex.title);
  const parts = [header(app, kind, title, meta, !solution)];
  if (!solution && app.pick(ex.text)) parts.push(h('h2', {}, app.t('pdf.task')), h('p', {}, app.pick(ex.text)));
  if (answer?.points) parts.push(h('p', { class: 'eq' }, app.t('exercise.points', answer.points[0], answer.points[1])));
  const buildOnly = task.build && !task.faulty;
  const find = (task.find?.length ?? 0) > 0;       // the circuit would give the answer away
  if (find && !solution) {
    // no circuit: the diagram is the whole information
  } else if (solution || !buildOnly) {
    parts.push(h('h2', {}, app.t('pdf.circuit')), schematic(!solution && task.faulty ? task.faulty : ex.circuit));
  } else if (!answer) {
    parts.push(h('h2', {}, app.t('pdf.circuit')), h('p', { class: 'small' }, app.t('pdf.buildHint')),
      schematic({ ...ex.circuit, blocks: [], wires: [], probes: [] }));
  }
  const tt = truthTable(ex.circuit);
  if (tt.valid && (task.table || task.build || task.faulty)) {
    parts.push(h('h2', {}, app.t('pdf.truthTable')));
    if (answer && task.table && answer.table) parts.push(ttTable(app, tt, answer.table, checkTable(ex, answer.table).wrong));
    else parts.push(ttTable(app, tt, solution || task.faulty ? tt.out : tt.out.map((r) => r.map(() => NaN))));
  }
  const hasTraces = task.draw.length || task.counters.length;
  if ((hasTraces || solution || find || !tt.valid) && result.steps > 0 && (hasTraces || Object.keys(ex.stimulus).length)) {
    parts.push(h('h2', {}, app.t('diagram.title')));
    if (answer && find && answer.find?.trim()) {
      const check = checkEquation(ex, answer.find);
      const traces = [];
      const wrong = {};
      for (const t of result.traces) {
        traces.push(t);
        const got = check.got[t.id];
        if (!got) continue;
        traces.push({ ...t, id: `${t.id}_eq`, name: app.t('exercise.findYours', t.name), label: app.t('exercise.findYours', t.label ?? t.name), hatch: t.hatch.map(() => false), values: [...got].map(Number) });
        wrong[`${t.id}_eq`] = check.wrong[t.id];
      }
      parts.push(diagram(app, result, { labelMode: 'name', traces, wrong }), h('p', { class: 'small' }, app.t('pdf.wrongLegend')));
    } else if (solution || !hasTraces) parts.push(diagram(app, result, { labelMode: 'name' }));
    else if (answer) {
      const check = checkTraces(ex, answer.traces);
      const traces = result.traces.map((t) => {
        const given = answer.traces[t.id];
        if (task.draw.includes(t.id)) return { ...t, hatch: t.hatch.map(() => false), values: t.values.map((_, k) => (given?.[k] === '1' ? 1 : given?.[k] === '0' ? 0 : NaN)) };
        if (task.counters.includes(t.id) && t.kind === 'bus') return { ...t, hatch: t.hatch.map(() => false), values: t.values.map((_, k) => given?.[k] ?? NaN) };
        return t;
      });
      parts.push(diagram(app, result, { labelMode: 'name', traces, guides: task.draw, wrong: check.wrong }), h('p', { class: 'small' }, app.t('pdf.wrongLegend')));
    } else {
      let hint = app.t('pdf.drawHint');
      for (const id of task.counters) hint += ` ${app.t('pdf.counterHint', `${id} · Z`)}`;
      parts.push(h('p', { class: 'small' }, hint), diagram(app, result, { labelMode: 'name', blank: [...task.draw, ...task.counters], guides: task.draw }));
    }
  }
  if (find) {
    parts.push(h('h2', {}, app.t(solution ? 'pdf.equation' : 'exercise.findLabel')));
    if (solution) parts.push(...findSolutionText(ex, result).split('\n').map((x) => h('p', { class: 'eq' }, x)));
    else if (answer?.find) {
      const check = checkEquation(ex, answer.find);
      parts.push(...answer.find.split(/[;\n]/).filter((x) => x.trim()).map((x) => h('p', { class: 'eq' }, x.trim())),
        h('p', { class: 'small' }, check.error ? app.t(check.error.key, ...check.error.args) : app.t('exercise.points', check.points, check.maxPoints)));
    } else {
      parts.push(...task.find.map((id) => h('p', { class: 'eq find-line' }, `${ex.circuit.outputs.find((o) => o.id === id).name} = `)));
    }
  }
  const hints = app.pick(ex.hints) ?? [];
  if (solution && hints.length) parts.push(h('h2', {}, app.t('pdf.explanation')), h('ul', {}, hints.map((x) => h('li', {}, x))));
  if (app.pick(ex.practice)) parts.push(h('h2', {}, app.t('pdf.practice')), h('p', {}, app.pick(ex.practice)));
  return parts;
}

export function printDocument(app, parts) {
  const area = document.getElementById('print-area');
  const school = app.config?.school ? h('div', { class: 'doc-school' }, app.config.school) : null;
  const doc = h('article', { class: 'doc' }, school, parts, h('footer', { class: 'doc-foot' }, `${app.t('app.title')} ${app.version}`));
  area.replaceChildren(doc);
  fitToPage(area, doc);
  window.print();
}

// Printable text area of the A4 page set in print.css (210 x 297 mm minus the margins).
export const PAGE = { width: 177, height: 265 };

/**
 * Scale the document so that it fills at most one A4 page. The area is laid out
 * off screen at the width of the text area and measured; a document that is too
 * tall is shrunk with CSS zoom (text and graphics alike, nothing is cut off).
 * Never below half size: a document that does not fit even then (very large
 * own circuits) keeps half size and continues on a second page.
 * Returns the factor used (1 = fits without scaling).
 */
export function fitToPage(area, doc) {
  const mm = 96 / 25.4;
  const saved = area.getAttribute('style');
  Object.assign(area.style, { display: 'block', position: 'absolute', left: '-10000px', top: '0', width: `${PAGE.width}mm` });
  const height = (f) => {
    doc.style.setProperty('--doc-fit', String(f));
    return doc.getBoundingClientRect().height / mm;
  };
  let fit = 1;
  if (height(1) > PAGE.height) {
    // largest factor that still fits, found by bisection (the height does not
    // shrink exactly in proportion, because text reflows into wider lines)
    let lo = 0.5, hi = 1;     // below half size print is no longer readable
    for (let round = 0; round < 10; round++) {
      const mid = (lo + hi) / 2;
      if (height(mid) <= PAGE.height) lo = mid; else hi = mid;
    }
    // at half size the rest continues on a second page (only for very large own circuits)
    fit = Math.floor(lo * 1000) / 1000;
    height(fit);
  }
  if (saved === null) area.removeAttribute('style'); else area.setAttribute('style', saved);
  doc.dataset.fit = String(fit);
  return fit;
}
