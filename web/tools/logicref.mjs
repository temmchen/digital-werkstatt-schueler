// Writes shared/logic/reference.json: cases the MATLAB version must reproduce exactly
// (parsing, formatting, truth table, minimisation, generated circuit).
//   node web/tools/logicref.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as L from '../js/core/logic.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const FILE = join(root, 'shared', 'logic', 'reference.json');

const EQUATIONS = [
  'Q = A ∧ ¬B ∨ C',
  'S = A ⊕ B ⊕ Ci\nCo = A ∧ B ∨ Ci ∧ (A ⊕ B)',
  "Y = !(A + B) * C'",
  'Q = A and not B or C and (D or E)',
  'Q=A*B*C*D*E*F',
  'X = A',
  'Q = 1',
  'H1 = S1 ∧ (B1 ∨ B2 ∨ B3)',
  'A ∧ B; A ∨ B',
  'Q = ¬(¬(A ∧ B) ∧ ¬(C ∧ D))',
  'Q = A ∧ B ∨ A ∧ C ∨ B ∧ C',
  'Z = S10 ∧ S2 ∨ ¬S1',
  'Q = (A',
  'Q = A ∧ ∨ B',
  'Q = A § B',
  "A'B",
  '',
  'A = A ∧ B',
  'Q = A ∧ B ∧ C ∧ D ∧ E ∧ F ∧ G',
];

const TABLES = [
  { inputs: ['A', 'B'], outputs: ['Q'], columns: ['0110'] },
  { inputs: ['A', 'B', 'C'], outputs: ['Q'], columns: ['00010111'] },
  { inputs: ['A', 'B', 'C'], outputs: ['Q'], columns: ['1x01x110'] },
  { inputs: ['A', 'B', 'C', 'D'], outputs: ['Q'], columns: ['0111111111111110'] },
  { inputs: ['A', 'B', 'C', 'D'], outputs: ['a', 'b', 'g'], columns: ['1011011111xxxxxx', '1111100111xxxxxx', '0011111011xxxxxx'] },
  { inputs: ['A', 'B', 'C'], outputs: ['X', 'Y'], columns: ['00000000', '11111111'] },
  { inputs: ['S1', 'S2', 'S3', 'S4', 'S5'], outputs: ['Q'], columns: ['01101001100101101001011001101001'] },
];

function eqCase(text) {
  try {
    const r = L.fromEquations(text);
    return {
      text, inputs: r.inputs,
      equations: r.equations.map((e) => ({ name: e.name, formatted: L.format(e.ast) })),
      out: r.table.out,
      circuit: r.circuit,
    };
  } catch (err) {
    if (!(err instanceof L.LogicError)) throw err;
    return { text, error: err.key, args: err.args.map(String), pos: err.pos };
  }
}

function tableCase(t) {
  const n = t.inputs.length;
  const res = { ...t, min: [], dnf: [] };
  t.columns.forEach((v) => { res.min.push(L.minimize(v, n)); res.dnf.push(L.canonical(v, n)); });
  for (const kind of ['min', 'dnf']) {
    const r = L.fromTable(t.inputs, t.outputs, t.columns, kind);
    res[`${kind}Formatted`] = r.equations.map((e) => L.format(e.ast));
    res[`${kind}Circuit`] = r.circuit;
  }
  return res;
}

export function buildReference() {
  return `${JSON.stringify({ equations: EQUATIONS.map(eqCase), tables: TABLES.map(tableCase) }, null, 1)}\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(FILE, buildReference());
  console.log(FILE);
}
