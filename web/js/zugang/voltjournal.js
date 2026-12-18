// Gemeinsamer VoltJournal-Einstieg der beiden Digital-Werkstätten und der Werkbank.
// Im Browser liegt nur die Freigabe für diese Werkstatt und diesen Tab. Der Server
// prüft die zugehörige Journalsitzung und das Konto auch nach dem ersten Aufruf.
const JOURNAL = 'https://journal-de-classe.temmchen.workers.dev';
const FORMAT = /^[a-f0-9]{64}$/;
const PFADE = new Map([
  ['/digital-werkstatt/web/', 'digital-werkstatt'],
  ['/digital-werkstatt-schueler/web/', 'digital-werkstatt-schueler'],
  ['/werkbank-elektrotechnik/', 'werkbank-elektrotechnik'],
]);

function speichere(key, grant) {
  try {
    if (grant) sessionStorage.setItem(key, grant);
    else sessionStorage.removeItem(key);
  } catch { /* Gesperrter Speicher: Freigabe nur bis zum nächsten Laden. */ }
}

async function anfrage(holen, aktion, daten) {
  const abbruch = new AbortController();
  const timer = setTimeout(() => abbruch.abort(), 8000);
  try {
    const r = await holen(JOURNAL + '/api/workshops/' + aktion, {
      method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store',
      redirect: 'error', referrerPolicy: 'no-referrer', signal: abbruch.signal,
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten),
    });
    if ([400, 401, 403, 410].includes(r.status)) return false;
    if (r.status !== 200) return null;
    const d = await r.json();
    if (aktion === 'exchange') return typeof d.grant === 'string' && FORMAT.test(d.grant) ? d.grant : false;
    return d.ok === true;
  } catch { return null; } // Keine Offline-Freigabe
  finally { clearTimeout(timer); }
}

// Das modale Fenster sperrt auch bei Netzproblemen die Bedienung, ohne die
// laufende Schaltung durch einen Seitenwechsel zu verwerfen.
function sperre(fr, erneut) {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'VoltJournal');
  dialog.dataset.voltjournal = '';
  dialog.oncancel = (e) => e.preventDefault();
  const stil = document.createElement('style');
  stil.textContent = [
    'dialog[data-voltjournal]{box-sizing:border-box;width:min(92vw,26rem);padding:24px;border:0;border-radius:16px;background:white;color:#10274a;font:16px/1.5 system-ui}',
    'dialog[data-voltjournal]::backdrop{background:#10274a}',
    'dialog[data-voltjournal] p{margin:12px 0 20px}',
    'dialog[data-voltjournal] button,dialog[data-voltjournal] a{display:inline-block;padding:10px 16px;background:#224fd0;color:white;border:0;border-radius:9px;text-decoration:none}',
    '@media print{body{display:none!important}}',
  ].join('\n');
  const kopf = document.createElement('strong');
  kopf.textContent = 'VoltJournal';
  const text = document.createElement('p');
  const ziel = document.createElement(erneut ? 'button' : 'a');
  if (erneut) {
    text.textContent = fr ? 'Connexion interrompue. Vérifiez le réseau et réessayez dans cet onglet.'
      : 'Verbindung unterbrochen. Prüfe das Netz und versuche es in diesem Tab erneut.';
    ziel.textContent = fr ? 'Réessayer' : 'Erneut versuchen';
    ziel.onclick = erneut;
  } else {
    text.textContent = fr ? 'Accès expiré ou révoqué. Rouvrez l’atelier depuis « Outils » dans VoltJournal.'
      : 'Zugang abgelaufen oder gesperrt. Öffne die Werkstatt erneut über „Tools“ in VoltJournal.';
    ziel.textContent = fr ? 'Ouvrir VoltJournal' : 'VoltJournal öffnen';
    ziel.href = JOURNAL + '/';
    ziel.rel = 'noreferrer';
  }
  dialog.append(stil, kopf, text, ziel);
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

export async function voltJournal(holen) {
  const ort = globalThis.location;
  if (ort?.origin !== 'https://temmchen.github.io') return null;
  const tool = PFADE.get(ort.pathname.replace(/index\.html$/, ''));
  if (!tool) return null;
  const key = 'voltjournal.werkstatt.' + tool;
  const params = new URLSearchParams(ort.search);
  const fr = (params.get('lang') || params.get('sprache') || document.documentElement.lang) === 'fr';
  // Ältere zwischengespeicherte Startseiten haben noch keine frühe Übernahme.
  let code = typeof voltJournalStart === 'function' ? voltJournalStart() : null;
  if (ort.hash.startsWith('#vj=')) {
    code = ort.hash.slice(4);
    history.replaceState(history.state, '', ort.pathname + ort.search);
  }
  let grant = null;
  if (code !== null) speichere(key, null);
  else {
    if (params.has('einladung') || params.has('zugang')) return null;
    try { grant = sessionStorage.getItem(key); } catch { /* kein Speicher */ }
    if (!grant) return null;
  }
  return new Promise((resolve) => {
    let aktiv = false, gesperrt = false, dialog = null;
    async function pruefen() {
      if (aktiv || gesperrt) return;
      aktiv = true;
      const antwort = !FORMAT.test(code ?? grant) ? false : code !== null
        ? await anfrage(holen, 'exchange', { tool, code })
        : await anfrage(holen, 'check', { tool, grant });
      aktiv = false;
      if (antwort === null) {
        dialog ??= sperre(fr, pruefen);
        return;
      }
      dialog?.remove();
      dialog = null;
      if (antwort === false) {
        gesperrt = true;
        speichere(key, null);
        clearInterval(timer);
        sperre(fr);
        resolve(false);
        return;
      }
      if (code !== null) {
        grant = antwort;
        code = null;
        speichere(key, grant);
      }
      resolve(true);
    }
    const beiRueckkehr = () => { if (!document.hidden) pruefen(); };
    const timer = setInterval(beiRueckkehr, 45000);
    document.addEventListener('visibilitychange', beiRueckkehr);
    window.addEventListener('focus', beiRueckkehr);
    window.addEventListener('online', beiRueckkehr);
    window.addEventListener('pageshow', (e) => { if (e.persisted) beiRueckkehr(); });
    window.addEventListener('keydown', (e) => { if (dialog || gesperrt) e.stopImmediatePropagation(); }, true);
    pruefen();
  });
}
