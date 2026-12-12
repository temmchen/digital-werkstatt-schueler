// Switching functions: equations, truth tables, minimisation (Quine–McCluskey) and
// circuits built from equations. Same rules and results as +dw/+logic in MATLAB;
// shared/logic/reference.json holds cases both versions must reproduce exactly.
//
// Equations: one per line or separated by ";", "Q = A ∧ ¬B ∨ C". Operators
//   NOT  ¬ ! ~ / NOT NICHT NON, or ' after an operand (A')
//   AND  ∧ & * · AND UND ET
//   XOR  ⊕ ^ XOR
//   OR   ∨ | + OR ODER OU
// Precedence: NOT before AND before XOR before OR. Constants 0 and 1.
import { fromBars } from './notation.js';

import { BLOCK_W, TERMINAL_W, layout } from './layout.js';

export const MAX_INPUTS = 6;
export const MAX_GATE_INPUTS = 4;

export class LogicError extends Error {
  constructor(key, args = [], pos = -1) {
    super(key);
    this.key = key;
    this.args = args;
    this.pos = pos;
  }
}

const WORDS = {
  AND: 'and', UND: 'and', ET: 'and', OR: 'or', ODER: 'or', OU: 'or', NOT: 'not', NICHT: 'not', NON: 'not', XOR: 'xor',
};
const SYMBOLS = {
  '∧': 'and', '&': 'and', '*': 'and', '·': 'and', '⋅': 'and',
  '∨': 'or', '|': 'or', '+': 'or',
  '¬': 'not', '!': 'not', '~': 'not', '/': 'not',
  '⊕': 'xor', '^': 'xor',
  "'": 'post', '’': 'post', '(': 'lpar', ')': 'rpar', '=': 'eq', ';': 'sep', '\n': 'sep',
};
const isLetter = (c) => /[A-Za-zÄÖÜäöüß_]/.test(c);
const isNameChar = (c) => /[A-Za-z0-9ÄÖÜäöüß_]/.test(c);

export function tokenize(text) {
  const tokens = [];
  let i = 0;
  const s = fromBars(String(text ?? '').replace(/\r/g, ''));   // A̅ (bar) is NOT as well
  while (i < s.length) {
    const c = s[i];
    if (c === ':' && s[i + 1] === '=') { tokens.push({ t: 'eq', pos: i }); i += 2; continue; }
    if (c === ' ' || c === '\t') { i++; continue; }
    if (SYMBOLS[c]) { tokens.push({ t: SYMBOLS[c], pos: i }); i++; continue; }
    if (isLetter(c)) {
      let j = i + 1;
      while (j < s.length && isNameChar(s[j])) j++;
      const word = s.slice(i, j);
      const op = WORDS[word.toUpperCase()];
      tokens.push(op ? { t: op, pos: i } : { t: 'name', v: word, pos: i });
      i = j;
      continue;
    }
    if (c === '0' || c === '1') {
      if (i + 1 < s.length && isNameChar(s[i + 1])) throw new LogicError('logic.errChar', [s.slice(i, i + 2)], i);
      tokens.push({ t: 'const', v: c === '1' ? 1 : 0, pos: i });
      i++;
      continue;
    }
    throw new LogicError('logic.errChar', [c], i);
  }
  return tokens;
}

// node constructors; AND/OR are flattened (A ∧ (B ∧ C) is one AND with three operands)
export const V = (name) => ({ op: 'var', name });
export const C = (value) => ({ op: 'const', value: value ? 1 : 0 });
export const NOT = (a) => ({ op: 'not', args: [a] });
export function nary(op, args) {
  const flat = [];
  for (const a of args) if (a.op === op) flat.push(...a.args); else flat.push(a);
  return flat.length === 1 ? flat[0] : { op, args: flat };
}

