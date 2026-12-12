# Digital-Werkstatt – Schülerfassung · version élève

**Digitaltechnik im Browser: Gatter, Flipflops und Zähler bauen, simulieren und im Zeitablaufdiagramm verstehen.**
**L’électronique numérique dans le navigateur : construire des portes, des bascules et des compteurs, les simuler et les comprendre dans le chronogramme.**

## ▶ Starten · Démarrer

| Deutsch | Français |
|---|---|
| **<https://temmchen.github.io/digital-werkstatt-schueler/>** | **<https://temmchen.github.io/digital-werkstatt-schueler/?lang=fr>** |

Nichts installieren, kein Konto, keine Cookies, keine Werbung. Die Seite lädt nichts von fremden Servern.
Rien à installer, pas de compte, pas de cookies, pas de publicité. La page ne charge rien depuis des serveurs tiers.

![Die Schaltungs-Werkstatt](docs/img/werkstatt.png)

## Was kann ich damit machen? · Qu’est-ce que je peux faire ?

| Bereich · Zone | Deutsch | Français |
|---|---|---|
| **Werkbank · Établi** | Einen Baustein ausprobieren: Eingänge schalten, Ausgang und Wahrheitstabelle sehen. | Essayer un bloc : commuter les entrées, voir la sortie et la table de vérité. |
| **Schaltfunktion · Fonction logique** | Gleichung oder Wahrheitstabelle eingeben: Das Programm baut die Schaltung und läuft die Tabelle Zeile für Zeile durch – du siehst, wann ein Ausgang umschaltet. | Saisir une équation ou une table de vérité : le programme construit le circuit et parcourt la table ligne par ligne – tu vois quand une sortie bascule. |
| **Schaltungs-Werkstatt · Atelier** | Eigene Schaltungen bauen, prüfen, simulieren, speichern. | Construire, vérifier, simuler et enregistrer ses propres circuits. |
| **Übungen · Exercices** | 34 Übungen in 5 Stufen, mit Tipps und Kontrolle. | 34 exercices en 5 niveaux, avec indices et contrôle. |
| **Export** | Protokoll, Arbeitsblatt und Ergebnis als PDF (eine A4-Seite), Diagramm als Bild. | Compte rendu, fiche et résultat en PDF (une page A4), chronogramme en image. |

## Anleitung · Mode d’emploi

- Deutsch: [Schülerheft](docs/de/Schuelerheft.md)
- Français : [Cahier de l’élève](docs/fr/Cahier_eleve.md)

## Ohne Internet · Sans internet

Deutsch: Grüner Knopf **Code › Download ZIP**, entpacken, im entpackten Ordner ein Terminal öffnen und
`python3 web/tools/serve.py` eingeben, dann <http://127.0.0.1:8742/web/> öffnen. Ein Doppelklick auf
`web/index.html` genügt nicht: Der Browser blockiert dann das Nachladen der Programmteile.

Français : bouton vert **Code › Download ZIP**, décompresser, ouvrir un terminal dans le dossier et taper
`python3 web/tools/serve.py`, puis ouvrir <http://127.0.0.1:8742/web/?lang=fr>. Un double-clic sur
`web/index.html` ne suffit pas : le navigateur bloque alors le chargement des modules.

## Hinweise · Remarques

- Diese Fassung enthält nur die Browser-Version. Die vollständige Fassung mit MATLAB-App und Lehrerhandbuch: <https://github.com/temmchen/digital-werkstatt>.
  Cette version ne contient que la version navigateur. La version complète avec l’application MATLAB et le manuel de l’enseignant : <https://github.com/temmchen/digital-werkstatt>.
- Die Digital-Werkstatt ist kein Produkt von Siemens und steht in keiner Verbindung zu Siemens. Es werden keine Schülerdaten gespeichert; ein Name auf dem Ergebnisblatt erscheint nur im Ausdruck.
  L’atelier numérique n’est pas un produit Siemens et n’a aucun lien avec Siemens. Aucune donnée d’élève n’est enregistrée ; un nom sur la feuille de résultat n’apparaît qu’à l’impression.
- Programmcode: MIT-Lizenz (`LICENSE`). Übungen und Anleitungen: CC BY-SA 4.0 (`LICENSE-CONTENT.md`).
  Code : licence MIT. Exercices et guides : CC BY-SA 4.0.

Diese Fassung wird aus <https://github.com/temmchen/digital-werkstatt> erzeugt; Änderungen bitte dort.
Cette version est produite à partir de <https://github.com/temmchen/digital-werkstatt> ; merci d’y proposer les modifications.
