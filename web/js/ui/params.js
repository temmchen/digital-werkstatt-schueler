// Parameter fields of a block, input, output or probe (as +dw/+ui/paramControls.m).
import { registry, blockParams } from '../core/blocks.js';
import { h, select } from './dom.js';

export function paramControls(app, kind, item, onChange, locked = false) {
  const rows = [];
  const change = (name, value) => onChange({ ...item, [name]: value });
  const row = (label, control) => rows.push(h('label', { class: 'plabel' }, label), control);
  const spinner = (value, min, max, fn, attrs = {}) => h('input', {
    type: 'number', min, max, step: 1, value, ...attrs,
    onchange: (e) => { const v = Math.min(max, Math.max(min, Math.round(Number(e.target.value)))); fn(v); },
  });
  const clean = (v) => (String(v).trim().slice(0, 16) || item.id);
  if (kind === 'block') {
    const def = registry[item.type];
    const p = blockParams(def, item);
    row(app.t('param.type'), h('strong', {}, `${app.t(`block.${item.type}`)} (${item.id})`));
    for (const spec of def.params) {
      const label = app.t(`param.${spec.name}`);
      if (spec.kind === 'int') row(label, spinner(p[spec.name], spec.min, spec.max, (v) => change(spec.name, v)));
      else if (spec.kind === 'enum') row(label, select(spec.choices.map((c) => [c, app.t(`param.${spec.name}_${c}`)]), p[spec.name], (v) => change(spec.name, v)));
      else if (spec.kind === 'optint' && spec.name === 'modulo') row(label, spinner(p.modulo, 2, 2 ** p.bits, (v) => change('modulo', v)));
      else if (spec.kind === 'optint') {
        const active = p[spec.name] !== null;
        const value = active ? p[spec.name] : 0;
        row(label, h('span', { class: 'pins' },
          h('input', { type: 'checkbox', checked: active, 'aria-label': label, onchange: (e) => change(spec.name, e.target.checked ? Math.max(value, 1) : null) }),
          spinner(value, spec.min, spec.max, (v) => change(spec.name, v), { disabled: !active })));
      } else if (spec.kind === 'pins') {
        row(label, h('span', { class: 'pins' }, Array.from({ length: p.inputs }, (_, i) => h('label', {},
          h('input', { type: 'checkbox', checked: p.negated.includes(i + 1), onchange: (e) => {
            const list = p.negated.filter((n) => n !== i + 1);
            if (e.target.checked) list.push(i + 1);
            change('negated', list.sort((a, b) => a - b));
          } }), ` ${i + 1}`))));
      }
    }
  } else if (kind === 'input') {
    row(app.t('param.type'), h('strong', {}, `${app.t('param.inputOne')} (${item.id})`));
    row(app.t('param.name'), h('input', { type: 'text', value: item.name, disabled: locked, onchange: (e) => change('name', clean(e.target.value)) }));
    const types = ['switch', 'pushbutton_no', 'pushbutton_nc', 'clock', 'const'];
    const sel = select(types.map((c) => [c, app.t(`inputType.${c}`)]), item.type, (v) => change('type', v), { disabled: locked });
    row(app.t('param.kind'), sel);
    if (item.type === 'clock') {
      const period = item.period ?? 2;
      const high = Math.min(item.high ?? 1, period - 1);
      row(app.t('param.period'), spinner(period, 2, 64, (v) => change('period', v)));
      row(app.t('param.high'), spinner(high, 1, Math.max(1, period - 1), (v) => change('high', v)));
    } else if (item.type === 'const') {
      row(app.t('param.value'), select([[0, app.levelNames[0]], [1, app.levelNames[1]]], item.value ? 1 : 0, (v) => change('value', Number(v))));
    }
  } else {
    row(app.t('param.type'), h('strong', {}, `${app.t(`param.${kind}One`)} (${item.id})`));
    row(app.t('param.name'), h('input', { type: 'text', value: item.name, disabled: locked && kind !== 'probe', onchange: (e) => change('name', clean(e.target.value)) }));
  }
  return h('div', { class: 'params' }, rows);
}
