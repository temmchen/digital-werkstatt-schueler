// Display of NOT as a bar over the letter (Ā) or over a whole bracket (A ∧ B with one bar).
// Inside the program NOT stays "¬" (equations, files, tests); only the display changes.
// Same rules as +dw/+logic/notTree.m, toHtml.m, toLatex.m, toUnicode.m.
//
//   ¬A, ¬S1, ¬Cin     bar over the name
//   ¬(A ∧ B)          bar over the bracket content, the brackets go away
//   ¬¬A, ¬(¬A ∧ B)    bars stack (the outer one higher)
//   ¬ before anything else stays as it is

export const BAR = '̅';                 // combining overline
const NAME = /^[\p{L}\p{N}_̅]+/u;

// Tree: array of strings and {not: tree} items.
export function notTree(text) {
  const s = String(text ?? '');
  const out = [];
  let plain = '';
  let i = 0;
  const flush = () => { if (plain) out.push(plain); plain = ''; };
  while (i < s.length) {
    const op = operand(s, i);
    if (op) { flush(); out.push(op.item); i = op.end; continue; }
    plain += s[i];
    i += 1;
  }
  flush();
  return out;
}

// "¬" at i followed by a name, a bracket or another "¬": {item, end}, else null
function operand(s, i) {
  if (s[i] !== '¬') return null;
  const j = i + 1;                       // the operand follows directly ("¬ geht" stays text)
  if (s[j] === '(') {
    let depth = 0;
    for (let k = j; k < s.length; k += 1) {
      if (s[k] === '(') depth += 1;
      else if (s[k] === ')' && --depth === 0) return { item: { not: notTree(s.slice(j + 1, k)) }, end: k + 1 };
    }
    return null;
  }
  if (s[j] === '¬') {
    const inner = operand(s, j);
    return inner ? { item: { not: [inner.item] }, end: inner.end } : null;
  }
  const m = NAME.exec(s.slice(j));
  return m ? { item: { not: [m[0]] }, end: j + m[0].length } : null;
}

// number of stacked bars inside an item list
function height(tree) {
  return tree.reduce((h, x) => (typeof x === 'string' ? h : Math.max(h, 1 + height(x.not))), 0);
}

// gap above the content: a bar over other bars keeps some distance to them
const pad = (tree) => (height(tree) ? '0.12' : '0.02');

const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// HTML with <span class="ov"> (inline-block: an outer bar sits above the inner ones)
export function toHtml(text) {
  const render = (tree) => tree.map((x) => (typeof x === 'string' ? esc(x)
    : `<span class="ov" style="padding-top:${pad(x.not)}em">${render(x.not)}</span>`)).join('');
  return render(notTree(text));
}

// DOM nodes for h(): text nodes and spans (no HTML parsing of the text itself)
export function toNodes(text, doc = globalThis.document) {
  const render = (tree) => tree.map((x) => {
    if (typeof x === 'string') return doc.createTextNode(x);
    const span = doc.createElement('span');
    span.className = 'ov';
    span.style.paddingTop = `${pad(x.not)}em`;
    span.append(...render(x.not));
    return span;
  });
  return render(notTree(text));
}

// LaTeX (math mode content): \overline{...}, ∧ ∨ ⊕ as \wedge \vee \oplus
export function toLatex(text) {
  const sym = { '∧': '\\wedge ', '∨': '\\vee ', '⊕': '\\oplus ', '·': '\\cdot ', '_': '\\_', '→': '\\rightarrow ' };
  const plain = (t) => [...t].map((c) => sym[c] ?? c).join('');
  const render = (tree) => tree.map((x) => (typeof x === 'string' ? plain(x) : `\\overline{${render(x.not)}}`)).join('');
  return render(notTree(text));
}

// Plain text with the combining bar over names (¬Q -> Q̄). A bar over a bracket
// cannot be drawn this way: there the text keeps "¬(…)".
export function toUnicode(text) {
  const render = (tree) => tree.map((x) => {
    if (typeof x === 'string') return x;
    if (x.not.length === 1 && typeof x.not[0] === 'string' && NAME.test(x.not[0]) && NAME.exec(x.not[0])[0] === x.not[0]) {
      return [...x.not[0]].map((c) => (c === BAR ? c : c + BAR)).join('');
    }
    if (x.not.length === 1 && typeof x.not[0] !== 'string') {
      const inner = render(x.not);
      return /^[\p{L}\p{N}_̅]+$/u.test(inner) ? [...inner].map((c) => (c === BAR ? c : c + BAR)).join('') : `¬(${inner})`;
    }
    return `¬(${render(x.not)})`;
  }).join('');
  return render(notTree(text));
}

// Name with a bar over every character (for names of signals such as Q̄)
export const barName = (name) => [...String(name)].map((c) => c + BAR).join('');

// Input with bars: every character carries as many bars as combining overlines
// (U+0305) or macrons (U+0304) follow it. "A̅ ∧ B" -> "¬(A) ∧ B",
// "A̅ ̅∧̅ ̅B̅" -> "¬(A ∧ B)"; text without bars stays unchanged.
export function fromBars(text) {
  const s = String(text ?? '');
  if (!/[\u0304\u0305]/.test(s)) return s;
  let out = '';
  let level = 0;
  for (let i = 0; i < s.length;) {
    const c = s[i];
    let n = 0;
    let j = i + 1;
    while (s[j] === '\u0305' || s[j] === '\u0304') { n += 1; j += 1; }
    if (c === '\u0305' || c === '\u0304') { i = j; continue; }   // a bar without a letter
    if (c === '\n' || c === ';') n = 0;
    out += n > level ? '¬('.repeat(n - level) : ')'.repeat(level - n);
    level = n;
    out += c;
    i = j;
  }
  return out + ')'.repeat(level);
}