function parseStatement(tokens, text) {
  let p = 0;
  const peek = () => tokens[p];
  const fail = (key) => {
    const tok = peek();
    if (!tok) throw new LogicError('logic.errEnd', [], text.length);
    throw new LogicError(key, [text.slice(tok.pos, tok.pos + (tok.v !== undefined ? String(tok.v).length : 1))], tok.pos);
  };
  const primary = () => {
    const tok = peek();
    if (!tok) throw new LogicError('logic.errEnd', [], text.length);
    if (tok.t === 'not') { p++; return NOT(primary()); }
    let node;
    if (tok.t === 'name') { p++; node = V(tok.v); }
    else if (tok.t === 'const') { p++; node = C(tok.v); }
    else if (tok.t === 'lpar') {
      p++;
      node = orExpr();
      if (!peek() || peek().t !== 'rpar') {
        if (!peek()) throw new LogicError('logic.errParen', [], text.length);
        fail('logic.errParen');
      }
      p++;
    } else fail('logic.errToken');
    while (peek() && peek().t === 'post') { p++; node = NOT(node); }
    return node;
  };
  const andExpr = () => {
    const args = [primary()];
    while (peek() && peek().t === 'and') { p++; args.push(primary()); }
    return nary('and', args);
  };
  const xorExpr = () => {
    let node = andExpr();
    while (peek() && peek().t === 'xor') { p++; node = { op: 'xor', args: [node, andExpr()] }; }
    return node;
  };
  const orExpr = () => {
    const args = [xorExpr()];
    while (peek() && peek().t === 'or') { p++; args.push(xorExpr()); }
    return nary('or', args);
  };
  let name = '';
  if (tokens.length >= 2 && tokens[0].t === 'name' && tokens[1].t === 'eq') { name = tokens[0].v; p = 2; }
  if (p >= tokens.length) throw new LogicError('logic.errEnd', [], text.length);
  const ast = orExpr();
  if (p < tokens.length) fail('logic.errToken');
  return { name, ast };
}

export function variables(ast, into = new Set()) {
  if (ast.op === 'var') into.add(ast.name);
  else for (const a of ast.args ?? []) variables(a, into);
  return into;
}

// natural order: A, B, C … and S1, S2, S10 (prefix without case, then number)
export function compareNames(a, b) {
  const split = (s) => { const m = /^(.*?)(\d*)$/.exec(s); return [m[1].toLowerCase(), m[2] === '' ? -1 : Number(m[2])]; };
  const [pa, na] = split(a);
  const [pb, nb] = split(b);
  if (pa !== pb) return pa < pb ? -1 : 1;
  if (na !== nb) return na - nb;
  return a < b ? -1 : a > b ? 1 : 0;
}

export function parseEquations(text) {
  const src = String(text ?? '');
  const tokens = tokenize(src);
  const statements = [];
  let cur = [];
  for (const tok of tokens) {
    if (tok.t === 'sep') { if (cur.length) statements.push(cur); cur = []; } else cur.push(tok);
  }
  if (cur.length) statements.push(cur);
  if (!statements.length) throw new LogicError('logic.errEmpty');
  const equations = statements.map((toks) => parseStatement(toks, src));
  const names = new Set();
  equations.forEach((e) => variables(e.ast, names));
  const inputs = [...names].sort(compareNames);
  if (inputs.length > MAX_INPUTS) throw new LogicError('logic.errInputs', [MAX_INPUTS, inputs.length]);
  // unnamed outputs: Q for a single equation, else Q1, Q2 … (names already used are skipped)
  const taken = new Set(equations.filter((e) => e.name).map((e) => e.name));
  let auto = 0;
  for (const e of equations) {
    if (e.name) continue;
    if (equations.length === 1) { e.name = 'Q'; continue; }
    do auto++; while (taken.has(`Q${auto}`));
    e.name = `Q${auto}`;
    taken.add(e.name);
  }
  const seen = new Set();
  for (const e of equations) {
    if (names.has(e.name) || seen.has(e.name)) throw new LogicError('logic.errName', [e.name]);
    seen.add(e.name);
  }
  return { inputs, equations };
}

export function evaluate(ast, env) {
  switch (ast.op) {
    case 'var': return env[ast.name] ? 1 : 0;
    case 'const': return ast.value;
    case 'not': return evaluate(ast.args[0], env) ? 0 : 1;
    case 'and': return ast.args.every((a) => evaluate(a, env)) ? 1 : 0;
    case 'or': return ast.args.some((a) => evaluate(a, env)) ? 1 : 0;
    case 'xor': return evaluate(ast.args[0], env) ^ evaluate(ast.args[1], env);
    default: throw new Error(`unknown node ${ast.op}`);
  }
}

