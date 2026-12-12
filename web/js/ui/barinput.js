// Equation input with NOT as a bar: "¬B", "!B" or "B'" become B̅ while typing,
// the NOT button bars the selection or the name/bracket before the caret.
import { toBars, barAt } from '../core/notation.js';
import { h } from './dom.js';

const OPS = ['∧', '∨', '⊕', '(', ')'];
const OP_NAMES = ['and', 'or', 'xor', 'lpar', 'rpar'];

function put(ta, r, onChange) {
  ta.value = r.text;
  ta.selectionStart = ta.selectionEnd = r.caret;
  onChange(ta.value);
}

// wire a textarea; onChange(text) after every change
export function barInput(ta, onChange) {
  ta.addEventListener('input', (e) => {
    if (e.isComposing || !String(e.inputType ?? 'insert').startsWith('insert')) { onChange(ta.value); return; }
    const c = ta.selectionStart ?? ta.value.length;
    put(ta, toBars(ta.value, c, e.data ?? ''), onChange);
  });
  if (ta.value) ta.value = toBars(ta.value).text;
}

// the operator buttons; the first one is NOT, drawn as a bar over a letter
export function opButtons(ta, onChange, t) {
  const notBtn = h('button', { class: 'op', title: t('logic.op_not'), onclick: () => {
    put(ta, barAt(ta.value, ta.selectionStart ?? ta.value.length, ta.selectionEnd ?? ta.value.length), onChange);
    ta.focus();
  } }, h('span', { class: 'ov raw' }, 'X'));
  const ops = OPS.map((op, i) => h('button', { class: 'op', title: t(`logic.op_${OP_NAMES[i]}`), onclick: () => {
    const a = ta.selectionStart ?? ta.value.length;
    const b = ta.selectionEnd ?? a;
    const text = ta.value.slice(0, a) + op + ta.value.slice(b);
    put(ta, toBars(text, a + op.length), onChange);
    ta.focus();
  } }, op));
  return [notBtn, ...ops];
}

export const withBars = (text) => toBars(text).text;
