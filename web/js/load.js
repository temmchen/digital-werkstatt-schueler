// Loads a file of this repository (shared/…, config/…) as text or JSON.
// Stick edition (one HTML file opened with file://, web/tools/stick.mjs): browsers do not fetch
// files there, so the stick embeds them in globalThis.__DIGITAL_WERKSTATT_DATEN (path relative to
// the page → text) and this module reads them from there instead of the network.

function bundledKey(url) {
  const base = new URL('./', document.baseURI).href;
  const href = new URL(url, document.baseURI).href;
  return href.startsWith(base) ? decodeURIComponent(href.slice(base.length)) : href;
}

export async function loadText(url) {
  const bundled = globalThis.__DIGITAL_WERKSTATT_DATEN;
  if (bundled) {
    const key = bundledKey(url);
    if (Object.hasOwn(bundled, key)) return bundled[key];
    throw new Error(`"${key}" is missing in the stick edition.`);
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.text();
}

export async function loadJson(url) {
  return JSON.parse(await loadText(url));
}
