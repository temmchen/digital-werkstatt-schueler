// Function block diagram with IEC 60617 symbols as SVG (same drawing as +dw/+draw/schematic.m).
// Grid units: x right, y down. 1 unit = U SVG units.
import { s } from './dom.js';
import { layout } from '../core/layout.js';

const U = 20;

export function drawSchematic(svg, circuit, opt = {}) {
  opt = { extent: null, grid: false, selected: '', armed: '', open: false, ...opt };
  const geo = layout(circuit);
  const ext = opt.extent ?? geo.extent;
  geo.extent = ext;
  svg.setAttribute('viewBox', `${ext[0] * U} ${ext[1] * U} ${(ext[2] - ext[0]) * U} ${(ext[3] - ext[1]) * U}`);
  svg.setAttribute('class', 'schematic');
  const P = (x) => +(x * U).toFixed(2);
  const parts = [];
  const handles = { wires: [], levels: [], lamps: [], inputs: [], counts: [] };
  const sel = (id) => (opt.selected === id ? ' selected' : '');

  if (opt.grid) {
    let d = '';
    for (let x = Math.ceil(ext[0]); x <= Math.floor(ext[2]); x++) {
      for (let y = Math.ceil(ext[1]); y <= Math.floor(ext[3]); y++) d += `M${P(x)},${P(y)}h0.01`;
    }
    parts.push(s('path', { d, class: 'griddots' }));
  }
  geo.wires.forEach((path, w) => {
    const d = path.map((p, i) => `${i ? 'L' : 'M'}${P(p[0])},${P(p[1])}`).join('');
    const el = s('path', { d, class: `wire${opt.selected === `wire:${w}` ? ' selected' : ''}${geo.failed[w] ? ' failed' : ''}` });
    handles.wires.push(el);
    parts.push(el);
  });
  for (const pt of geo.dots) parts.push(s('circle', { cx: P(pt[0]), cy: P(pt[1]), r: 2.2, class: 'dot' }));
  const sources = [...new Set(geo.circuit.wires.map((w) => w.from))];
  for (const src of sources) {
    if (!geo.pinOut.has(src)) continue;
    const pos = geo.pinOut.get(src);
    const el = s('text', { x: P(pos[0] + 0.12), y: P(pos[1] - 0.3), class: 'level' });
    handles.levels.push({ el, source: src });
    parts.push(el);
  }
  if (opt.armed) {
    const pos = geo.pinOut.get(opt.armed) ?? geo.pinIn.get(opt.armed);
    if (pos) parts.push(s('circle', { cx: P(pos[0]), cy: P(pos[1]), r: 6, class: 'armed' }));
  }
  const targets = new Set(geo.circuit.wires.map((w) => w.to));

  for (const e of geo.inputs) {
    const { x, y } = e;
    const box = s('path', { d: `M${P(x)},${P(y - 0.4)}H${P(x + e.w - 0.35)}L${P(x + e.w)},${P(y)}L${P(x + e.w - 0.35)},${P(y + 0.4)}H${P(x)}Z`, class: `terminal${sel(e.id)}` });
    handles.inputs.push({ el: box, id: e.id });
    parts.push(box,
      s('text', { x: P(x + (e.w - 0.2) / 2), y: P(y), class: 'tname' }, e.name),
      s('text', { x: P(x - 0.2), y: P(y), class: 'tid', 'text-anchor': 'end' }, e.id));
  }
  for (const e of geo.outputs) {
    const { x, y } = e;
    const box = s('path', { d: `M${P(x)},${P(y)}L${P(x + 0.35)},${P(y - 0.4)}H${P(x + e.w)}V${P(y + 0.4)}H${P(x + 0.35)}Z`, class: `terminal${sel(e.id)}` });
    handles.lamps.push({ el: box, id: e.id });
    parts.push(box,
      s('text', { x: P(x + 0.2 + (e.w - 0.2) / 2), y: P(y), class: 'tname' }, e.name),
      s('text', { x: P(x + e.w + 0.2), y: P(y), class: 'tid', 'text-anchor': 'start' }, e.id));
  }
  for (const e of geo.blocks) {
    const { x, y } = e;
    const isCounter = e.def.category === 'counter';
    const isFlipflop = e.def.category === 'flipflop';
    parts.push(s('rect', { x: P(x), y: P(y), width: P(e.w), height: P(e.h), class: `block${sel(e.id)}` }),
      s('text', { x: P(x), y: P(y - 0.15), class: 'tid', 'text-anchor': 'start', style: 'dominant-baseline:alphabetic' }, e.id));
    e.inPins.forEach((pin, j) => {
      const py = y + j + 1;
      const negated = e.neg[j] || (isCounter && j === 0 && e.p.edge === 'falling');
      if (negated) {
        parts.push(s('line', { x1: P(x - 0.5), x2: P(x - 0.36), y1: P(py), y2: P(py), class: 'pin' }),
          s('circle', { cx: P(x - 0.18), cy: P(py), r: P(0.18), class: 'neg' }));
      } else parts.push(s('line', { x1: P(x - 0.5), x2: P(x), y1: P(py), y2: P(py), class: 'pin' }));
      if (opt.open && !targets.has(`${e.id}.${pin}`)) parts.push(s('text', { x: P(x - 0.62), y: P(py), class: 'openpin', 'text-anchor': 'end' }, '×'));
      let label = '';
      let offset = 0.22;
      if (isFlipflop) {
        label = pin;
        if ((e.p.priority === 'reset' && pin === 'R') || (e.p.priority === 'set' && pin === 'S')) label += '1';
      } else if (isCounter) {
        if (j === 0) {
          parts.push(s('path', { d: `M${P(x)},${P(py - 0.25)}L${P(x + 0.4)},${P(py)}L${P(x)},${P(py + 0.25)}`, class: 'pin' }));
          offset = 0.55;
          label = e.def.direction > 0 ? '+' : '−';
        } else label = pin;
      }
      if (label) parts.push(s('text', { x: P(x + offset), y: P(py), class: 'plabel', 'text-anchor': 'start' }, label));
    });
    e.outPins.forEach((name, j) => {
      const py = y + j + 1;
      if (e.type === 'not' || name === 'NQ') {
        parts.push(s('circle', { cx: P(x + e.w + 0.18), cy: P(py), r: P(0.18), class: 'neg' }),
          s('line', { x1: P(x + e.w + 0.36), x2: P(x + e.w + 0.5), y1: P(py), y2: P(py), class: 'pin' }));
      } else parts.push(s('line', { x1: P(x + e.w), x2: P(x + e.w + 0.5), y1: P(py), y2: P(py), class: 'pin' }));
      let label = '';
      if (isFlipflop) label = 'Q';
      else if (isCounter) label = name === 'GE' ? `≥${e.p.threshold}` : name;
      if (label) parts.push(s('text', { x: P(x + e.w - 0.22), y: P(py), class: 'plabel', 'text-anchor': 'end' }, label));
    });
    if (isCounter) {
      const header = e.p.modulo === 2 ** e.p.bits ? `CTR${e.p.bits}` : `CTR DIV ${e.p.modulo}`;
      const count = s('text', { x: P(x + e.w / 2), y: P(y + e.h - 0.45), class: 'count' });
      handles.counts.push({ el: count, id: e.id });
      parts.push(s('text', { x: P(x + e.w / 2), y: P(y + 0.42), class: 'header' }, header), count);
    } else if (!isFlipflop) {
      parts.push(s('text', { x: P(x + e.w / 2), y: P(y + e.h / 2), class: 'symbol' }, e.def.symbol));
    }
  }
  for (const pr of geo.circuit.probes) {
    const pos = geo.pinOut.get(pr.source);
    if (!pos) continue;
    parts.push(s('line', { x1: P(pos[0]), x2: P(pos[0] + 0.25), y1: P(pos[1]), y2: P(pos[1] + 0.55), class: `probe${sel(pr.id)}` }),
      s('text', { x: P(pos[0] + 0.3), y: P(pos[1] + 0.62), class: `probe${sel(pr.id)}`, 'text-anchor': 'start' }, `◆ ${pr.name}`));
  }
  svg.replaceChildren(...parts);
  geo.handles = handles;
  geo.svg = svg;
  return geo;
}

