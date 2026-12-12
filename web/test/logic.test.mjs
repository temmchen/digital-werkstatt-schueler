// Switching functions: parser, minimisation, generated circuits (shared with MATLAB).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../js/core/logic.js';
import { truthTable } from '../js/core/exercise.js';
import { layout } from '../js/core/layout.js';
import { FILE, buildReference } from '../tools/logicref.mjs';

test('shared/logic/reference.json is up to date (node web/tools/logicref.mjs)', () => {
  assert.equal(readFileSync(FILE, 'utf8'), buildReference());
});

test('every generated circuit computes its own truth table and routes all wires', () => {
  const ref = JSON.parse(readFileSync(FILE, 'utf8'));
  const circuits = [
    ...ref.equations.filter((c) => c.circuit && !c.circuit.inputs.some((i) => i.type === 'const')).map((c) => [c.circuit, c.out]),
    ...ref.tables.flatMap((t) => ['min', 'dnf'].map((k) => [t[`${k}Circuit`], t.columns])),
  ].filter(([c]) => !c.inputs.some((i) => i.type === 'const'));   // constants: own table columns
  for (const [circuit, expected] of circuits) {
    const tt = truthTable(circuit);
    assert.ok(tt.valid, circuit.title);
    if (typeof expected[0] === 'string') {
      // columns with don't cares: every defined value must match
      expected.forEach((col, j) => [...col].forEach((v, r) => { if (v !== 'x') assert.equal(tt.out[r][j], Number(v), `${circuit.title} row ${r}`); }));
    } else assert.deepEqual(tt.out, expected, circuit.title);
    if (circuit.blocks.length < 40) assert.ok(!layout(circuit).failed.some(Boolean), `wires of ${circuit.title}`);
  }
});

test('minimisation is minimal for small functions (brute force over 3 inputs)', () => {
  for (let f = 0; f < 256; f++) {
    const values = Array.from({ length: 8 }, (_, r) => String((f >> r) & 1)).join('');
    const imps = L.minimize(values, 3);
    const ast = L.sumOfProducts(imps, ['A', 'B', 'C']);
    for (let r = 0; r < 8; r++) {
      const env = { A: (r >> 2) & 1, B: (r >> 1) & 1, C: r & 1 };
      assert.equal(L.evaluate(ast, env), Number(values[r]), `f=${f} r=${r}`);
    }
    // no single implicant can be left out
    imps.forEach((_, i) => {
      const fewer = L.sumOfProducts(imps.filter((__, j) => j !== i), ['A', 'B', 'C']);
      const same = Array.from({ length: 8 }, (_, r) => L.evaluate(fewer, { A: (r >> 2) & 1, B: (r >> 1) & 1, C: r & 1 })).join('') === values;
      assert.ok(!same, `f=${f}: term ${imps[i]} is redundant`);
    });
  }
});

test('operators in all spellings and their precedence', () => {
  const same = (a, b) => assert.deepEqual(L.fromEquations(a).table.out, L.fromEquations(b).table.out, `${a} / ${b}`);
  same('Q = A ∧ B ∨ C', 'Q = (A & B) | C');
  same('Q = A * B + C', 'Q = A UND B ODER C');
  same("Q = A' ∧ B", 'Q = ¬A ∧ B');
  same('Q = !A & B', 'Q = NICHT A ET B');
  same('Q = A ⊕ B ∧ C', 'Q = A ⊕ (B ∧ C)');
  same('Q = A ∨ B ⊕ C', 'Q = A ∨ (B ⊕ C)');
  same('Q = ~(A + B)', "Q = (A ∨ B)'");
  assert.deepEqual(L.parseEquations('Q = S10 ∧ S2 ∧ S1').inputs, ['S1', 'S2', 'S10']);
});

test('Gray order changes one input per step', () => {
  for (let n = 1; n <= 6; n++) {
    const o = L.rowOrder(n, 'gray');
    assert.equal(new Set(o).size, 2 ** n);
    for (let k = 1; k < o.length; k++) assert.equal((o[k] ^ o[k - 1]).toString(2).replace(/0/g, '').length, 1);
  }
});

test('NOT with a bar: display and input', async () => {
  const { toHtml, toLatex, toUnicode, fromBars } = await import('../js/core/notation.js');
  const { parseEquations } = await import('../js/core/logic.js');
  assert.equal(toUnicode('Q = ¬A ∧ B'), 'Q = A̅ ∧ B');
  assert.equal(toLatex('¬(A ∧ ¬B)'), '\\overline{A \\wedge  \\overline{B}}');
  assert.equal(toHtml('x ¬ y'), 'x ¬ y');
  assert.equal(fromBars('Q = A̅ ∧ B'), 'Q = ¬(A) ∧ B');
  assert.equal(fromBars('Q = A̅ ̅∧̅ ̅B̅'), 'Q = ¬(A ∧ B)');
  const a = parseEquations('Q = A̅̅ ∨ B̅');
  const b = parseEquations('Q = ¬¬A ∨ ¬B');
  assert.deepEqual(a.equations, b.equations);
});

test('NOT typed in the input becomes a bar', async () => {
  const { toBars, barAt, fromBars } = await import('../js/core/notation.js');
  const cases = { 'Q = A ∧ ¬B ∨ C': 'Q = A ∧ ¬(B) ∨ C', 'Q = !(A ∨ B)': 'Q = ¬(A∨B)', "Q = (A ∧ B')'": 'Q = ¬(A∧¬(B))', 'Q = ¬(¬A ∧ B)': 'Q = ¬(¬(A)∧B)' };
  for (const [typed, parsed] of Object.entries(cases)) {
    const r = toBars(typed);
    assert.ok(!/[¬!']/.test(r.text), r.text);
    assert.equal(fromBars(r.text), parsed);
  }
  assert.equal(fromBars(barAt('Q = A ∨ B', 9).text), 'Q = A ∨ ¬(B)');
  assert.equal(fromBars(barAt('Q = A ∨ B', 4, 9).text), 'Q = ¬(A∨B)');
  let x = toBars('¬S', 2);
  x = toBars(`${x.text}1`, x.caret + 1, '1');
  assert.equal(fromBars(x.text), '¬(S1)');
});
