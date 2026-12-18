// Aufrufe an den Zugangs-Server und Laden von config/zugang.json.

export class NetzFehler extends Error {}

/** Hosts, auf denen das Tor gilt, wenn config/zugang.json keine Liste nennt. */
export const STANDARD_HOSTS = Object.freeze(['temmchen.github.io']);

function hostsAus(liste) {
  if (!Array.isArray(liste)) return [...STANDARD_HOSTS];
  return liste.filter((h) => typeof h === 'string' && h.trim()).map((h) => h.trim().toLowerCase());
}

/**
 * Lädt die Einstellung { server, aktiv, hosts } von der eigenen Seite (nie vom Dienst). Schlägt das fehl
 * (z. B. file://), gilt der Zugang nur lokal als aus.
 * @param basis  Adresse, gegen die "config/zugang.json" aufgelöst wird (Standard: Wurzel des Repositorys, über web/)
 */
export async function ladeKonfig(holen = globalThis.fetch, basis = new URL('../../../', import.meta.url)) {
  // Auf GitHub Pages darf ein fehlgeschlagener Abruf das Tor nicht abschalten.
  const fallback = globalThis.location?.origin === 'https://temmchen.github.io'
    ? { server: 'https://werkbank-zugang.temmchen.workers.dev', aktiv: true, hosts: [...STANDARD_HOSTS] }
    : { server: '', aktiv: false, hosts: [...STANDARD_HOSTS] };
  try {
    const r = await holen(new URL('config/zugang.json', basis), { cache: 'no-store' });
    if (!r.ok) return fallback;
    const k = await r.json();
    const server = typeof k.server === 'string' ? k.server.trim().replace(/\/+$/, '') : '';
    const gueltig = /^https?:\/\/[^\s]+$/.test(server);
    if (fallback.aktiv && (!gueltig || typeof k.aktiv !== 'boolean')) return fallback;
    return { server: gueltig ? server : '', aktiv: k.aktiv === true, hosts: hostsAus(k.hosts) };
  } catch {
    return fallback;
  }
}

/** Ob das Tor auf diesem Host gilt: Server eingetragen, eingeschaltet und Host in der Liste. */
export function torAktiv(konfig, host) {
  const h = String(host || '').toLowerCase();
  return !!(konfig && konfig.aktiv && konfig.server && h && hostsAus(konfig.hosts).includes(h));
}

/**
 * POST mit JSON an den Server. Liefert { status, daten }; wirft NetzFehler, wenn der Server nicht erreichbar ist.
 */
export async function rufe(holen, server, pfad, body = {}, { token, zeitMs = 8000 } = {}) {
  const abbruch = typeof AbortController === 'function' ? new AbortController() : null;
  const uhr = abbruch ? setTimeout(() => abbruch.abort(), zeitMs) : null;
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const r = await holen(server + pfad, {
      method: 'POST', headers, body: JSON.stringify(body), signal: abbruch?.signal, cache: 'no-store',
    });
    let daten = null;
    try { daten = await r.json(); } catch { daten = null; }
    return { status: r.status, daten: daten || {} };
  } catch (e) {
    throw new NetzFehler(String(e && e.message));
  } finally {
    if (uhr) clearTimeout(uhr);
  }
}
