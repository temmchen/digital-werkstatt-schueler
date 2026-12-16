// Oberflächentexte des Zugangstors (DE und FR). Übernommen aus der Werkbank Elektrotechnik bzw. der Smarthome-
// Werkstatt (gleicher Dienst); nur die Texte des Tors, die Freigabeseite gehört zur Werkbank.
import { lesen, schreiben } from './ablage.js';

export const TEXTE = {
  de: {
    titel: 'Digital-Werkstatt',
    sprache: 'FR',
    // Tor (Gäste)
    nurMitEinladung: 'Zugang nur mit Einladung. Bitte den QR-Code deiner Lehrkraft scannen.',
    nameFrage: 'Wie sollen wir dich nennen?',
    nameHinweis: 'Vorname oder Kürzel (2–24 Zeichen) – kein Nachname nötig.',
    namePlatzhalter: 'z. B. Lea oder LM',
    anfrageSenden: 'Anfrage senden',
    wartet: 'Wartet auf Freigabe …',
    wartetHinweis: 'Deine Lehrkraft sieht deine Anfrage und gibt sie frei. Diese Seite offen lassen.',
    abbrechen: 'Abbrechen',
    abgelehnt: 'Die Anfrage wurde abgelehnt.',
    gesperrt: 'Dieser Zugang wurde gesperrt.',
    widerrufen: 'Dein Zugang gilt nicht mehr. Bitte erneut mit einer Einladung anmelden.',
    software: 'Dieser Zugang gilt nicht für die Digital-Werkstatt. Bitte an die Lehrkraft wenden.',
    abgelaufen: 'Dein Zugang ist abgelaufen. Bitte erneut mit einer Einladung anmelden.',
    einladung: 'Diese Einladung ist unbekannt. Bitte den QR-Code noch einmal scannen.',
    einladung_beendet: 'Diese Einladung ist beendet.',
    einladung_abgelaufen: 'Diese Einladung ist abgelaufen.',
    einladung_geschlossen: 'Für diese Einladung sind gerade keine Anfragen möglich.',
    einladung_voll: 'Diese Einladung ist voll.',
    name: 'Bitte 2–24 Zeichen: Buchstaben, Ziffern, Leerzeichen, Punkt, Bindestrich oder Apostroph.',
    zu_viele: 'Zu viele Versuche. Bitte in einer Minute erneut versuchen.',
    keinNetz: 'Keine Verbindung zum Server. Bitte Netz prüfen.',
    nicht_eingerichtet: 'Der Zugang ist noch nicht fertig eingerichtet.',
    fehler: 'Das hat nicht geklappt. Bitte erneut versuchen.',
    erneut: 'Erneut versuchen',
    lehrer: 'Lehrkraft? Mit Passkey anmelden',
    passkeyAbbruch: 'Anmeldung abgebrochen oder Passkey unbekannt.',
    passkeyFehlt: 'Dieses Gerät oder dieser Browser unterstützt keine Passkeys.',
    // Tor (Zugang mit Passwort)
    zugangKnopf: 'Mit Zugang anmelden',
    zugangHinweis: 'Anmeldename und Passwort bekommst du von deiner Lehrkraft.',
    anmeldename: 'Anmeldename',
    passwort: 'Passwort',
    anmeldenKnopf: 'Anmelden',
    zurueck: 'Zurück',
    zugang_anmeldung: 'Anmeldename oder Passwort falsch.',
    zugang_gesperrt: 'Dieser Zugang ist gesperrt. Bitte an die Lehrkraft wenden.',
    zugang_abgelaufen: 'Dieser Zugang ist abgelaufen. Bitte an die Lehrkraft wenden.',
    zugang_widerrufen: 'Dein Zugang gilt nicht mehr (z. B. neues Passwort). Bitte erneut anmelden.',
    zugang_zu_viele: 'Zu viele Versuche. Bitte später erneut versuchen (bis zu 15 Minuten).',
    zugang_eingabe: 'Bitte Anmeldename und Passwort eingeben.',
    zugang_wartet: 'Dein Zugang ist noch nicht freigegeben. Bitte warten, bis die Lehrkraft ihn freigibt.',
    // Tor (Zugang beantragen)
    antragKnopf: 'Zugang beantragen',
    antragHinweis: 'Deine Lehrkraft gibt den Antrag frei. Danach meldest du dich mit deinem Anmeldenamen und diesem Passwort an.',
    antragName: 'Dein Name',
    antragPasswort2: 'Passwort wiederholen',
    antragNotiz: 'Klasse oder Notiz (wahlweise)',
    antragSenden: 'Antrag senden',
    antragKennung: 'Dein Anmeldename: {x} – bitte merken.',
    antragWartetHinweis: 'Diese Seite offen lassen: Nach der Freigabe öffnet sich die Digital-Werkstatt von selbst. Später meldest du dich mit Anmeldename und Passwort an.',
    antrag_aus: 'Anträge sind gerade nicht möglich.',
    antrag_voll: 'Gerade sind zu viele Anträge offen. Bitte später erneut versuchen.',
    antrag_name: 'Name: 2–40 Zeichen – Buchstaben, Ziffern, Leerzeichen, Punkt, Bindestrich oder Apostroph.',
    antrag_passwort: 'Passwort: 8–64 Zeichen.',
    antrag_ungleich: 'Die beiden Passwörter stimmen nicht überein.',
    antrag_notiz: 'Klasse oder Notiz: höchstens 40 Zeichen, ohne Zeichen wie < > & ".',
    antrag_abgelehnt: 'Dein Antrag wurde abgelehnt oder ist verfallen.',
  },
  fr: {
    titel: 'Digital-Werkstatt',
    sprache: 'DE',
    nurMitEinladung: 'Accès uniquement sur invitation. Scanne le code QR de ton enseignant·e.',
    nameFrage: 'Comment veux-tu t’appeler ?',
    nameHinweis: 'Prénom ou initiales (2 à 24 caractères) – pas besoin de nom de famille.',
    namePlatzhalter: 'p. ex. Léa ou LM',
    anfrageSenden: 'Envoyer la demande',
    wartet: 'En attente de validation …',
    wartetHinweis: 'Ton enseignant·e voit ta demande et la valide. Laisse cette page ouverte.',
    abbrechen: 'Annuler',
    abgelehnt: 'La demande a été refusée.',
    gesperrt: 'Cet accès a été bloqué.',
    widerrufen: 'Ton accès n’est plus valable. Connecte-toi à nouveau avec une invitation.',
    software: 'Cet accès ne vaut pas pour la Digital-Werkstatt. Adresse-toi à ton enseignant·e.',
    abgelaufen: 'Ton accès a expiré. Connecte-toi à nouveau avec une invitation.',
    einladung: 'Invitation inconnue. Scanne à nouveau le code QR.',
    einladung_beendet: 'Cette invitation est terminée.',
    einladung_abgelaufen: 'Cette invitation a expiré.',
    einladung_geschlossen: 'Les demandes pour cette invitation sont fermées pour le moment.',
    einladung_voll: 'Cette invitation est complète.',
    name: '2 à 24 caractères : lettres, chiffres, espace, point, trait d’union ou apostrophe.',
    zu_viele: 'Trop de tentatives. Réessaie dans une minute.',
    keinNetz: 'Pas de connexion au serveur. Vérifie le réseau.',
    nicht_eingerichtet: 'L’accès n’est pas encore configuré.',
    fehler: 'Cela n’a pas fonctionné. Réessaie.',
    erneut: 'Réessayer',
    lehrer: 'Enseignant·e ? Connexion par clé d’accès',
    passkeyAbbruch: 'Connexion annulée ou clé d’accès inconnue.',
    passkeyFehlt: 'Cet appareil ou ce navigateur ne prend pas en charge les clés d’accès.',
    zugangKnopf: 'Se connecter avec un accès',
    zugangHinweis: 'Ton enseignant·e te donne l’identifiant et le mot de passe.',
    anmeldename: 'Identifiant',
    passwort: 'Mot de passe',
    anmeldenKnopf: 'Se connecter',
    zurueck: 'Retour',
    zugang_anmeldung: 'Identifiant ou mot de passe incorrect.',
    zugang_gesperrt: 'Cet accès est bloqué. Adresse-toi à ton enseignant·e.',
    zugang_abgelaufen: 'Cet accès a expiré. Adresse-toi à ton enseignant·e.',
    zugang_widerrufen: 'Ton accès n’est plus valable (p. ex. nouveau mot de passe). Reconnecte-toi.',
    zugang_zu_viele: 'Trop de tentatives. Réessaie plus tard (jusqu’à 15 minutes).',
    zugang_eingabe: 'Saisis l’identifiant et le mot de passe.',
    zugang_wartet: 'Ton accès n’est pas encore validé. Attends que ton enseignant·e le valide.',
    antragKnopf: 'Demander un accès',
    antragHinweis: 'Ton enseignant·e valide la demande. Ensuite, tu te connectes avec ton identifiant et ce mot de passe.',
    antragName: 'Ton nom',
    antragPasswort2: 'Répéter le mot de passe',
    antragNotiz: 'Classe ou remarque (facultatif)',
    antragSenden: 'Envoyer la demande',
    antragKennung: 'Ton identifiant : {x} – à retenir.',
    antragWartetHinweis: 'Laisse cette page ouverte : après la validation, l’atelier s’ouvre tout seul. Plus tard, connecte-toi avec ton identifiant et ton mot de passe.',
    antrag_aus: 'Les demandes ne sont pas possibles pour le moment.',
    antrag_voll: 'Trop de demandes en attente. Réessaie plus tard.',
    antrag_name: 'Nom : 2 à 40 caractères – lettres, chiffres, espace, point, trait d’union ou apostrophe.',
    antrag_passwort: 'Mot de passe : 8 à 64 caractères.',
    antrag_ungleich: 'Les deux mots de passe ne sont pas identiques.',
    antrag_notiz: 'Classe ou remarque : 40 caractères au maximum, sans caractères comme < > & ".',
    antrag_abgelehnt: 'Ta demande a été refusée ou a expiré.',
  },
};

