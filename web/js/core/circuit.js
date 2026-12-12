// Circuit file format "digital-werkstatt/1": normalising, reading, writing.
// Same rules as +dw/+io/normalizeCircuit.m and saveCircuit.m.
import { SimError } from './blocks.js';

const LISTS = ['inputs', 'outputs', 'blocks', 'wires', 'probes'];

export function normalizeCircuit(source) {
  const c = structuredClone(source ?? {});
  if (!c.format) c.format = 'digital-werkstatt/1';
  if (c.format !== 'digital-werkstatt/1') throw new SimError('dw:io:badFormat', `Unsupported circuit format "${c.format}".`);
  for (const name of LISTS) {
    const v = c[name];
    c[name] = v == null ? [] : Array.isArray(v) ? v : [v];
  }
  for (const i of c.inputs) {
    if (!i.name) i.name = i.id;
    if (!i.type) i.type = 'switch';
  }
  for (const o of c.outputs) if (!o.name) o.name = o.id;
  for (const p of c.probes) if (!p.name) p.name = p.id;
  if (!c.title) c.title = { de: '', fr: '' };
  else if (typeof c.title === 'string') c.title = { de: c.title, fr: c.title };
  if (!c.stimulus || typeof c.stimulus !== 'object') c.stimulus = {};
  return c;
}

export function circuitToJson(circuit) {
  // Fixed field order, two-space indentation: MATLAB and the web write comparable files.
  const c = normalizeCircuit(circuit);
  const out = { format: 'digital-werkstatt/1', title: c.title };
  for (const name of LISTS) out[name] = c[name];
  out.stimulus = c.stimulus;
  if (c.steps) out.steps = c.steps;
  return JSON.stringify(out, null, 2);
}

export function parseCircuit(text) {
  return normalizeCircuit(JSON.parse(text));
}