const PREC = { or: 1, xor: 2, and: 3, not: 4, var: 5, const: 5 };
const JOIN = { and: ' ∧ ', or: ' ∨ ', xor: ' ⊕ ' };
export function format(ast) {
  const fmt = (n, need) => {
    let s;
    if (n.op === 'var') s = n.name;
    else if (n.op === 'const') s = String(n.value);
    else if (n.op === 'not') s = `¬${fmt(n.args[0], 4)}`;
    else s = n.args.map((a) => fmt(a, PREC[n.op] + (n.op === 'xor' ? 0 : 1))).join(JOIN[n.op]);
    return PREC[n.op] < need ? `(${s})` : s;
  };
  return fmt(ast, 0);
}

// Truth table: rows in binary order, the first input is the most significant bit.
export function tableOf(inputs, equations) {
  const n = inputs.length;
  const rows = 2 ** n;
  const inRows = [];
  const out = [];
  for (let r = 0; r < rows; r++) {
    const bits = inputs.map((_, i) => (r >> (n - 1 - i)) & 1);
    const env = Object.fromEntries(inputs.map((name, i) => [name, bits[i]]));
    inRows.push(bits);
    out.push(equations.map((e) => evaluate(e.ast, env)));
  }
  return { inputs: [...inputs], outputs: equations.map((e) => e.name), in: inRows, out };
}

// ---------------------------------------------------------------------------
// Minimisation. values: one character per row, '0', '1' or 'x' (don't care).
// Returns the implicants as strings over '0', '1', '-' (one character per input).

const covers = (imp, m, n) => {
  for (let i = 0; i < n; i++) {
    const bit = (m >> (n - 1 - i)) & 1;
    if (imp[i] !== '-' && Number(imp[i]) !== bit) return false;
  }
  return true;
};
const literals = (imp) => [...imp].filter((c) => c !== '-').length;
const bitsOf = (m, n) => m.toString(2).padStart(n, '0');

export function primeImplicants(values, n) {
  let current = new Set();
  for (let m = 0; m < 2 ** n; m++) if (values[m] === '1' || values[m] === 'x') current.add(bitsOf(m, n));
  const primes = new Set();
  while (current.size) {
    const list = [...current].sort();
    const used = new Set();
    const next = new Set();
    for (let a = 0; a < list.length; a++) {
      for (let b = a + 1; b < list.length; b++) {
        let diff = -1;
        let count = 0;
        for (let i = 0; i < n && count < 2; i++) {
          if (list[a][i] !== list[b][i]) {
            if (list[a][i] === '-' || list[b][i] === '-') { count = 2; break; }
            diff = i;
            count++;
          }
        }
        if (count === 1) {
          next.add(list[a].slice(0, diff) + '-' + list[a].slice(diff + 1));
          used.add(list[a]);
          used.add(list[b]);
        }
      }
    }
    for (const t of list) if (!used.has(t)) primes.add(t);
    current = next;
  }
  return [...primes].sort();
}

const COMBINATION_LIMIT = 50000;

export function minimize(values, n) {
  const minterms = [];
  for (let m = 0; m < 2 ** n; m++) if (values[m] === '1') minterms.push(m);
  if (!minterms.length) return [];
  if (n === 0) return [''];
  const primes = primeImplicants(values, n).filter((p) => minterms.some((m) => covers(p, m, n)));
  const chosen = new Set();
  for (const m of minterms) {
    const hit = primes.filter((p) => covers(p, m, n));
    if (hit.length === 1) chosen.add(hit[0]);
  }
  let remaining = minterms.filter((m) => ![...chosen].some((p) => covers(p, m, n)));
  if (remaining.length) {
    const cand = primes.filter((p) => !chosen.has(p) && remaining.some((m) => covers(p, m, n)));
    let best = null;
    let tested = 0;
    // exact: smallest number of terms, then fewest literals, first in index order
    for (let size = 1; size <= cand.length && !best && tested <= COMBINATION_LIMIT; size++) {
      const idx = Array.from({ length: size }, (_, i) => i);
      for (;;) {
        tested++;
        if (tested > COMBINATION_LIMIT) break;
        const set = idx.map((i) => cand[i]);
        if (remaining.every((m) => set.some((p) => covers(p, m, n)))) {
          const lit = set.reduce((s, p) => s + literals(p), 0);
          if (!best || lit < best.lit) best = { set, lit };
        }
        let k = size - 1;
        while (k >= 0 && idx[k] === cand.length - size + k) k--;
        if (k < 0) break;
        idx[k]++;
        for (let j = k + 1; j < size; j++) idx[j] = idx[j - 1] + 1;
      }
    }
    if (best) best.set.forEach((p) => chosen.add(p));
    else {
      // greedy fallback for very large tables: most new minterms, then fewest literals
      while (remaining.length) {
        let pick = null;
        let gain = -1;
        for (const p of cand) {
          if (chosen.has(p)) continue;
          const g = remaining.filter((m) => covers(p, m, n)).length;
          if (g > gain || (g === gain && literals(p) < literals(pick))) { pick = p; gain = g; }
        }
        chosen.add(pick);
        remaining = remaining.filter((m) => !covers(pick, m, n));
      }
    }
  }
  // written order: terms with A first, then ¬A, then without A (character order 1 > 0 > -)
  return [...chosen].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
}

