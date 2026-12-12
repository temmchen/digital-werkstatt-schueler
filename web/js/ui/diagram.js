// Timing diagram as SVG: the core of the Digital-Werkstatt (same look and rules as
// +dw/+ui/TimingDiagram.m). Rows: inputs, probes and counter buses, outputs.
// Clicking reports (k, trace index, upper half) to onClick.
import { s } from './dom.js';

const STYLES = {
  screen: { font: 13, row: 40, bus: 34, gap: 10, trace: 2.2, label: 120, value: 46, step: 34 },
  beamer: { font: 19, row: 58, bus: 48, gap: 14, trace: 3.4, label: 170, value: 64, step: 48 },
};

export class TimingDiagram {
  constructor(container, options = {}) {
    this.container = container;
    this.opt = {
      style: 'screen', levelNames: '01', labelMode: 'both', showValue: true, busFormat: 'dec',
      blank: [], guides: [], wrong: {}, stepLabel: 'k', onClick: null, ...options,
    };
    this.traces = [];
    this.steps = 0;
    this.view = [0, 16];
    this.cursor = NaN;
    this.svg = s('svg', { class: 'diagram', role: 'img' });
    container.replaceChildren(this.svg);
    this.svg.addEventListener('click', (e) => this.clicked(e));
  }

  set(options) { Object.assign(this.opt, options); }

  setState(traces, steps, view, cursor = NaN) {
    this.traces = traces;
    this.steps = steps;
    if (view) this.view = view;
    this.cursor = cursor;
    this.render();
  }

  label(t) { return this.opt.labelMode === 'name' ? t.name : t.label; }

  busText(v, bits) {
    if (!Number.isFinite(v)) return '';
    if (this.opt.busFormat === 'bin') return v.toString(2).padStart(bits, '0');
    if (this.opt.busFormat === 'hex') return v.toString(16).toUpperCase();
    return String(v);
  }

  rows() {
    const st = STYLES[this.opt.style];
    const out = [];
    let y = 6;
    let group = null;
    this.traces.forEach((t, i) => {
      if (group !== null && t.group !== group) y += st.gap;
      group = t.group;
      const hgt = t.kind === 'bus' ? st.bus : st.row;
      out.push({ i, t, y, h: hgt });
      y += hgt;
    });
    return { rows: out, height: y + st.font + 16 };
  }

