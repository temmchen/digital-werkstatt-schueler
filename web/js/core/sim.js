// Simulation core: compile, step, simulate. Bit-identical to +dw/+sim in MATLAB.
// Model (docs/de/Simulationsmodell.md): time steps k = 0, 1, 2, ...; in each step the
// inputs are applied and delta cycles run, all blocks evaluated at the same
// time from the previous delta cycle. 200 cycles without a stable state mark
// the step as unstable; signals that changed in the last 8 cycles are hatched.
// Edges are changes of the clock pin between two delta cycles; none in k = 0.
// Negated inputs are hidden NOT blocks with a delta delay of their own.
import { registry, blockParams, SimError } from './blocks.js';
import { normalizeCircuit } from './circuit.js';

export const MAX_DELTA = 200;
export const WATCH = 8;

export function compile(source) {
  const circuit = normalizeCircuit(source);
  const net = { circuit, inputs: circuit.inputs, nIn: circuit.inputs.length };
  const names = circuit.inputs.map((s) => s.id);
  const index = new Map(names.map((n, i) => [n, i + 1]));
  const blocks = [];
  for (const blk of circuit.blocks) {
    const def = registry[blk.type];
    if (!def) throw new SimError('dw:sim:unknownBlock', `Unknown block type "${blk.type}" (block ${blk.id}).`);
    const p = blockParams(def, blk);
    const pins = def.pins(p);
    const neg = pins.in.map((_, j) => Array.isArray(p.negated) && p.negated.includes(j + 1));
    const first = names.length + 1;
    for (const o of pins.out) {
      names.push(`${blk.id}.${o}`);
      index.set(names.at(-1), names.length);
    }
    index.set(blk.id, first);
    blocks.push({
      id: blk.id, type: blk.type, category: def.category, p, def,
      inPins: pins.in, outPins: pins.out, inIdx: pins.in.map(() => 0), neg,
      outIdx: pins.out.map((_, j) => first + j),
    });
  }
  const blockIndex = new Map(blocks.map((b, i) => [b.id, i]));
  const outIds = circuit.outputs.map((s) => s.id);
  const outSrc = outIds.map(() => 0);
  for (const wire of circuit.wires) {
    if (!index.has(wire.from)) throw new SimError('dw:sim:badWire', `Wire source "${wire.from}" does not exist.`);
    const src = index.get(wire.from);
    const parts = String(wire.to).split('.');
    if (parts.length === 1) {
      const j = outIds.indexOf(parts[0]);
      if (j < 0) throw new SimError('dw:sim:badWire', `Wire target "${wire.to}" does not exist.`);
      outSrc[j] = src;
    } else {
      const b = blockIndex.get(parts[0]);
      const pin = b === undefined ? -1 : blocks[b].inPins.indexOf(parts[1]);
      if (pin < 0) throw new SimError('dw:sim:badWire', `Wire target "${wire.to}" does not exist.`);
      blocks[b].inIdx[pin] = src;
    }
  }
  const nVisible = blocks.length;
  for (let b = 0; b < nVisible; b++) {
    blocks[b].neg.forEach((isNeg, pin) => {
      if (!isNeg) return;
      const id = `${blocks[b].id}.~${blocks[b].inPins[pin]}`;
      names.push(id);
      blocks.push({
        id, type: 'not', category: 'hidden', p: {}, def: registry.not, inPins: ['1'], outPins: ['Q'],
        inIdx: [blocks[b].inIdx[pin]], neg: [false], outIdx: [names.length],
      });
      blocks[b].inIdx[pin] = names.length;
    });
  }
  const probeSrc = circuit.probes.map((pr) => index.get(pr.source) ?? 0);
  const open = [];
  for (const blk of blocks) {
    if (blk.category === 'hidden') {
      if (blk.inIdx[0] === 0) open.push(blk.id.replace('.~', '.'));
      continue;
    }
    blk.inIdx.forEach((v, j) => { if (v === 0) open.push(`${blk.id}.${blk.inPins[j]}`); });
  }
  outSrc.forEach((v, j) => { if (v === 0) open.push(outIds[j]); });
  return Object.assign(net, { blocks, nB: blocks.length, nVisible, sigNames: names, nSig: names.length, index, outSrc, probeSrc, open });
}

export function reset(net) {
  // Signal indices are 1-based as in MATLAB; slot 0 is unused.
  return {
    k: -1,
    sig: new Array(net.nSig + 1).fill(false),
    mem: net.blocks.map((b) => b.def.init(b.p)),
    lastIn: net.blocks.map((b) => b.inIdx.map(() => false)),
  };
}

export function step(net, state, levels) {
  const k = state.k + 1;
  const allowEdge = k > 0;
  let sig = state.sig.slice();
  for (let i = 0; i < net.nIn; i++) sig[i + 1] = Boolean(levels[i]);
  let mem = state.mem.slice();
  const lastIn = state.lastIn.map((a) => a.slice());
  const forbidden = new Array(net.nB).fill(false);
  const moving = new Array(net.nSig + 1).fill(false);
  let stable = false;
  for (let delta = 1; delta <= MAX_DELTA; delta++) {
    const newSig = sig.slice();
    const newMem = mem.slice();
    for (let b = 0; b < net.nB; b++) {
      const blk = net.blocks[b];
      const inp = blk.inIdx.map((s) => (s > 0 ? sig[s] : false));
      const r = blk.def.evaluate(blk.p, mem[b], inp, lastIn[b], allowEdge);
      newMem[b] = r.state;
      forbidden[b] = r.forbidden;
      blk.outIdx.forEach((s, j) => { newSig[s] = Boolean(r.out[j]); });
      lastIn[b] = inp;
    }
    let same = newMem.every((m, b) => m === mem[b]);
    for (let s = 1; same && s <= net.nSig; s++) if (newSig[s] !== sig[s]) same = false;
    if (same) { stable = true; break; }
    if (delta > MAX_DELTA - WATCH) for (let s = 1; s <= net.nSig; s++) if (newSig[s] !== sig[s]) moving[s] = true;
    sig = newSig;
    mem = newMem;
  }
  const rec = {
    sig: sig.slice(1),
    unstable: !stable,
    unstableSig: moving.slice(1).map((m) => m && !stable),
    forbidden,
    count: net.blocks.map((b, i) => (b.category === 'counter' ? mem[i] : NaN)),
  };
  return [{ k, sig, mem, lastIn }, rec];
}