const SPRACHE = 'sprache';

/** Aktuelle Sprache: Wahl in der Maske, sonst ?lang=, sonst Sprache der App, der Seite, des Browsers. */
export function sprache() {
  const gewaehlt = lesen(SPRACHE);
  if (gewaehlt === 'de' || gewaehlt === 'fr') return gewaehlt;
  // ?lang=fr bzw. die gespeicherte Sprache der Digital-Werkstatt (web/js/app.js)
  try {
    const adresse = new URL(globalThis.location?.href ?? '').searchParams.get('lang');
    if (adresse === 'de' || adresse === 'fr') return adresse;
  } catch { /* ohne Adresse */ }
  try {
    const app = JSON.parse(globalThis.localStorage?.getItem('digital-werkstatt.settings') ?? '{}')?.language;
    if (app === 'de' || app === 'fr') return app;
  } catch { /* gesperrt oder beschädigt */ }
  const seite = (globalThis.document?.documentElement?.lang || '').slice(0, 2);
  if (seite === 'fr' || seite === 'de') return seite;
  return (globalThis.navigator?.language || 'de').toLowerCase().startsWith('fr') ? 'fr' : 'de';
}

export function spracheWechseln() {
  const neu = sprache() === 'de' ? 'fr' : 'de';
  schreiben(SPRACHE, neu);
  return neu;
}

/** Text zum Schlüssel in der aktuellen Sprache; {x} wird ersetzt. Unbekannte Schlüssel → allgemeiner Fehler. */
export function t(schluessel, x = '') {
  const s = TEXTE[sprache()];
  return (s[schluessel] ?? s.fehler).replace('{x}', x);
}

/** Maskiert Text für HTML: Kein eingeschleuster Name kann Markup werden. */
export function maskiere(text) {
  return String(text ?? '').replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
}
