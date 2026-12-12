// Text exports of a simulation result: CSV raw data and TikZ (tikz-timing), as +dw/+export/diagram.m.
import { BAR, toLatex } from './notation.js';
const labelOf = (t, mode) => (mode === 'name' ? t.name : t.label);

export function toCsv(result, labelMode = 'both') {
  const lines = [['k', ...result.traces.map((t) => labelOf(t, labelMode))].join(';')];
  for (let k = 0; k < result.steps; k++) lines.push([k, ...result.traces.map((t) => t.values[k])].join(';'));
  return lines.join('\n');
}

export function toTikz(result, labelMode = 'both') {
  const lines = ['% \\usepackage{tikz-timing}', '\\begin{tikztimingtable}[timing/slope=0, timing/wscale=1.6]'];
  for (const t of result.traces) {
    const parts = [];
    let start = 0;
    for (let k = 1; k <= result.steps; k++) {
      if (k < result.steps && t.values[k] === t.values[start]) continue;
      const len = k - start;
      const v = t.values[start];
      parts.push(t.kind === 'bus' ? `${len}D{${v}}` : `${len}${v ? 'H' : 'L'}`);
      start = k;
    }
    const label = latexLabel(labelOf(t, labelMode));
    lines.push(`  ${label} & ${parts.join(' ')} \\\\`);
  }
  lines.push('\\extracode');
  lines.push(`  \\begin{pgfonlayer}{background}\\vertlines[help lines, dashed]{0,1,...,${result.steps}}\\end{pgfonlayer}`);
  lines.push('\\end{tikztimingtable}');
  return lines.join('\n');
}

// TikZ label: names with the bar (Q̄) and "¬…" become \overline{…}; · and _ are escaped
export function latexLabel(text) {
  const escText = (t) => t.replaceAll('_', '\\_').replaceAll('·', '$\\cdot$');
  const barred = new RegExp(`((?:[^${BAR}]${BAR})+)`, 'gu');
  return String(text).split(barred).map((part, i) => {
    if (i % 2) return `$\\overline{${part.replaceAll(BAR, '').replaceAll('_', '\\_')}}$`;
    return part.includes('¬') ? `$${toLatex(part)}$` : escText(part);
  }).join('');
}