  render() {
    const st = STYLES[this.opt.style];
    const width = Math.max(320, this.container.clientWidth || 800);
    const { rows, height } = this.rows();
    const [v0, v1] = this.view;
    const span = Math.max(1, v1 - v0);
    const x0 = st.label;
    const x1 = width - (this.opt.showValue ? st.value : 12);
    const dx = (x1 - x0) / span;
    this.geom = { rows, x0, x1, dx, v0, v1 };
    const svg = this.svg;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    const parts = [];
    parts.push(s('defs', {}, s('pattern', { id: 'hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' },
      s('line', { x1: 0, y1: 0, x2: 0, y2: 6, class: 'hatch-line' }))));
    const xOf = (k) => x0 + (k - v0) * dx;
    // step grid and numbers
    const every = Math.max(1, Math.ceil(st.step / dx));
    for (let k = Math.ceil(v0); k <= v1; k++) {
      parts.push(s('line', { x1: xOf(k), x2: xOf(k), y1: 4, y2: height - st.font - 10, class: 'grid' }));
      if (k < v1 && k % every === 0) {
        parts.push(s('text', { x: xOf(k) + dx / 2, y: height - 6, class: 'step', 'font-size': st.font - 1 }, k));
      }
    }
    parts.push(s('text', { x: x0 - 8, y: height - 6, class: 'step', 'text-anchor': 'end', 'font-size': st.font - 1 }, this.opt.stepLabel));
    const kEnd = Math.min(this.steps, Math.ceil(v1));
    const kStart = Math.max(0, Math.floor(v0));
    for (const r of rows) {
      const t = r.t;
      const blank = this.opt.blank.includes(t.id);
      const guide = this.opt.guides.includes(t.id) && t.kind === 'bit';
      const wrong = this.opt.wrong[t.id];
      const cls = `trace ${t.group}`;
      const yHi = r.y + 8;
      const yLo = r.y + r.h - 8;
      parts.push(s('text', { x: 8, y: (yHi + yLo) / 2 + st.font * 0.35, class: `name ${t.group}`, 'font-size': st.font }, this.label(t)));
      if (t.kind === 'bit') {
        parts.push(s('text', { x: x0 - 6, y: yHi + 4, class: 'lvl', 'font-size': st.font - 3 }, this.opt.levelNames[1]));
        parts.push(s('text', { x: x0 - 6, y: yLo + 4, class: 'lvl', 'font-size': st.font - 3 }, this.opt.levelNames[0]));
      }
      if (guide) parts.push(s('line', { x1: x0, x2: x1, y1: yHi, y2: yHi, class: 'guide' }));
      parts.push(s('line', { x1: x0, x2: x1, y1: r.y + r.h, y2: r.y + r.h, class: 'rowline' }));
      for (let k = kStart; k < kEnd; k++) {
        const v = t.values[k];
        const xa = xOf(k);
        const xb = xOf(k + 1);
        if ((t.hatch?.[k] && !blank) || wrong?.[k]) {
          parts.push(s('rect', { x: xa, y: r.y + 3, width: xb - xa, height: r.h - 6, class: wrong?.[k] ? 'wrong' : 'hatched' }));
        }
        if (this.opt.blank.includes(t.id) || !Number.isFinite(v)) continue;
        if (t.kind === 'bit') {
          const y = v ? yHi : yLo;
          parts.push(s('line', { x1: xa, x2: xb, y1: y, y2: y, class: cls, 'stroke-width': st.trace }));
          const prev = t.values[k - 1];
          if (k > kStart && Number.isFinite(prev) && prev !== v) {
            parts.push(s('line', { x1: xa, x2: xa, y1: yHi, y2: yLo, class: cls, 'stroke-width': st.trace }));
            if (t.arrow && ((t.arrow === 'rising' && v) || (t.arrow === 'falling' && !v))) {
              const ym = (yHi + yLo) / 2;
              const d = v ? -5 : 5;
              parts.push(s('path', { d: `M${xa - 4},${ym - d} L${xa},${ym + d * 0.2} L${xa + 4},${ym - d}`, class: `${cls} arrow`, 'stroke-width': st.trace * 0.8 }));
            }
          }
        } else {
          const same = k > kStart && t.values[k - 1] === v;
          const yA = r.y + 7;
          const yB = r.y + r.h - 7;
          const cut = Math.min(4, (xb - xa) / 3);
          parts.push(s('path', {
            d: same ? `M${xa},${yA} L${xb},${yA} M${xa},${yB} L${xb},${yB}`
              : `M${xa + cut},${yA} L${xb},${yA} M${xa + cut},${yB} L${xb},${yB} M${xa},${(yA + yB) / 2} L${xa + cut},${yA} M${xa},${(yA + yB) / 2} L${xa + cut},${yB}`,
            class: cls, 'stroke-width': st.trace * 0.8, fill: 'none' }));
          let run = 1;
          while (k + run < kEnd && t.values[k + run] === v) run += 1;
          if (!same) {
            const text = this.busText(v, t.bits);
            if (text.length * st.font * 0.62 < run * dx - 4) {
              parts.push(s('text', { x: xa + (run * dx) / 2, y: (yA + yB) / 2 + st.font * 0.35, class: 'bus', 'font-size': st.font - 1 }, text));
            }
          }
        }
      }
      if (this.opt.showValue) {
        const k = Number.isFinite(this.cursor) ? this.cursor : this.steps - 1;
        const v = t.values[k];
        let text = '';
        if (k >= 0 && Number.isFinite(v) && !blank) text = t.kind === 'bus' ? this.busText(v, t.bits) : this.opt.levelNames[v];
        parts.push(s('text', { x: x1 + 10, y: (yHi + yLo) / 2 + st.font * 0.35, class: `value ${t.group}`, 'font-size': st.font }, text));
      }
    }
    parts.push(s('rect', { x: x0, y: 4, width: x1 - x0, height: height - st.font - 14, class: 'frame' }));
    if (Number.isFinite(this.cursor) && this.cursor >= v0 && this.cursor < v1) {
      parts.push(s('rect', { x: xOf(this.cursor), y: 4, width: dx, height: height - st.font - 14, class: 'cursor' }));
    }
    svg.replaceChildren(...parts);
  }

  clicked(e) {
    if (!this.opt.onClick || !this.geom) return;
    const pt = this.svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(this.svg.getScreenCTM().inverse());
    const { rows, x0, x1, dx, v0 } = this.geom;
    if (p.x < x0 || p.x > x1) return;
    const k = Math.floor(v0 + (p.x - x0) / dx);
    const row = rows.find((r) => p.y >= r.y && p.y < r.y + r.h);
    this.opt.onClick(k, row ? row.i : -1, row ? p.y < row.y + row.h / 2 : false);
  }

  toSvgText() {
    const clone = this.svg.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const style = s('style', {}, DIAGRAM_CSS);
    clone.insertBefore(style, clone.firstChild);
    return new XMLSerializer().serializeToString(clone);
  }
}

// Inline style for exported SVG and PNG files (same values as css/style.css).
export const DIAGRAM_CSS = `
text { font-family: Helvetica, Arial, sans-serif; fill: #262626; }
.grid { stroke: #9e9e9e; stroke-width: .6; stroke-dasharray: 3 3; }
.rowline { stroke: #d0d0d0; stroke-width: .6; }
.frame { fill: none; stroke: #595959; stroke-width: 1; }
.trace { fill: none; stroke-linecap: square; }
.input { stroke: #14519e; fill: #14519e; }
.probe { stroke: #383838; fill: #383838; }
.output { stroke: #8e1b6b; fill: #8e1b6b; }
.trace.arrow { fill: none; }
text.name, text.value { stroke: none; font-weight: bold; }
.lvl { text-anchor: end; fill: #777; }
.step { text-anchor: middle; fill: #555; }
.bus { text-anchor: middle; stroke: none; fill: #262626; }
.hatched { fill: url(#hatch); }
.hatch-line { stroke: #bf1a1a; stroke-width: 1.4; }
.wrong { fill: rgba(220, 40, 40, .22); stroke: #c62828; stroke-width: 1; }
.guide { stroke: #bbb; stroke-dasharray: 1 3; }
.cursor { fill: rgba(142, 27, 107, .10); stroke: #8e1b6b; stroke-width: 1; }
`;