export function canonical(values, n) {
  const terms = [];
  for (let m = 0; m < 2 ** n; m++) if (values[m] === '1') terms.push(bitsOf(m, n));
  return terms;
}

// sum of products from implicants (inputs: names in table order)
export function sumOfProducts(implicants, inputs) {
  if (!implicants.length) return C(0);
  const terms = implicants.map((imp) => {
    const lits = [];
    [...imp].forEach((c, i) => { if (c === '1') lits.push(V(inputs[i])); else if (c === '0') lits.push(NOT(V(inputs[i]))); });
    return lits.length ? nary('and', lits) : C(1);
  });
  if (terms.some((t) => t.op === 'const')) return C(1);
  return nary('or', terms);
}

// equations from a table: kind 'min' (simplified) or 'dnf' (canonical disjunctive normal form)
export function equationsFromTable(inputs, outputs, columns, kind = 'min') {
  const n = inputs.length;
  return outputs.map((name, j) => {
    const values = columns[j];
    const imps = kind === 'dnf' ? canonical(values, n) : minimize(values, n);
    return { name, ast: sumOfProducts(imps, inputs) };
  });
}

// ---------------------------------------------------------------------------
// Circuit from equations: inputs left, then one column per logic level. NOT of an
// input is shared; equal sub-expressions are built once; XOR is built from AND,
// OR and NOT; gates with more than four operands are cascaded.

function expandXor(ast) {
  if (ast.op === 'var' || ast.op === 'const') return ast;
  const args = ast.args.map(expandXor);
  if (ast.op === 'xor') {
    const [a, b] = args;
    return nary('or', [nary('and', [a, NOT(b)]), nary('and', [NOT(a), b])]);
  }
  if (ast.op === 'not') return NOT(args[0]);
  return nary(ast.op, args);
}

// Layout variants tried in turn until every wire can be drawn (gap between gates,
// extra lanes per channel); the first variant without failures wins, else the one
// with the fewest failed wires.
const VARIANTS = [[1, 2], [2, 2], [1, 4], [2, 4], [3, 3]];

export function buildCircuit(inputs, equations, options = {}) {
  let best = null;
  for (const [gap, extra] of VARIANTS) {
    const circuit = placeCircuit(inputs, equations, { ...options, gap, extra });
    if (circuit.blocks.length > 60) return circuit;          // very large: no retries
    const failed = layout(circuit).failed.filter(Boolean).length;
    if (!best || failed < best.failed) best = { circuit, failed };
    if (failed === 0) break;
  }
  return best.circuit;
}

