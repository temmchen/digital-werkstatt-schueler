// Core tests: reference cases R1-R6 and every exercise, shared with MATLAB.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { simulate, signalString, counterValues, compile } from '../js/core/sim.js';
import { normalizeExercise, checkTraces, checkTable, checkCircuit, truthTable, checkEquation, findSolutionText } from '../js/core/exercise.js';
import { normalizeCircuit, circuitToJson, parseCircuit } from '../js/core/circuit.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const shared = (...p) => join(root, 'shared', ...p);
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

for (const name of readdirSync(shared('reference')).filter((f) => f.endsWith('.json')).sort()) {
  const ref = readJson(shared('reference', name));
  test(`reference ${ref.id}`, () => {
    const result = simulate(ref.circuit, ref.stimulus);
    assert.equal(result.unstable.map((u) => (u ? '1' : '0')).join(''), ref.expect.unstable, 'unstable flags');
    for (const [id, expected] of Object.entries(ref.expect.signals ?? {})) {
      assert.equal(signalString(result, id), expected, `signal ${id}`);
    }
    for (const [id, expected] of Object.entries(ref.expect.counters ?? {})) {
      assert.deepEqual(counterValues(result, id), expected, `counter ${id}`);
    }
  });
  test(`reference ${ref.id} does not depend on block order`, () => {
    const c = normalizeCircuit(ref.circuit);
    const a = simulate(c, ref.stimulus);
    c.blocks.reverse();
    const b = simulate(c, ref.stimulus);
    for (const out of c.outputs) assert.equal(signalString(b, out.id), signalString(a, out.id));
    assert.deepEqual(b.unstable, a.unstable);
  });
}

for (const name of readdirSync(shared('exercises')).filter((f) => f.endsWith('.json')).sort()) {
  const ex = normalizeExercise(readJson(shared('exercises', name)), name);
  test(`exercise ${ex.id}`, () => {
    const result = simulate(ex.circuit, ex.stimulus);
    assert.ok(!result.unstable.some(Boolean), 'model circuit is stable');
    if (ex.task.draw.length || ex.task.counters.length) {
      const empty = checkTraces(ex, {});
      assert.equal(empty.points, 0);
      const full = checkTraces(ex, empty.solution);
      assert.ok(full.passed);
    }
    if (ex.task.table) {
      const tt = truthTable(ex.circuit);
      assert.ok(tt.valid);
      assert.ok(checkTable(ex, tt.out).passed);
    }
    if (ex.task.find.length) {
      // the shortest equation fits the diagram; a wrong one does not
      assert.ok(checkEquation(ex, findSolutionText(ex)).passed, 'solution of the diagram passes');
      assert.ok(!checkEquation(ex, ex.task.find.map((id) => `${ex.circuit.outputs.find((o) => o.id === id).name} = 0`).join('\n')).passed);
      assert.equal(checkEquation(ex, 'Q = ').error?.key, 'logic.errEnd');
    }
    if (ex.task.build || ex.task.faulty) {
      assert.ok(checkCircuit(ex, ex.circuit).passed, 'model passes its own check');
      const start = ex.task.faulty ?? { ...ex.circuit, blocks: [], wires: [], probes: [] };
      assert.ok(!checkCircuit(ex, start).passed, 'empty or faulty circuit fails');
    }
  });
}

test('negated input is a hidden NOT block with its own delta delay', () => {
  const net = compile({ inputs: [{ id: 'I1' }], outputs: [{ id: 'Q1' }],
    blocks: [{ id: 'B1', type: 'and', inputs: 2, negated: [2] }],
    wires: [{ from: 'I1', to: 'B1.1' }, { from: 'I1', to: 'B1.2' }, { from: 'B1', to: 'Q1' }] });
  assert.equal(net.nB, 2);
  assert.equal(net.blocks[1].id, 'B1.~2');
});

test('circuit file round trip', () => {
  const ref = readJson(shared('reference', 'R5_modulo10.json'));
  const text = circuitToJson(ref.circuit);
  assert.equal(circuitToJson(parseCircuit(text)), text);
});

test('locked parameter: counter with modulo does not solve 4.5', () => {
  const file = readdirSync(shared('exercises')).find((f) => f.startsWith('4.5'));
  const ex = normalizeExercise(JSON.parse(readFileSync(shared('exercises', file), 'utf8')), file);
  assert.equal(checkCircuit(ex, ex.circuit).passed, true);
  const cheat = structuredClone(ex.circuit);
  cheat.blocks = cheat.blocks.filter((b) => b.type !== 'and').map((b) => (b.type === 'counter_up' ? { ...b, modulo: 10 } : b));
  cheat.wires = cheat.wires.filter((w) => cheat.blocks.some((b) => w.to.startsWith(`${b.id}.`) || w.to === b.id) || !w.to.startsWith('B'));
  const res = checkCircuit(ex, cheat);
  assert.equal(res.passed, false);
  assert.deepEqual(res.locked, ['B1.modulo']);
});

test('empty stimulus means the circuit\'s own patterns; empty parameter means the default', () => {
  const ref = JSON.parse(readFileSync(shared('reference', 'R3_latch.json'), 'utf8'));
  assert.deepEqual(simulate(ref.circuit, {}).matrix, simulate(ref.circuit).matrix);
  const c = structuredClone(JSON.parse(readFileSync(shared('reference', 'R2_rs_flipflop.json'), 'utf8')).circuit);
  for (const b of c.blocks) if (b.type === 'rs') b.priority = '';
  assert.doesNotThrow(() => simulate(c));
});