export function updateLevels(geo, net, sig, counts, levelNames) {
  // sig: stable values (array without the unused slot 0) or null (edit mode).
  const live = Array.isArray(sig);
  const val = (name) => live && net.index.has(name) && sig[net.index.get(name) - 1];
  geo.circuit.wires.forEach((w, i) => geo.handles.wires[i]?.classList.toggle('on', Boolean(val(w.from))));
  for (const h of geo.handles.levels) h.el.textContent = live && net.index.has(h.source) ? levelNames[val(h.source) ? 1 : 0] : '';
  for (const h of geo.handles.lamps) {
    const j = net.circuit.outputs.findIndex((o) => o.id === h.id);
    h.el.classList.toggle('lit', live && j >= 0 && net.outSrc[j] > 0 && sig[net.outSrc[j] - 1]);
  }
  for (const h of geo.handles.inputs) h.el.classList.toggle('high', Boolean(val(h.id)));
  for (const h of geo.handles.counts) {
    const b = net.blocks.findIndex((x) => x.id === h.id);
    h.el.textContent = live && b >= 0 && Number.isFinite(counts?.[b]) ? String(counts[b]) : '';
  }
}

export function svgPoint(svg, event) {
  // Grid coordinates of a pointer event.
  const pt = svg.createSVGPoint();
  pt.x = event.clientX;
  pt.y = event.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM().inverse());
  return [p.x / U, p.y / U];
}