export function inputLevel(input, pattern, k) {
  pattern = pattern ?? '';
  if (k < pattern.length) return pattern[k] === '1';
  switch (input.type) {
    case 'clock': {
      const period = input.period != null ? Math.max(2, Math.round(input.period)) : 2;
      let high = input.high != null ? Math.round(input.high) : 1;
      high = Math.min(Math.max(high, 1), period - 1);
      return k % period >= period - high;
    }
    case 'const': return input.value != null && Number(input.value) !== 0;
    case 'pushbutton_nc': return true;
    case 'pushbutton_no': return false;
    default: return pattern.length > 0 && pattern.at(-1) === '1';
  }
}

export function simulate(source, stimulus, nSteps) {
  const net = compile(source);
  const circuit = net.circuit;
  if (!stimulus || Object.keys(stimulus).length === 0) stimulus = circuit.stimulus;
  const patterns = net.inputs.map((inp) => String(stimulus[inp.id] ?? ''));
  const longest = Math.max(0, ...patterns.map((p) => p.length));
  if (!nSteps) nSteps = circuit.steps || longest || 16;
  const matrix = [];
  const unstable = [];
  const unstableSig = [];
  const forbidden = [];
  const counters = [];
  let state = reset(net);
  for (let k = 0; k < nSteps; k++) {
    const levels = net.inputs.map((inp, i) => inputLevel(inp, patterns[i], k));
    const [s, rec] = step(net, state, levels);
    state = s;
    matrix.push(rec.sig);
    unstable.push(rec.unstable);
    unstableSig.push(rec.unstableSig);
    forbidden.push(rec.forbidden);
    counters.push(rec.count);
  }
  const result = { steps: nSteps, sigNames: net.sigNames, matrix, unstable, unstableSig, forbidden, counters, net, state };
  result.traces = buildTraces(net, matrix, unstableSig, forbidden, counters);
  return result;
}

export function buildTraces(net, matrix, unstableSig, forbidden, counters) {
  // Ordered traces: inputs, probes, counter buses, outputs (as +dw/+sim/buildTraces.m).
  const circuit = net.circuit;
  const n = matrix.length;
  const col = (src) => matrix.map((row) => (row[src - 1] ? 1 : 0));
  const arrow = new Array(net.nSig + 1).fill('');
  const owner = new Array(net.nSig + 1).fill(-1);
  net.blocks.forEach((blk, b) => {
    blk.outIdx.forEach((s) => { owner[s] = b; });
    if (blk.category === 'counter' && blk.inIdx[0] > 0) arrow[blk.inIdx[0]] = blk.p.edge;
  });
  const none = () => new Array(n).fill(false);
  const hatchOf = (src) => {
    if (src <= net.nIn) return none();
    return matrix.map((_, k) => unstableSig[k][src - 1] || (owner[src] >= 0 && forbidden[k][owner[src]]));
  };
  const traces = [];
  const add = (id, name, group, kind, values, hatch, arrowKind, bits) => traces.push({
    id, name, label: id === name ? id : `${id} · ${name}`, group, kind, values, hatch, arrow: arrowKind, bits,
  });
  circuit.inputs.forEach((inp, i) => add(inp.id, inp.name, 'input', 'bit', col(i + 1), none(), arrow[i + 1], 1));
  circuit.probes.forEach((pr, i) => {
    const src = net.probeSrc[i];
    if (src > 0) add(pr.id, pr.name, 'probe', 'bit', col(src), hatchOf(src), arrow[src], 1);
    else add(pr.id, pr.name, 'probe', 'bit', new Array(n).fill(0), none(), '', 1);
  });
  net.blocks.forEach((blk, b) => {
    if (blk.category !== 'counter') return;
    add(blk.id, 'Z', 'probe', 'bus', counters.map((r) => r[b]),
      matrix.map((_, k) => blk.outIdx.some((s) => unstableSig[k][s - 1])), '', blk.p.bits);
  });
  circuit.outputs.forEach((out, i) => {
    const src = net.outSrc[i];
    if (src > 0) add(out.id, out.name, 'output', 'bit', col(src), hatchOf(src), '', 1);
    else add(out.id, out.name, 'output', 'bit', new Array(n).fill(0), none(), '', 1);
  });
  return traces;
}

export function signalString(result, name) {
  const net = result.net;
  let src;
  const o = net.circuit.outputs.findIndex((s) => s.id === name);
  if (o >= 0) src = net.outSrc[o];
  else if (net.index.has(name)) src = net.index.get(name);
  else {
    const p = net.circuit.probes.findIndex((s) => s.id === name);
    if (p < 0) throw new SimError('dw:sim:unknownSignal', `Unknown signal "${name}".`);
    src = net.probeSrc[p];
  }
  if (src === 0) return '0'.repeat(result.steps);
  return result.matrix.map((row) => (row[src - 1] ? '1' : '0')).join('');
}

export function counterValues(result, blockId) {
  const b = result.net.blocks.findIndex((x) => x.id === blockId);
  return result.counters.map((r) => r[b]);
}
