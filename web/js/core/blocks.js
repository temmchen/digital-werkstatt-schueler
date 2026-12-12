// Block definitions. Same behaviour as +dw/+blocks in MATLAB (see docs/de/Simulationsmodell.md).
// A definition: type, category ('gate' | 'flipflop' | 'counter'), symbol, params,
// pins(p) -> {in, out}, init(p), evaluate(p, state, inputs, previous, allowEdge)
// -> {out, state, forbidden}, optional normalize(p) and expression(p, names).

const numbered = (n) => Array.from({ length: n }, (_, i) => String(i + 1));

const gateParams = [
  { name: 'inputs', kind: 'int', default: 2, min: 2, max: 4 },
  { name: 'negated', kind: 'pins', default: [] },
];

const andGate = {
  type: 'and', category: 'gate', symbol: '&', params: gateParams,
  pins: (p) => ({ in: numbered(p.inputs), out: ['Q'] }),
  init: () => null,
  evaluate: (p, state, inp) => ({ out: [inp.every(Boolean)], state, forbidden: false }),
  expression: (p, names) => names.join(' ∧ '),
};

const orGate = {
  type: 'or', category: 'gate', symbol: '≥1', params: gateParams,
  pins: (p) => ({ in: numbered(p.inputs), out: ['Q'] }),
  init: () => null,
  evaluate: (p, state, inp) => ({ out: [inp.some(Boolean)], state, forbidden: false }),
  expression: (p, names) => names.join(' ∨ '),
};

const notGate = {
  type: 'not', category: 'gate', symbol: '1', params: [],
  pins: () => ({ in: ['1'], out: ['Q'] }),
  init: () => null,
  evaluate: (p, state, inp) => ({ out: [!inp[0]], state, forbidden: false }),
  expression: (p, names) => '¬' + names[0],
};

const rsFlipflop = {
  type: 'rs', category: 'flipflop', symbol: '', params: [
    { name: 'priority', kind: 'enum', default: 'reset', choices: ['reset', 'set', 'none'] },
  ],
  pins: () => ({ in: ['S', 'R'], out: ['Q', 'NQ'] }),
  init: () => 0,
  evaluate(p, state, inp) {
    const [s, r] = inp;
    if (s && r) {
      if (p.priority === 'set') state = 1;
      else if (p.priority === 'none') return { out: [false, false], state: 0, forbidden: true };
      else state = 0;
    } else if (s) state = 1;
    else if (r) state = 0;
    return { out: [state === 1, state !== 1], state, forbidden: false };
  },
};

const mod = (a, m) => ((a % m) + m) % m;

function counter(type, direction) {
  return {
    type, category: 'counter', symbol: 'CTR', direction, params: [
      { name: 'bits', kind: 'int', default: 4, min: 1, max: 8 },
      { name: 'edge', kind: 'enum', default: 'rising', choices: ['rising', 'falling'] },
      { name: 'start', kind: 'int', default: 0, min: 0, max: 255 },
      { name: 'modulo', kind: 'optint', default: null, min: 2, max: 256 },
      { name: 'threshold', kind: 'optint', default: null, min: 0, max: 255 },
    ],
    normalize(p) {
      const full = 2 ** p.bits;
      if (p.modulo === null || p.modulo > full) p.modulo = full;
      p.start = mod(p.start, p.modulo);
      return p;
    },
    pins(p) {
      const out = Array.from({ length: p.bits }, (_, i) => 'Q' + i);
      if (p.threshold !== null) out.push('GE');
      return { in: ['C', 'R'], out };
    },
    init: (p) => p.start,
    evaluate(p, state, inp, prev, allowEdge) {
      const [c, r] = inp;
      if (r) state = p.start;
      else if (allowEdge) {
        const active = p.edge === 'falling' ? prev[0] && !c : !prev[0] && c;
        if (active) state = mod(state + direction, p.modulo);
      }
      const out = Array.from({ length: p.bits }, (_, i) => ((state >> i) & 1) === 1);
      if (p.threshold !== null) out.push(state >= p.threshold);
      return { out, state, forbidden: false };
    },
  };
}

export const registry = {
  and: andGate,
  or: orGate,
  not: notGate,
  rs: rsFlipflop,
  counter_up: counter('counter_up', +1),
  counter_down: counter('counter_down', -1),
};

export function blockParams(def, block) {
  // Parameter object of one block: file values, else defaults, range-checked.
  const p = {};
  for (const spec of def.params) {
    let value = spec.default;
    const given = block[spec.name];
    // empty values ([] or "") mean the default, as isempty in MATLAB
    if (given !== undefined && given !== null && given !== '' && !(Array.isArray(given) && given.length === 0)) value = given;
    switch (spec.kind) {
      case 'int':
      case 'optint':
        if (value !== null) {
          value = Math.round(Number(Array.isArray(value) ? value[0] : value));
          value = Math.min(Math.max(value, spec.min), spec.max);
        }
        break;
      case 'enum':
        value = String(value);
        if (!spec.choices.includes(value)) {
          throw new SimError('dw:sim:badParameter', `Block ${block.id}: invalid value "${value}" for parameter ${spec.name}.`);
        }
        break;
      case 'pins':
        value = [...new Set([].concat(value).map((v) => Math.round(Number(v))))].sort((a, b) => a - b);
        break;
      default:
    }
    p[spec.name] = value;
  }
  return def.normalize ? def.normalize(p) : p;
}

export class SimError extends Error {
  constructor(identifier, message) {
    super(message);
    this.identifier = identifier;
  }
}
