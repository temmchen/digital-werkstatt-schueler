// Texts from shared/i18n/<code>.json (same files and keys as MATLAB).
import { loadJson } from './load.js';

export class Translator {
  constructor(texts, language) {
    this.texts = texts;
    this.language = language;
  }

  static async load(base, language) {
    let texts;
    try { texts = await loadJson(`${base}/i18n/${language}.json`); } catch { throw new Error(`No language file for "${language}".`); }
    return new Translator(texts, language);
  }

  t(key, ...args) {
    let node = this.texts;
    for (const part of key.split('.')) {
      if (node && typeof node === 'object' && part in node) node = node[part];
      else return `[${key}]`;
    }
    let str = String(node);
    args.forEach((v, i) => { str = str.replaceAll(`{${i + 1}}`, String(v)); });
    return str;
  }

  pick(value) {
    if (value && typeof value === 'object' && !Array.isArray(value)) return value[this.language] ?? Object.values(value)[0];
    return value ?? '';
  }
}