export function bodies(geo) {
  // Bounding boxes [id, [x1, y1, x2, y2]] of all elements (as Workshop.bodies in MATLAB).
  return [
    ...geo.inputs.map((e) => [e.id, [e.x - 1.2, e.y - 0.5, e.x + e.w - 0.2, e.y + 0.5]]),
    ...geo.outputs.map((e) => [e.id, [e.x + 0.2, e.y - 0.5, e.x + e.w + 1.2, e.y + 0.5]]),
    ...geo.blocks.map((e) => [e.id, [e.x, e.y - 0.6, e.x + e.w, e.y + e.h]]),
  ];
}

export function hitTest(geo, p) {
  const blockIds = new Set(geo.blocks.map((b) => b.id));
  let best = 0.45;
  let hit = { kind: 'none', id: '', name: '', index: -1 };
  for (const [map, kind] of [[geo.pinOut, 'outpin'], [geo.pinIn, 'inpin']]) {
    for (const [name, pos] of map) {
      if (blockIds.has(name)) continue;
      const d = Math.hypot(pos[0] - p[0], pos[1] - p[1]);
      if (d < best) { best = d; hit = { kind, id: '', name, index: -1 }; }
    }
  }
  if (hit.kind !== 'none') return hit;
  for (const [id, r] of bodies(geo)) {
    if (p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3]) return { kind: 'element', id, name: '', index: -1 };
  }
  for (const pr of geo.circuit.probes) {
    const pos = geo.pinOut.get(pr.source);
    if (pos && Math.abs(p[0] - pos[0] - 0.6) < 0.9 && Math.abs(p[1] - pos[1] - 0.62) < 0.35) return { kind: 'element', id: pr.id, name: '', index: -1 };
  }
  for (let w = 0; w < geo.wires.length; w++) {
    const path = geo.wires[w];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i]; const b = path[i + 1];
      const ab = [b[0] - a[0], b[1] - a[1]];
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / Math.max(ab[0] ** 2 + ab[1] ** 2, 1e-12)));
      if (Math.hypot(p[0] - a[0] - t * ab[0], p[1] - a[1] - t * ab[1]) < 0.3) return { kind: 'wire', id: '', name: '', index: w };
    }
  }
  return hit;
}

export const SCHEMATIC_CSS = `
text { font-family: Helvetica, Arial, sans-serif; dominant-baseline: central; }
.wire { fill: none; stroke: #111; stroke-width: 1.4; stroke-linejoin: miter; }
.wire.on { stroke: #8e1b6b; stroke-width: 3.6; }
.wire.failed { stroke: #c00; stroke-dasharray: 4 3; }
.wire.selected { stroke: #d97300; stroke-width: 3.6; }
.dot { fill: #111; }
.terminal { fill: #fff; stroke: #111; stroke-width: 1.4; }
.terminal.high { fill: #cce5ff; }
.terminal.lit { fill: #ffd935; }
.terminal.selected, .block.selected { stroke: #d97300; stroke-width: 3.4; }
.block { fill: #fff; stroke: #111; stroke-width: 1.9; }
.pin { fill: none; stroke: #111; stroke-width: 1.4; }
.neg { fill: #fff; stroke: #111; stroke-width: 1.4; }
.tname { font-size: 12.3px; font-weight: bold; text-anchor: middle; fill: #111; }
.tid { font-size: 10px; fill: #8e1b6b; }
.plabel { font-size: 11.2px; fill: #111; }
.symbol { font-size: 16px; font-weight: bold; text-anchor: middle; fill: #111; }
.header { font-size: 11.2px; font-weight: bold; text-anchor: middle; fill: #111; }
.count { font-size: 16px; font-weight: bold; text-anchor: middle; fill: #8e1b6b; }
.level { font-size: 11px; font-weight: bold; fill: #8e1b6b; }
.openpin { font-size: 13px; font-weight: bold; fill: #c00; }
.armed { fill: #d97300; opacity: .8; }
.probe { stroke: #111; stroke-width: 1.2; font-size: 10px; fill: #111; }
text.probe { stroke: none; }
.probe.selected { stroke: #d97300; fill: #d97300; }
.griddots { stroke: #b8b8b8; stroke-width: 2.4; stroke-linecap: round; }
`;
