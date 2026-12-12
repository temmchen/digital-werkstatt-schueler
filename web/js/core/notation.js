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

// ----- input: NOT is written as a bar in the input field too ------------------
// The text keeps combining bars (A̅); fromBars turns them back into ¬ for the parser.
//   ¬A, !A, ~A, A'          → A̅          (also ¬S1 → S̅1̅)
//   ¬(A ∨ B), (A ∨ B)'      → A̅ ̅∨̅ ̅B̅   (one bar over the bracket, brackets go away)
const NAME_CHAR = /[\p{L}\p{N}_]/u;
const NOT_SIGN = new Set(['¬', '!', '~']);

function units(text) {
  const s = String(text ?? '');
  const list = [];
  for (let i = 0; i < s.length;) {
    let n = 0;
    let j = i + 1;
    while (s[j] === '̅' || s[j] === '̄') { n += 1; j += 1; }
    if (s[i] !== '̅' && s[i] !== '̄') list.push({ c: s[i], n, gone: false, at: list.length });
    i = j;
  }
  return list;
}
const alive = (u) => u.filter((x) => !x.gone);
// one more bar over u[a..b]; spaces inside go away (a bar over a space looks like a dash)
function barRange(u, a, b) {
  for (let m = a; m <= b; m += 1) { if (u[m].c === ' ') u[m].gone = true; else u[m].n += 1; }
}
const isName = (x) => x && NAME_CHAR.test(x.c);
function closing(u, k) {                  // index of the ")" matching the "(" at k
  let depth = 0;
  for (let m = k; m < u.length; m += 1) {
    if (u[m].c === '(') depth += 1;
    else if (u[m].c === ')' && --depth === 0) return m;
  }
  return -1;
}
function opening(u, k) {                  // index of the "(" matching the ")" at k
  let depth = 0;
  for (let m = k; m >= 0; m -= 1) {
    if (u[m].c === ')') depth += 1;
    else if (u[m].c === '(' && --depth === 0) return m;
  }
  return -1;
}
// bar the operand ending at k (name or bracket); true if done
function barBefore(u, k) {
  if (isName(u[k])) {
    let a = k;
    while (a > 0 && isName(u[a - 1])) a -= 1;
    for (let m = a; m <= k; m += 1) u[m].n += 1;
    return true;
  }
  if (u[k]?.c === ')') {
    const a = opening(u, k);
    if (a < 0) return false;
    u[a].gone = true; u[k].gone = true;
    barRange(u, a + 1, k - 1);
    return true;
  }
  return false;
}
function convert(list) {
  for (let changed = true; changed;) {
    changed = false;
    const u = alive(list);
    for (let k = u.length - 1; k >= 0 && !changed; k -= 1) {   // innermost first
      const x = u[k];
      if (NOT_SIGN.has(x.c) && x.n === 0) {
        const v = u[k + 1];
        if (isName(v)) {
          let e = k + 1;
          while (isName(u[e + 1])) e += 1;
          for (let m = k + 1; m <= e; m += 1) u[m].n += 1;
          x.gone = true; changed = true;
        } else if (v?.c === '(') {
          const e = closing(u, k + 1);
          if (e > 0) {
            x.gone = true; v.gone = true; u[e].gone = true;
            barRange(u, k + 2, e - 1);
            changed = true;
          }
        }
      }
    }
    for (let k = 1; k < u.length && !changed; k += 1) {        // postfix A', innermost first
      if (u[k].c === "'" && u[k].n === 0 && barBefore(u, k - 1)) { u[k].gone = true; changed = true; }
    }
  }
}
function write(list, anchor) {           // text and the caret after unit "anchor" (-1 = start)
  let text = '';
  let caret = 0;
  for (const x of list) {
    if (!x.gone) text += x.c + BAR.repeat(x.n);
    if (x.at <= anchor) caret = text.length;
  }
  return { text, caret };
}
// caret = index in text; returns {text, caret}
function caretUnit(text, caret) {
  return units(String(text ?? '').slice(0, caret)).length - 1;
}
export function toBars(text, caret = String(text ?? '').length, typed = '') {
  const list = units(text);
  const anchor = caretUnit(text, caret);
  // a letter typed right after a barred name belongs to it (S̅ + 1 → S̅1̅)
  if (typed.length === 1 && NAME_CHAR.test(typed) && anchor > 0 && list[anchor]?.c === typed && list[anchor].n === 0
      && isName(list[anchor - 1]) && list[anchor - 1].n > 0) list[anchor].n = list[anchor - 1].n;
  convert(list);
  return write(list, anchor);
}
// the NOT button: bar the selection, else the operand before the caret, else type "¬"
export function barAt(text, start, end = start) {
  const list = units(text);
  const a = caretUnit(text, start) + 1;
  let b = caretUnit(text, end);
  if (b >= a) {
    let i = a;
    while (i <= b && list[i].c === ' ') i += 1;
    while (b >= i && list[b].c === ' ') b -= 1;
    if (list[i]?.c === '(' && closing(list, i) === b) { list[i].gone = true; list[b].gone = true; i += 1; b -= 1; }
    barRange(list, i, b);
    return write(list, caretUnit(text, end));
  }
  const k = a - 1;
  if (k >= 0 && barBefore(alive(list), alive(list).indexOf(list[k]))) return write(list, k);
  const s = String(text ?? '');
  return toBars(s.slice(0, start) + '¬' + s.slice(end), start + 1);
}
