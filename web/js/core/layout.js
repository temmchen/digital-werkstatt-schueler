// Geometry of a circuit diagram in grid units (x right, y down). Same as +dw/+draw/layout.m.
import { registry, blockParams } from './blocks.js';
import { normalizeCircuit } from './circuit.js';
import { route } from './route.js';

export const TERMINAL_W = 2.5;
export const BLOCK_W = 3;
export const STUB = 0.5;
const has = (v) => v !== undefined && v !== null && v !== '';

export function layout(source) {
  const circuit = normalizeCircuit(source);
  const pinOut = new Map();
  const pinIn = new Map();
  const blocks = [];
  let autoY = 1;
  let maxX = 6;
  for (const blk of circuit.blocks) {
    const def = registry[blk.type];
    const p = blockParams(def, blk);
    const pins = def.pins(p);
    const h = Math.max(pins.in.length, pins.out.length) + 1;
    let x = 7;
    let y = autoY;
    if (has(blk.x) && has(blk.y)) { x = blk.x; y = blk.y; }
    autoY = Math.max(autoY, y + h + 1);
    maxX = Math.max(maxX, x);
    const neg = pins.in.map((_, j) => Array.isArray(p.negated) && p.negated.includes(j + 1));
    blocks.push({ id: blk.id, type: blk.type, def, p, x, y, w: BLOCK_W, h, inPins: pins.in, outPins: pins.out, neg });
    pins.in.forEach((pin, j) => pinIn.set(`${blk.id}.${pin}`, [x - STUB, y + j + 1]));
    pins.out.forEach((pin, j) => pinOut.set(`${blk.id}.${pin}`, [x + BLOCK_W + STUB, y + j + 1]));
    pinOut.set(blk.id, [x + BLOCK_W + STUB, y + 1]);
  }
  const inputs = circuit.inputs.map((inp, i) => {
    const x = has(inp.x) && has(inp.y) ? inp.x : 0;
    const y = has(inp.x) && has(inp.y) ? inp.y : 2 + 3 * i;
    pinOut.set(inp.id, [x + TERMINAL_W, y]);
    return { id: inp.id, name: inp.name, type: inp.type, x, y, w: TERMINAL_W };
  });
  const outputs = circuit.outputs.map((out, i) => {
    const x = has(out.x) && has(out.y) ? out.x : maxX + BLOCK_W + 4;
    const y = has(out.x) && has(out.y) ? out.y : 2 + 3 * i;
    pinIn.set(out.id, [x, y]);
    return { id: out.id, name: out.name, x, y, w: TERMINAL_W };
  });
  let xs = [...inputs.map((e) => e.x - 1.3), ...outputs.map((e) => e.x + TERMINAL_W + 1.3),
    ...blocks.map((e) => e.x - STUB), ...blocks.map((e) => e.x + BLOCK_W + STUB)];
  let ys = [...inputs.flatMap((e) => [e.y - 0.5, e.y + 0.5]), ...outputs.flatMap((e) => [e.y - 0.5, e.y + 0.5]),
    ...blocks.map((e) => e.y - 0.7), ...blocks.map((e) => e.y + e.h)];
  if (xs.length === 0) { xs = [0, 10]; ys = [0, 5]; }
  const { paths: wires, failed } = route(inputs, outputs, blocks, circuit.wires, pinOut, pinIn);

  // junction dots: points of one net from which wires run in three or more directions
  const dots = [];
  const eps = 1e-9;
  const sources = [...new Set(circuit.wires.map((w) => w.from))];
  for (const src of sources) {
    const segs = [];
    circuit.wires.forEach((w, i) => {
      if (w.from !== src) return;
      const path = wires[i];
      for (let j = 0; j < path.length - 1; j++) segs.push([...path[j], ...path[j + 1]]);
    });
    if (segs.length < 3) continue;
    const seen = new Map();
    for (const s of segs) for (const pt of [[s[0], s[1]], [s[2], s[3]]]) seen.set(`${pt[0]},${pt[1]}`, pt);
    const points = [...seen.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const pt of points) {
      const dirs = [false, false, false, false];
      for (const s of segs) {
        const x1 = Math.min(s[0], s[2]); const x2 = Math.max(s[0], s[2]);
        const y1 = Math.min(s[1], s[3]); const y2 = Math.max(s[1], s[3]);
        if (Math.abs(y1 - y2) < eps && Math.abs(pt[1] - y1) < eps) {
          dirs[0] ||= x1 < pt[0] - eps && x2 >= pt[0] - eps;
          dirs[1] ||= x2 > pt[0] + eps && x1 <= pt[0] + eps;
        } else if (Math.abs(x1 - x2) < eps && Math.abs(pt[0] - x1) < eps) {
          dirs[2] ||= y1 < pt[1] - eps && y2 >= pt[1] - eps;
          dirs[3] ||= y2 > pt[1] + eps && y1 <= pt[1] + eps;
        }
      }
      if (dirs.filter(Boolean).length >= 3) dots.push(pt);
    }
  }
  const all = wires.flat();
  const ex = [...xs, ...all.map((p) => p[0])];
  const ey = [...ys, ...all.map((p) => p[1])];
  return {
    circuit, inputs, outputs, blocks, wires, dots, failed, pinOut, pinIn,
    extent: [Math.min(...ex) - 0.3, Math.min(...ey) - 0.3, Math.max(...ex) + 0.3, Math.max(...ey) + 0.4],
  };
}