function placeCircuit(inputs, equations, options) {
  const nodes = new Map();            // key -> {key, kind, type, children, level}
  const order = [];
  const constKeys = [];
  const add = (node) => {
    if (!nodes.has(node.key)) { nodes.set(node.key, node); order.push(node.key); }
    return node.key;
  };
  const gate = (type, childKeys) => {
    let keys = childKeys;
    while (keys.length > MAX_GATE_INPUTS) {
      const head = keys.slice(0, MAX_GATE_INPUTS);
      const k = add({ key: `${type}(${head.join(',')})`, kind: 'gate', type, children: head });
      keys = [k, ...keys.slice(MAX_GATE_INPUTS)];
    }
    return add({ key: `${type}(${keys.join(',')})`, kind: 'gate', type, children: keys });
  };
  const visit = (ast) => {
    switch (ast.op) {
      case 'var': return `v:${ast.name}`;
      case 'const': {
        const key = `c:${ast.value}`;
        if (!nodes.has(key)) { add({ key, kind: 'const', value: ast.value }); constKeys.push(key); }
        return key;
      }
      case 'not': return gate('not', [visit(ast.args[0])]);
      default: return gate(ast.op, ast.args.map(visit));
    }
  };
  const outSrc = equations.map((e) => visit(expandXor(e.ast)));

  // terminals and levels
  const circuit = {
    format: 'digital-werkstatt/1',
    title: options.title ?? '',
    inputs: [], outputs: [], blocks: [], wires: [], probes: [], stimulus: {},
  };
  const pos = new Map();              // key -> {id, pinY, level}
  // NOT of an input sits below the input line, so the line itself runs on straight
  const inputNot = (k) => nodes.get(k).kind === 'gate' && nodes.get(k).type === 'not' && nodes.get(k).children[0].startsWith('v:');
  const hasInputNot = order.some(inputNot);
  const pitch = hasInputNot ? 4 : 3;
  inputs.forEach((name, i) => {
    const y = 2 + pitch * i;
    circuit.inputs.push({ id: `I${i + 1}`, name, type: 'switch', x: 0, y });
    pos.set(`v:${name}`, { id: `I${i + 1}`, pinY: y, level: 0 });
  });
  constKeys.sort().forEach((key, i) => {
    const y = 2 + pitch * (inputs.length + i);
    const id = `I${inputs.length + i + 1}`;
    const value = nodes.get(key).value;
    circuit.inputs.push({ id, name: String(value), type: 'const', value, x: 0, y });
    pos.set(key, { id, pinY: y, level: 0 });
  });
  const level = new Map();
  const levelOf = (key) => {
    if (pos.has(key)) return 0;
    if (!level.has(key)) {
      const L = 1 + Math.max(...nodes.get(key).children.map(levelOf));
      level.set(key, inputNot(key) ? 1 : Math.max(L, hasInputNot ? 2 : 1));
    }
    return level.get(key);
  };
  const gates = order.filter((k) => nodes.get(k).kind === 'gate');
  gates.forEach(levelOf);
  const maxLevel = gates.length ? Math.max(...gates.map((k) => level.get(k))) : 0;

  // columns: the channel before a column gets one lane per distinct source plus room
  const consumers = new Map();        // source key -> highest level that uses it (outputs: Infinity)
  const use = (src, L) => consumers.set(src, Math.max(consumers.get(src) ?? 0, L));
  gates.forEach((k) => nodes.get(k).children.forEach((c) => use(c, level.get(k))));
  outSrc.forEach((k) => use(k, Infinity));
  let right = TERMINAL_W;
  const blocksByLevel = [];
  for (let L = 1; L <= maxLevel; L++) {
    const col = gates.filter((k) => level.get(k) === L);
    const sources = new Set(col.flatMap((k) => nodes.get(k).children));
    const x = Math.ceil(right + Math.max(4, sources.size + options.extra));
    // rows already taken by lines that run on to this column or beyond
    const busy = new Set();
    for (const [src, last] of consumers) if (pos.has(src) && last >= L) busy.add(pos.get(src).pinY);
    // order by the mean height of the sources, then place top to bottom without overlap
    const items = col.map((k, idx) => {
      const ch = nodes.get(k).children;
      const bary = ch.reduce((s, c) => s + pos.get(c).pinY, 0) / ch.length;
      // pins top to bottom in the order of the sources (AND and OR do not care about the order)
      const pins = ch.map((c, j) => ({ c, j })).sort((a, b) => pos.get(a.c).pinY - pos.get(b.c).pinY || a.j - b.j).map((e) => e.c);
      return { k, idx, bary, pins };
    }).sort((a, b) => a.bary - b.bary || a.idx - b.idx);
    let bottom = -Infinity;
    for (const it of items) {
      const nIn = it.pins.length;
      const h = Math.max(nIn, 1) + 1;
      const lo = Math.max(1, bottom === -Infinity ? 1 : bottom + options.gap);
      let y;
      if (inputNot(it.k)) y = Math.max(lo, it.bary + 1);
      else {
        // a pin row should not lie on another line (its wire could not reach the pin);
        // a pin row on the line of its own source gives a straight wire
        const base = Math.floor(it.bary - (nIn + 1) / 2 + 0.5);
        let best = Infinity;
        for (let cand = Math.max(lo, base - 2); cand <= Math.max(lo, base - 2) + 6; cand++) {
          let score = Math.abs(cand - base);
          it.pins.forEach((c, j) => {
            const row = cand + 1 + j;
            if (pos.get(c).pinY === row) score -= 2;
            else if (busy.has(row)) score += 20;
          });
          if (score < best) { best = score; y = cand; }
        }
      }
      bottom = y + h;
      pos.set(it.k, { id: '', pinY: y + 1, level: L, x, y, h, pins: it.pins });
    }
    blocksByLevel.push(items.map((it) => it.k).sort((a, b) => pos.get(a).y - pos.get(b).y));
    right = x + BLOCK_W;
  }
  let nb = 0;
  for (const col of blocksByLevel) {
    for (const k of col) {
      nb++;
      const p = pos.get(k);
      p.id = `B${nb}`;
      const node = nodes.get(k);
      const blk = { id: p.id, type: node.type };
      if (node.type !== 'not' && node.children.length !== 2) blk.inputs = node.children.length;
      blk.x = p.x;
      blk.y = p.y;
      circuit.blocks.push(blk);
    }
  }
  for (const col of blocksByLevel) {
    for (const k of col) {
      pos.get(k).pins.forEach((c, j) => circuit.wires.push({ from: pos.get(c).id, to: `${pos.get(k).id}.${j + 1}` }));
    }
  }
  const xOut = Math.ceil(right + Math.max(4, equations.length + 3));
  let lastY = -Infinity;
  const outs = equations.map((e, j) => ({ j, y: pos.get(outSrc[j]).pinY })).sort((a, b) => a.y - b.y || a.j - b.j);
  const outY = new Array(equations.length);
  for (const o of outs) { const y = Math.max(o.y, lastY + 2); outY[o.j] = y; lastY = y; }
  equations.forEach((e, j) => {
    circuit.outputs.push({ id: `Q${j + 1}`, name: e.name, x: xOut, y: outY[j] });
    circuit.wires.push({ from: pos.get(outSrc[j]).id, to: `Q${j + 1}` });
  });
  circuit.stimulus = countingStimulus(inputs.length);
  circuit.steps = 2 ** inputs.length;
  return circuit;
}

