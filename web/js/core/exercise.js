// Exercises: combinational test, truth table, checks. Same rules as +dw/+exercise.
import { compile, simulate, signalString, counterValues } from './sim.js';
import { normalizeCircuit } from './circuit.js';

export function isCombinational(circuit) {
  const net = compile(circuit);
  if (net.blocks.some((b) => b.category === 'flipflop' || b.category === 'counter')) return false;
  const owner = new Array(net.nSig + 1).fill(-1);
  net.blocks.forEach((b, i) => b.outIdx.forEach((s) => { owner[s] = i; }));
  const state = new Array(net.nB).fill(0);
  const visit = (v) => {
    state[v] = 1;
    for (const s of net.blocks[v].inIdx) {
      const u = s > 0 ? owner[s] : -1;
      if (u < 0) continue;
      if (state[u] === 1 || (state[u] === 0 && visit(u))) return true;
    }
    state[v] = 2;
    return false;
  };
  for (let b = 0; b < net.nB; b++) if (state[b] === 0 && visit(b)) return false;
  return true;
}

export function truthTable(source) {
  const circuit = normalizeCircuit(source);
  const n = circuit.inputs.length;
  const tt = {
    valid: false,
    inputs: circuit.inputs.map((s) => s.id), outputs: circuit.outputs.map((s) => s.id),
    inputNames: circuit.inputs.map((s) => s.name), outputNames: circuit.outputs.map((s) => s.name),
    in: [], out: [],
  };
  if (n < 1 || n > 6 || !isCombinational(circuit)) return tt;
  const rows = 2 ** n;
  const stim = {};
  for (let r = 0; r < rows; r++) tt.in.push(Array.from({ length: n }, (_, i) => (r >> (n - 1 - i)) & 1));
  tt.inputs.forEach((id, i) => { stim[id] = tt.in.map((row) => row[i]).join(''); });
  const result = simulate(circuit, stim, rows);
  const cols = tt.outputs.map((id) => signalString(result, id));
  tt.out = tt.in.map((_, r) => cols.map((c) => (c[r] === '1' ? 1 : 0)));
  tt.valid = !result.unstable.some(Boolean);
  return tt;
}

export function normalizeExercise(raw, file = '') {
  if (raw.format !== 'digital-werkstatt-exercise/1') throw new Error(`Unsupported exercise format "${raw.format}".`);
  const ex = structuredClone(raw);
  ex.file = file;
  ex.circuit = normalizeCircuit(ex.circuit);
  if (!ex.stimulus) ex.stimulus = {};
  ex.circuit.stimulus = ex.stimulus;
  const task = { draw: [], counters: [], table: false, build: false, test: {}, faulty: null, free: false, blocks: [], locked: [] };
  for (const [k, v] of Object.entries(ex.task ?? {})) task[k] = ['draw', 'counters', 'blocks', 'locked'].includes(k) ? [].concat(v) : v;
  if (task.faulty) task.faulty = normalizeCircuit(task.faulty);
  ex.task = task;
  if (!ex.hints) ex.hints = { de: [], fr: [] };
  return ex;
}

export function checkTraces(ex, answer) {
  const result = simulate(ex.circuit, ex.stimulus);
  const res = { wrong: {}, points: 0, maxPoints: 0, passed: false, solution: {} };
  for (const id of ex.task.draw) {
    const expected = signalString(result, id);
    const a = String(answer[id] ?? '');
    const wrong = [...expected].map((e, k) => (a[k] ?? '?') !== e);
    res.wrong[id] = wrong;
    res.solution[id] = expected;
    res.points += wrong.filter((w) => !w).length;
    res.maxPoints += result.steps;
  }
  for (const id of ex.task.counters) {
    const expected = counterValues(result, id);
    const a = answer[id] ?? [];
    const wrong = expected.map((e, k) => !(Number.isFinite(a[k]) && a[k] === e));
    res.wrong[id] = wrong;
    res.solution[id] = expected;
    res.points += wrong.filter((w) => !w).length;
    res.maxPoints += result.steps;
  }
  res.passed = res.maxPoints > 0 && res.points === res.maxPoints;
  return res;
}

export function checkTable(ex, answer) {
  const tt = truthTable(ex.circuit);
  const wrong = tt.out.map((row, r) => row.map((v, c) => !(answer?.[r]?.[c] === v)));
  const points = wrong.flat().filter((w) => !w).length;
  const maxPoints = tt.out.flat().length;
  return { wrong, points, maxPoints, passed: tt.valid && points === maxPoints, solution: tt.out };
}

export function checkCircuit(ex, student) {
  const res = { passed: false, points: 0, maxPoints: 0, error: '', unstable: [], combinational: false, mismatch: [], locked: [] };
  // parameters the task wants left at their default (e.g. no modulo when the reset is to be built)
  res.locked = [];
  for (const b of student.blocks ?? []) {
    for (const name of ex.task.locked ?? []) {
      const v = b[name];
      if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)) res.locked.push(`${b.id}.${name}`);
    }
  }
  const model = ex.circuit;
  const tt = truthTable(model);
  let stim;
  let nSteps;
  if (tt.valid) {
    res.combinational = true;
    stim = {};
    tt.inputs.forEach((id, i) => { stim[id] = tt.in.map((row) => row[i]).join(''); });
    nSteps = tt.in.length;
  } else {
    stim = Object.keys(ex.task.test ?? {}).length ? ex.task.test : ex.stimulus;
  }
  const expected = simulate(model, stim, nSteps);
  let got;
  try {
    got = simulate(student, stim, expected.steps);
  } catch (err) {
    res.error = err.identifier ?? 'dw:sim:error';
    return res;
  }
  res.unstable = got.unstable.flatMap((u, k) => (u ? [k] : []));
  const inputIds = model.inputs.map((s) => s.id);
  for (const out of model.outputs) {
    const e = signalString(expected, out.id);
    let g;
    try { g = signalString(got, out.id); } catch { g = '?'.repeat(expected.steps); }
    for (let k = 0; k < expected.steps; k++) {
      res.maxPoints += 1;
      if (e[k] === g[k] && !got.unstable[k]) { res.points += 1; continue; }
      res.mismatch.push({ output: out.id, step: k, expected: e[k], got: g[k],
        inputs: inputIds.map((id) => signalString(expected, id)[k]).join('') });
    }
  }
  if (res.locked.length) res.points = 0;
  res.passed = res.maxPoints > 0 && res.points === res.maxPoints;
  return res;
}

export function expression(circuit, outputId) {
  if (!isCombinational(circuit)) return '';
  const net = compile(circuit);
  const j = net.circuit.outputs.findIndex((s) => s.id === outputId);
  if (j < 0 || net.outSrc[j] === 0) return '';
  const owner = new Array(net.nSig + 1).fill(-1);
  net.blocks.forEach((b, i) => b.outIdx.forEach((s) => { owner[s] = i; }));
  const build = (sig) => {
    if (sig === 0) return ['0', false];
    if (sig <= net.nIn) return [net.inputs[sig - 1].name, false];
    const blk = net.blocks[owner[sig]];
    const parts = blk.inIdx.map((s) => { const [t, inner] = build(s); return inner ? `(${t})` : t; });
    if (blk.type === 'not') return ['¬' + parts[0], false];
    return [blk.def.expression(blk.p, parts), parts.length > 1];
  };
  return build(net.outSrc[j])[0];
}