// order of the rows for running through a table: binary counting or Gray code
export function rowOrder(n, kind = 'binary') {
  const rows = Array.from({ length: 2 ** n }, (_, r) => r);
  return kind === 'gray' ? rows.map((r) => r ^ (r >> 1)) : rows;
}

export function countingStimulus(n, kind = 'binary') {
  const order = rowOrder(n, kind);
  const stim = {};
  for (let i = 0; i < n; i++) stim[`I${i + 1}`] = order.map((r) => (r >> (n - 1 - i)) & 1).join('');
  return stim;
}

// complete pipeline for the user interface and the scripts
export function fromEquations(text) {
  const { inputs, equations } = parseEquations(text);
  const table = tableOf(inputs, equations);
  const circuit = buildCircuit(inputs, equations, { title: equations.map((e) => `${e.name} = ${format(e.ast)}`).join('; ') });
  return { inputs, equations, table, circuit };
}

export function fromTable(inputs, outputs, columns, kind = 'min') {
  if (inputs.length < 1 || inputs.length > MAX_INPUTS) throw new LogicError('logic.errInputs', [MAX_INPUTS, inputs.length]);
  const all = [...inputs, ...outputs];
  for (const name of all) if (!/^[A-Za-zÄÖÜäöüß_][A-Za-z0-9ÄÖÜäöüß_]*$/.test(name) || WORDS[name.toUpperCase()]) throw new LogicError('logic.errBadName', [name]);
  if (new Set(all).size !== all.length) throw new LogicError('logic.errName', [all.find((x, i) => all.indexOf(x) !== i)]);
  const equations = equationsFromTable(inputs, outputs, columns, kind);
  const table = tableOf(inputs, equations);
  const circuit = buildCircuit(inputs, equations, { title: equations.map((e) => `${e.name} = ${format(e.ast)}`).join('; ') });
  return { inputs, equations, table, circuit };
}
