# Digital-Werkstatt – Schülerheft

Mit der Digital-Werkstatt untersuchst du Schaltungen der Digitaltechnik: UND, ODER, NICHT, das RS-Flipflop (Speicherbaustein mit den Eingängen S = Setzen und R = Rücksetzen) und Zähler. Du siehst sofort, wie sich die Ausgänge im Zeitablauf verhalten, und du kannst Aufgaben lösen und selbst kontrollieren.

Dieses Heft beschreibt zuerst die Grundlagen (Start, Zeitablaufdiagramm) und danach Schritt für Schritt die fünf Bereiche des Programms.

## Inhalt

1. [Erste Schritte](#1-erste-schritte)
2. [Das Zeitablaufdiagramm lesen](#2-das-zeitablaufdiagramm-lesen)
3. [Die Werkbank](#3-die-werkbank)
4. [Die Schaltfunktion](#4-die-schaltfunktion)
5. [Die Schaltungs-Werkstatt](#5-die-schaltungs-werkstatt)
6. [Die Übungen](#6-die-übungen)
7. [Der Export](#7-der-export)
8. [Drucken und PDF](#8-drucken-und-pdf)
9. [Wenn etwas nicht klappt](#9-wenn-etwas-nicht-klappt)
10. [Kleines Wörterbuch](#10-kleines-wörterbuch)

---

## 1. Erste Schritte

### Das Programm starten

Öffne in einem aktuellen Browser (Safari, Chrome, Edge oder Firefox) die Adresse

**<https://temmchen.github.io/digital-werkstatt-schueler/>**

Du musst nichts installieren. Beim ersten Öffnen meldest du dich mit dem Zugang an, den dir deine Lehrkraft gibt (Einladung per QR-Code oder Anmeldename und Passwort). Das Programm speichert nichts über dich; Einstellungen wie die Sprache bleiben nur in deinem Browser.

### Die Kopfzeile

Oben im Fenster stehen der Name des Programms und diese Bedienelemente:

| Element | Wirkung |
|---|---|
| Sprache | Wechselt zwischen Deutsch und Französisch. Das Programm merkt sich deine Wahl. |
| Pegel | `0 / 1` oder `L / H`. Mit `L / H` heißen die Pegel *Low* (niedrig, 0) und *High* (hoch, 1). Die Wahl gilt für alle Anzeigen und für die PDF-Dateien. |
| Präsentation | Macht Schrift und Diagramme größer, zum Beispiel für den Beamer (Projektor). Ein zweiter Klick schaltet zurück. |
| Hilfe | Zeigt einen kurzen Hilfetext zum Bereich, in dem du gerade bist. |
| Zahl rechts | Die Versionsnummer des Programms. |

### Die fünf Bereiche

Unter der Kopfzeile wählst du den Bereich mit einem Klick auf den Reiter:

| Reiter | Wofür |
|---|---|
| **Werkbank** | Einen einzelnen Baustein ausprobieren. |
| **Schaltfunktion** | Aus einer Gleichung oder Wahrheitstabelle die Schaltung erzeugen und die Tabelle Zeile für Zeile durchlaufen. |
| **Schaltungs-Werkstatt** | Eigene Schaltungen zeichnen und simulieren. |
| **Übungen** | 37 Aufgaben in 5 Stufen lösen und kontrollieren. |
| **Export** | Protokoll, Arbeitsblatt, Lösung und Diagramm als Datei erzeugen. |

### Schalter, Taster und Taktgeber

Die Eingänge einer Schaltung gibt es in diesen Arten:

| Art | Verhalten |
|---|---|
| **Schalter** | Bleibt in der Stellung, in die du ihn bringst. Ein Klick wechselt zwischen 0 und 1. |
| **Taster (Schließer)** | Ruhepegel 0. Ein Klick gibt einen Impuls: Der Pegel ist genau einen Schritt lang 1. |
| **Taster (Öffner)** | Ruhepegel 1. Ein Klick gibt einen Impuls: Der Pegel ist genau einen Schritt lang 0. |
| **Taktgeber** | Wechselt von selbst zwischen 0 und 1. Du bedienst ihn nicht. |
| **Konstante** | Hat immer denselben Pegel (0 oder 1). |

---

## 2. Das Zeitablaufdiagramm lesen

Das Zeitablaufdiagramm zeigt für jedes Signal, welchen Pegel es zu welchem Zeitpunkt hat. Es steht in der Werkbank, in der Werkstatt (Simulation), bei den Übungen und in den PDF-Dateien.

![Die Werkbank mit Baustein, Tabelle und Zeitablaufdiagramm](../img/werkbank.png)

### Schritt k

- Die Zeit läuft in **Schritten**. Jeder Schritt hat eine Nummer **k**: k = 0, 1, 2, 3, …
- Ein Kästchen im Diagramm ist ein Schritt. Am unteren Rand stehen die Schrittnummern.
- Innerhalb eines Schritts ändert sich ein Pegel nicht. Eine Änderung gibt es nur von einem Schritt zum nächsten.
- In Werkbank und Werkstatt steht rechts neben jeder Spur der aktuelle Wert. In der Bedienleiste über dem Diagramm steht `k = …` mit der Nummer des letzten Schritts. Wenn du einen Cursor gesetzt hast (siehe unten), gelten Wert und `k` für den markierten Schritt.

### Spuren

Jede Zeile ist eine **Spur**. Die Reihenfolge ist immer gleich:

1. Eingänge (zum Beispiel `I1 · A`; in der Werkbank und bei Übungen nur der Name),
2. Messpunkte (`M1`, `M2`, …), die du in der Werkstatt gesetzt hast,
3. der Zählerstand eines Zählers (Spur `Z`, mit Zahlen statt Pegeln),
4. Ausgänge.

Eine Spur mit Pegeln zeichnet eine Linie oben (1 bzw. H) oder unten (0 bzw. L). Die Spur eines Zählers zeigt zwei Linien mit Zahlen dazwischen. Bei jedem neuen Zählerstand kreuzen sich die Linien. Die Zahlen kannst du als Dezimalzahl (`dez`), Binärzahl (`bin`) oder Hexadezimalzahl (`hex`) anzeigen lassen.

### Flankenpfeile

Eine **Flanke** ist der Wechsel eines Signals: von 0 auf 1 ist die **steigende** Flanke, von 1 auf 0 die **fallende**.

- Ein Zähler zählt nur bei einer Flanke an seinem Takteingang `C`. Welche Flanke gilt, stellst du am Zähler ein (`steigend` oder `fallend`).
- Am Signal, das den Takteingang eines Zählers speist, zeichnet das Diagramm an jeder passenden Flanke einen kleinen Pfeil: Pfeilspitze nach oben bei steigender, nach unten bei fallender Flanke.
- Im Schritt k = 0 gibt es nie eine Flanke. Der Zähler beginnt mit seinem Startwert, auch wenn der Takt schon 1 ist. Die erste Flanke kann frühestens bei k = 1 auftreten.

### Schraffur: instabil und verboten

Manchmal ist ein Schritt rot (am Bildschirm) oder schwarz (im Ausdruck) **schraffiert**. Die Legende lautet: *Schraffiert: instabiler oder verbotener Zustand.*

- **Instabil:** Die Schaltung findet in diesem Schritt keinen stabilen Zustand. Typisches Beispiel: Ein NICHT-Glied, dessen Ausgang auf den eigenen Eingang zurückgeführt ist. Es würde ständig zwischen 0 und 1 wechseln. Im Fenster steht dann: *instabil: Die Schaltung findet in diesem Schritt keinen stabilen Zustand.* Der gezeigte Pegel in diesem Schritt hat keine Aussagekraft.
- **Verboten:** Ein RS-Flipflop ohne Vorrang hat den Zustand S = 1 und R = 1 gleichzeitig. Dann steht im Fenster: *verbotener Zustand: S und R sind gleichzeitig 1.* Beide Ausgänge des Flipflops sind in diesem Schritt 0 und schraffiert.
- **Falsch** (bei Übungen): Nach einem Klick auf „Kontrolle“ sind die Schritte schraffiert, in denen deine Eintragung nicht stimmt. Das hat nichts mit „instabil“ zu tun. Die Legende steht dann im Ausdruck: *Schraffierte Schritte sind falsch.*

### Den Cursor benutzen

Klicke in der Werkbank oder der Werkstatt (Simulation) auf einen Schritt im Diagramm. Der Schritt wird markiert, und alle Anzeigen (Lampen, Tabelle, Schaltplan) zeigen die Werte dieses Schritts. Mit `Cursor aus` schaltest du den Cursor ab. Die Schaltflächen `◀` und `▶` verschieben den sichtbaren Ausschnitt, `−` und `+` ändern die Zahl der sichtbaren Schritte, `Alles zeigen` zeigt den ganzen Verlauf.

---

## 3. Die Werkbank

In der Werkbank untersuchst du **einen** Baustein.

### Baustein wählen und einstellen

1. Klicke auf den Reiter **Werkbank**.
2. Links im Feld **Baustein** wählst du die Art: `UND`, `ODER`, `NICHT`, `RS-Flipflop`, `Vorwärtszähler` oder `Rückwärtszähler`.
3. Darunter stehen die Parameter des Bausteins:

| Baustein | Parameter |
|---|---|
| UND, ODER | `Eingänge` (2 bis 4); `negiert`: Für jeden Eingang ein Häkchen. Ein negierter Eingang wirkt wie ein NICHT-Glied vor dem Eingang. |
| NICHT | keine |
| RS-Flipflop | `Vorrang`: `rücksetzdominant` (bei S = R = 1 gewinnt R, Q wird 0), `setzdominant` (bei S = R = 1 gewinnt S, Q wird 1) oder `ohne Vorrang` (S = R = 1 ist verboten). |
| Zähler | `Bitbreite` (1 bis 8), `Flanke` (`steigend` oder `fallend`), `Startwert`, `Modulo` (der Zähler zählt von 0 bis Modulo − 1 und beginnt dann wieder bei 0) und `Schwelle` (optional: Häkchen setzen; dann gibt es einen zusätzlichen Ausgang `Z≥n`, der 1 ist, solange der Zählerstand mindestens n ist). |

4. Unter den Parametern wählst du für jeden Eingang des Bausteins die Art: `Schalter`, `Taster (Schließer)`, `Taster (Öffner)` oder `Taktgeber`. Bei Gattern und Flipflops sind die Eingänge zu Beginn Schalter, bei Zählern Taster.

![Die Werkbank](../img/werkbank.png)

### Die Anzeigen

- **Schaltzeichen** (Mitte): das Symbol des Bausteins nach IEC (*International Electrotechnical Commission*, internationale elektrotechnische Normung). In der Simulation siehst du darin die aktuellen Pegel. Darunter steht die Gleichung, zum Beispiel `Q = A ∧ B` (∧ bedeutet UND, ∨ bedeutet ODER, ein Querstrich wie bei A̅ bedeutet NICHT).
- **Tabelle** (rechts): bei Gattern die Wahrheitstabelle, beim RS-Flipflop die Zustandstabelle, beim Zähler die Zähltabelle. Ein Pfeil `◀` markiert die Zeile, die gerade gilt.
- **Lampen** (in der Zeile über dem Diagramm, rechts neben den Eingängen): Für jeden Ausgang leuchtet eine Lampe gelb, wenn er 1 ist.
- **Zeitablaufdiagramm** (unten): wächst bei jedem Schritt mit.

### Eingänge bedienen

Unter **Eingänge:** stehen die Bedienelemente:

1. **Schalter** (`A: 0`): Klicke darauf. Er wechselt zwischen 0 und 1.
2. **Taster** (`S ⏷ (0)`): Klicke darauf. Er gibt einen Impuls von einem Schritt Länge.
3. Ein **Taktgeber** hat keine Taste. Er läuft von selbst.

### Die drei Betriebsarten

Oberhalb des Diagramms wählst du die **Betriebsart**:

**Schritt** (Voreinstellung)

- Ist das Häkchen `Schritt bei Klick` gesetzt, führt jeder Klick auf einen Eingang sofort einen Schritt aus. Beim Taster entstehen zwei Schritte: der Impuls und gleich danach der Ruhepegel.
- Ohne dieses Häkchen stellst du erst die Eingänge ein und klickst dann auf `Schritt weiter`. Das ist praktisch, wenn mehrere Eingänge **im selben Schritt** wechseln sollen.
- `Schritt weiter` führt immer genau einen Schritt aus. Ein Taktgeber läuft dabei weiter.

**Lauf**

1. Wähle `Lauf` und klicke auf `Start`.
2. Die Schritte laufen von selbst. Das Tempo stellst du im Feld daneben ein (`0,2 s`, `0,5 s`, `1 s` oder `2 s` je Schritt).
3. Während des Laufs bedienst du die Eingänge wie gewohnt. Mit `Pause` hältst du an.
4. Wenn du zwei Minuten lang nichts bedienst, hält der Lauf von selbst an. Es erscheint ein Hinweis.

**Plan**

1. Wähle `Plan`. Das Diagramm zeigt jetzt mindestens 16 Schritte im Voraus.
2. Klicke im Diagramm in die Spur eines Eingangs auf den Schritt, den du ändern willst. Der Pegel wechselt, und die Ausgänge werden für den ganzen Verlauf neu berechnet.
3. Mit `+ Schritte` und `− Schritte` verlängerst oder kürzt du den Verlauf um je 8 Schritte (mindestens 8, höchstens 512).
4. Die Spuren von Taktgebern und Konstanten kannst du nicht ändern.

Mit `Neu beginnen` löschst du den bisherigen Verlauf und setzt alle Speicher zurück.

---

## 4. Die Schaltfunktion

Hier gehst du den umgekehrten Weg: Du gibst eine **Gleichung** oder eine **Wahrheitstabelle** vor, und das Programm baut daraus die Schaltung. Danach läuft es Zeile für Zeile durch die Wahrheitstabelle. So siehst du, bei welcher Eingangskombination sich ein Ausgang ändert.

### Eine Gleichung eingeben

Wähle oben `Gleichung` und schreibe zum Beispiel

```
Q = A ∧ B̅ ∨ C
```

Die Zeichen findest du auf den Knöpfen unter dem Eingabefeld. Du kannst sie auch mit der Tastatur schreiben:

| Verknüpfung | Zeichen | auch erlaubt |
|---|---|---|
| NICHT | A̅ (Querstrich-Knopf) | `!A`, `¬A`, `~A`, `A'` – wird sofort zu A̅ |
| UND | `A ∧ B` | `A & B`, `A * B`, `A UND B` |
| ODER | `A ∨ B` | `A \| B`, `A + B`, `A ODER B` |
| XOR (exklusives ODER) | `A ⊕ B` | `A ^ B`, `A XOR B` |

NICHT bindet am stärksten, dann UND, dann XOR, zuletzt ODER. A ∧ B̅ ∨ C heißt also (A ∧ B̅) ∨ C. Klammern darfst du immer setzen. Für mehrere Ausgänge schreibst du eine Gleichung je Zeile (oder trennst sie mit `;`). Höchstens 6 Eingänge.

NICHT schreibst du wie im Unterricht als **Querstrich** über dem Buchstaben (B̅) oder über einem ganzen Teil (A̅ ̅∨̅ ̅B̅). Schon im Eingabefeld: Tippe den Buchstaben und drücke den Knopf mit dem Querstrich. Für einen ganzen Teil markierst du ihn zuerst. Tippst du `!B` oder `!(A ∨ B)`, wird daraus sofort der Querstrich. Den Querstrich siehst du überall – in den Tabellen, im Schaltplan, im Zeitablaufdiagramm und auf den Arbeitsblättern.

Klicke auf `Schaltung erzeugen`. Ein Tippfehler wird rot gemeldet, mit der Stelle, an der er steht.

### Eine Wahrheitstabelle vorgeben

Wähle oben `Wahrheitstabelle`. Stelle die Zahl der Eingänge (1 bis 5) und Ausgänge (1 bis 3) ein. Im Feld `Name` stehen die Namen, zum Beispiel `A B C | Q`: links vom Strich die Eingänge, rechts die Ausgänge.

Klicke in die Ausgangsspalten, um einen Wert einzutragen: `0`, `1` oder `×`. Das Kreuz heißt *beliebig*: Diese Zeile kommt nie vor, das Programm darf den Wert wählen, der die Gleichung am kürzesten macht.

Bei `Schaltung aus` wählst du:

- **vereinfachter Gleichung:** die kürzeste Gleichung aus UND-Termen, die mit ODER verknüpft sind;
- **Normalform (DNF):** die disjunktive Normalform – je Zeile mit Ausgang 1 ein UND-Term mit allen Eingängen. Sie ist lang, aber man liest sie direkt aus der Tabelle ab.

### Was du siehst

| Teil | Inhalt |
|---|---|
| Gleichungen | Je Ausgang die eingegebene Gleichung, die Normalform (DNF) und die vereinfachte Gleichung. |
| Wahrheitstabelle | Alle Zeilen, die Ausgänge farbig. |
| Schaltplan | Die erzeugte Schaltung mit UND, ODER und NICHT. Leitungen mit Pegel 1 sind dick und farbig. |
| Zeitablaufdiagramm | Wächst mit jeder Zeile um einen Schritt k. |

### Die Tabelle durchlaufen

Mit `▶ Abspielen` geht das Programm von selbst durch alle Zeilen. Mit `◀` und `▶` gehst du eine Zeile zurück oder vor, `⏮` und `⏭` springen an den Anfang oder ans Ende.

- Die aktuelle Zeile ist hervorgehoben, die schon besuchten Zeilen sind leicht gefärbt.
- Über dem Diagramm steht in Worten, welche Eingänge sich geändert haben und welcher Ausgang umschaltet.
- `⚡` neben der Zeile heißt: Hier hat sich ein Ausgang geändert.
- `Tempo` stellt ein, wie schnell es weitergeht.
- `Reihenfolge`: **binär zählen** geht die Zeilen von oben nach unten durch. Beim **Gray-Code** ändert sich von Zeile zu Zeile nur ein einziger Eingang. So erkennst du genau, welcher Eingang den Ausgang umschaltet.

`In der Werkstatt öffnen` übernimmt die Schaltung in die Schaltungs-Werkstatt. Umgekehrt bringt dich `Als Schaltfunktion` in der Werkstatt und `Tabelle durchlaufen` in der Werkbank mit der aktuellen Schaltung hierher (nur für Schaltungen ohne Speicher und Zähler).

---

## 5. Die Schaltungs-Werkstatt

In der Werkstatt zeichnest du eigene Schaltungen als Funktionsplan (Plan aus Bausteinen und Leitungen).

![Die Schaltungs-Werkstatt](../img/werkstatt.png)

### Bausteine setzen

1. Klicke auf den Reiter **Schaltungs-Werkstatt**.
2. Wähle in der Leiste oben einen Baustein: `&` (UND), `≥1` (ODER), `1 ○` (NICHT), `RS` (RS-Flipflop), `CTR +` (Vorwärtszähler) oder `CTR −` (Rückwärtszähler). CTR ist die Abkürzung für *Counter* (Zähler).
3. Klicke auf einen freien Platz im Plan. Der Baustein wird gesetzt. Das Werkzeug bleibt gewählt, du kannst gleich den nächsten Baustein setzen.
4. Mit `Eingang I` und `Ausgang Q` setzt du Eingänge und Ausgänge. Es sind höchstens 8 Eingänge, 8 Ausgänge und 60 Bausteine möglich.
5. Mit `Auswählen` beendest du das Setzen.

Ist an einer Stelle kein Platz, erscheint der Hinweis *Hier ist kein Platz. Wähle eine freie Stelle.*

### Leitungen ziehen

1. Klicke auf einen **Ausgang** (Anschlusspunkt rechts an einem Baustein oder an einem Eingangssymbol `I`).
2. Klicke dann auf einen **Eingang** (Anschlusspunkt links an einem Baustein oder an einem Ausgangssymbol `Q`).
3. Die Leitung wird automatisch verlegt.

Du kannst auch zuerst den Eingang und dann den Ausgang anklicken. Ein Eingang nimmt nur eine Leitung auf. Eine neue Leitung ersetzt die alte.

### Einstellen, verschieben, löschen

- **Einstellen:** Klicke auf einen Baustein, einen Eingang, einen Ausgang oder einen Messpunkt. Rechts im Feld **Eigenschaften** stellst du ihn ein. Bei Eingängen und Ausgängen ändert sich auch der Name (höchstens 16 Zeichen), bei Eingängen zusätzlich die Art (Schalter, Taster, Taktgeber, Konstante). Beim Taktgeber stellst du die `Periode` (Zahl der Schritte für einen Takt, 2 bis 64) und `davon 1` (wie viele Schritte davon der Pegel 1 ist) ein.
- **Verschieben:** Klicke auf den Baustein, dann auf `Verschieben`, dann auf den neuen Platz.
- **Löschen:** Klicke auf einen Baustein oder auf eine Leitung und dann auf `Löschen`. Leitungen am Baustein verschwinden mit.
- **Rückgängig / Wiederholen:** nimmt die letzte Änderung zurück oder stellt sie wieder her.
- **Neu:** beginnt mit einem leeren Plan.

### Messpunkte

Ein Messpunkt zeigt im Diagramm ein Signal mitten in der Schaltung. Wähle `Messpunkt M` und klicke auf den Ausgang eines Bausteins oder auf eine Leitung. Der Messpunkt bekommt die Nummer `M1`, `M2`, … und erscheint als eigene Spur.

### Prüfen

Mit `Prüfen` bekommst du Hinweise in Alltagssprache, zum Beispiel:

- *Der Eingang … ist nicht angeschlossen (er gilt als 0).*
- *Der Ausgang … ist nicht angeschlossen.*
- *Der Ausgang von Baustein … wird nicht benutzt.*
- *Eine Leitung konnte nicht sauber verlegt werden. Schiebe die Bausteine etwas auseinander.*
- *instabil: Die Schaltung findet in diesem Schritt keinen stabilen Zustand.*

Steht dort *Keine Auffälligkeiten*, ist alles angeschlossen.

### Wahrheitstabelle

Mit `Wahrheitstabelle` erzeugt das Programm die Tabelle deiner Schaltung. Das geht nur für Schaltungen ohne Flipflop, ohne Zähler und ohne Rückführung, mit höchstens 6 Eingängen. Sonst erscheint ein Hinweis.

### Simulieren

1. Klicke auf `▶ Simulieren`. Unter dem Plan erscheint das Diagramm mit denselben Bedienelementen wie in der Werkbank (Abschnitt 3).
2. Bediene die Eingänge **direkt im Plan** (Klick auf den Eingang) oder unter dem Diagramm.
3. Im Plan siehst du bei jedem Schritt die Pegel an den Leitungen.
4. Mit `✎ Bearbeiten` gehst du zurück zum Zeichnen.

### Speichern und Laden

- `Speichern …` schreibt deine Schaltung als Datei (Endung `.json`; JSON ist *JavaScript Object Notation*, ein einfaches Textformat).
- `Laden …` öffnet eine solche Datei.
- `Beispiele …` lädt eine der fünf Beispielschaltungen.
- Die Schaltung wird außerdem laufend automatisch gesichert und beim nächsten Start wieder geöffnet.

---

## 6. Die Übungen

Die Übungen sind in fünf Stufen geordnet: Grundglieder, Verknüpfungen, Speicher, Zähler, Anwendungen. Insgesamt sind es 37 Aufgaben.

![Der Bereich Übungen](../img/uebungen.png)

### Eine Übung wählen

1. Klicke auf den Reiter **Übungen**.
2. Wähle links die Stufe.
3. Klicke in der Liste auf eine Übung. Jede Zeile zeigt die Nummer, einen Buchstaben für den Typ und den Titel, zum Beispiel `3.2 (Z) RS-Flipflop: Vorrang vergleichen`.
4. Rechts liest du die Aufgabe. Darunter steht der **Praxisbezug**.

### Die Typen

| Buchstabe | Was du tust |
|---|---|
| **Z** | Zeitablaufdiagramm zeichnen (bei Zählern auch die Zählerstände eintragen). Manche Z-Aufgaben haben zusätzlich eine Wahrheitstabelle. |
| **W** | Wahrheitstabelle ausfüllen. |
| **B** | Schaltung in der Werkstatt bauen. |
| **F** | Fehler in einer Schaltung finden und beheben. |
| **G** | Gleichung finden: Das Zeitablaufdiagramm ist ganz vorgegeben. Du liest ab, wann der Ausgang 1 ist, und schreibst die Verknüpfung als Gleichung. |
| **D** | Vorführung oder freie Aufgabe: ausprobieren, ohne Kontrolle. |

### Verläufe zeichnen (Typ Z)

1. Im Diagramm sind die Spuren leer, die du zeichnen sollst. Gepunktete Hilfslinien markieren den Pegel 1.
2. Klicke in die **obere** Hälfte eines Kästchens für 1, in die **untere** für 0.
3. Ein zweiter Klick auf denselben Pegel löscht das Kästchen wieder.
4. Die anderen Spuren (zum Beispiel die Eingänge) sind vorgegeben.

### Zählerstände eintragen

1. Klicke auf ein Kästchen der Zählerspur. Darüber erscheint `Zählerstand bei k = …:` mit einem Zahlenfeld.
2. Gib die Zahl ein und klicke auf `Eintragen` (im Browser genügt die Eingabetaste). Das Programm springt zum nächsten Schritt.

### Wahrheitstabelle ausfüllen (Typ W)

Wähle in jedem Feld der Ausgangsspalten `0` oder `1` bzw. `L` oder `H`. Ein leeres Feld zählt als falsch.

### Gleichung finden (Typ G)

Hier ist es umgekehrt wie bei Typ Z: Alle Verläufe sind vorgegeben, die Schaltung ist versteckt. Du findest heraus, welche Verknüpfung dahintersteckt.

1. Lies das Diagramm Schritt für Schritt ab. Schreibe dir für jeden Schritt die Eingänge und den Ausgang auf – das ist eine Zeile der Wahrheitstabelle. Manche Übungen haben dafür eine Tabelle zum Ausfüllen.
2. Nimm die Zeilen, in denen der Ausgang 1 ist, und stelle die Gleichung auf. Vereinfache sie, wenn du kannst.
3. Schreibe die Gleichung in das Feld `Deine Gleichung`, zum Beispiel Q = E ∧ S̅ (S tippen, dann Querstrich-Knopf).
4. Klicke auf `Kontrolle`. Unter dem Ausgang erscheint die Spur **Q\***: So verläuft deine Gleichung. Schraffierte Schritte passen nicht zum Diagramm. Jeder passende Schritt gibt einen Punkt.

Jede Gleichung, die in allen Schritten passt, ist richtig – sie muss nicht genau so aussehen wie die Lösung.

### Kontrollieren

- **Tipp:** Zeigt den nächsten Tipp. Die Tipps kommen einer nach dem anderen. Der Schalter zeigt, wie viele du schon gelesen hast, zum Beispiel `Tipp (1/3)`.
- **Kontrolle:** Markiert falsche Schritte oder Tabellenfelder und zeigt die Punkte (zum Beispiel `Richtig: 20 von 20 Punkten` oder `14 von 20 Punkten`). Für jeden richtigen Schritt und jedes richtige Tabellenfeld gibt es einen Punkt. In der Liste steht hinter der Übung dein Ergebnis, bei voller Punktzahl mit einem Haken.
- **Lösung zeigen:** Trägt die richtige Lösung ein. Danach wird nichts bewertet.
- **Neu beginnen:** Löscht deine Eintragungen.

Die Lösung berechnet das Programm immer selbst durch Simulation. Es werden **keine** Daten über dich gespeichert. Deine Punkte gelten nur, solange das Programm geöffnet ist.

### Schaltung bauen (Typ B) und Fehler finden (Typ F)

1. Klicke auf `In der Werkstatt öffnen`. Du landest in der Werkstatt mit einem farbigen Balken oben: `Übung … – Titel`.
2. Bei **B** sind nur die Eingänge und Ausgänge vorgegeben (du kannst sie nicht ändern oder löschen). Die Leiste bietet nur die Bausteine an, die die Aufgabe erlaubt. Zeichne die Schaltung wie in Abschnitt 5.
3. Bei **F** ist eine fertige Schaltung mit **genau einem falschen Gatter** geladen. Finde das Gatter und ersetze es: Gatter löschen, das richtige setzen, Leitungen neu ziehen. Probiere die Schaltung in der Simulation aus.
4. Klicke im Balken auf `Kontrolle`. Das Programm vergleicht deine Schaltung mit der Musterschaltung:
   - Bei Schaltungen ohne Speicher werden **alle** Kombinationen der Eingänge geprüft. Eine Meldung lautet zum Beispiel *Bei A = 1, B = 0 muss Q = 1 sein, deine Schaltung liefert 0.*
   - Bei Schaltungen mit Speicher oder Zähler wird mit einem verdeckten Testverlauf geprüft. Eine Meldung lautet zum Beispiel *Im Schritt k = 5 muss Q = 1 sein, deine Schaltung liefert 0.*
   - Es werden höchstens vier Abweichungen genannt.
5. Mit `Zurück zur Übung` kehrst du in den Bereich Übungen zurück. Dein Punktestand bleibt in der Liste stehen.
6. Mit `Neu` im Werkstatt-Bereich beginnst du die Aufgabe von vorn.

Schalte in der Werkstatt auf `▶ Simulieren` und probiere deine Schaltung selbst aus, **bevor** du auf `Kontrolle` klickst.

### Vorführung (Typ D)

Bei `Erkunden: UND, ODER, NICHT` öffnest du die Schaltung in der Werkstatt und probierst sie aus. Bei der freien Aufgabe `5.4` bekommst du eine Startschaltung (Motor mit Selbsthaltung), die du erweiterst oder durch etwas Neues ersetzt. Dort gibt es keine Musterlösung. Am Ende exportierst du ein Protokoll (Abschnitt 7).

---

## 7. Der Export

Im Bereich **Export** erzeugst du Dateien.

![Der Bereich Export](../img/export.png)

1. Klicke auf den Reiter **Export**.
2. Wähle bei **Quelle**, woher die Schaltung kommt: `Schaltung aus der Werkstatt`, `Baustein von der Werkbank` oder `Gewählte Übung`.
3. Trage ein: `Titel` (leer lassen ist erlaubt), `Schule`, `Klasse`, `Name`, `Datum`. Diese Angaben stehen nur auf dem Ausdruck. **Dein Name wird nicht gespeichert.** Nach dem Schließen des Programms ist er weg.
4. Klicke auf die Taste der Datei, die du brauchst:

| Taste | Inhalt |
|---|---|
| `Protokoll (PDF)` | Schaltplan, Bausteinliste, bei Schaltungen ohne Speicher die Schaltfunktion und die Wahrheitstabelle, Zeitablaufdiagramm und freie Zeilen für Beobachtungen. |
| `Arbeitsblatt (PDF)` | Aufgabenblatt: Die Verläufe der Ausgänge und die Zählerstände sind leer. |
| `Lösung (PDF)` | Dasselbe Blatt, ausgefüllt, mit Erläuterung. |
| `Diagramm (SVG)` | Nur das Zeitablaufdiagramm als Vektorgrafik (PDF steht für *Portable Document Format*, SVG für *Scalable Vector Graphics*). |
| `Diagramm (PNG)` | Das Diagramm als Bild (PNG steht für *Portable Network Graphics*). |
| `Rohdaten (CSV)` | Alle Pegel und Zählerstände je Schritt als Tabelle. CSV (*comma-separated values*) ist ein Textformat für Tabellen; die Werte sind hier durch Semikolon getrennt. Du kannst die Datei in einer Tabellenkalkulation öffnen. |
| `Diagramm (TikZ)` | Das Diagramm als LaTeX-Code für das Paket `tikz-timing` (TikZ ist ein Zeichenpaket für LaTeX). |
| `Schaltung (JSON)` | Deine Schaltung als Datei, wie beim Speichern in der Werkstatt. |

5. Unter **Erzeugte Dateien** steht, wie die Datei heißt. Die Dateinamen enthalten die Art, den Titel und das Datum, zum Beispiel `protocol_halbaddierer_2026-12-12.pdf`.

Der Browser lädt CSV-, TikZ-, JSON-, SVG- und PNG-Dateien herunter (meist in den Ordner „Downloads“). Die PDF-Dateien entstehen über den Druckdialog (Abschnitt 8).

---

## 8. Drucken und PDF

### Eine Seite

Jedes Arbeitsblatt, jede Lösung und jedes Protokoll ist **eine DIN-A4-Seite** im Hochformat. Wenn der Inhalt zu lang ist, wird das ganze Blatt gleichmäßig verkleinert: Text, Schaltplan und Diagramm zusammen. Nichts wird abgeschnitten. Bei sehr langen Verläufen können die Blätter dadurch klein werden, aber nie kleiner als die halbe Größe. Passt eine sehr große eigene Schaltung auch dann nicht, geht sie auf einer zweiten Seite weiter. Kürze dann den Verlauf.

### PDF erzeugen

1. Trage im Bereich **Export** zuerst Schule, Klasse, Name und Datum ein.
2. Klicke auf die gewünschte Taste, zum Beispiel `Protokoll (PDF)` oder bei den Übungen `Arbeitsblatt (PDF)`.
3. Der Druckdialog des Browsers öffnet sich.
4. Wähle als Drucker **Als PDF sichern** (je nach Browser auch „Als PDF speichern“) oder deinen Drucker.
5. Stelle das Papierformat auf **A4**. Lasse die Skalierung auf 100 % bzw. „Standard“.
6. Speichere oder drucke.

### Mein Ergebnis

Bei den Übungen vom Typ Z und W zeigt `Mein Ergebnis (PDF)` deine Eintragungen mit den Punkten. Falsche Schritte sind schraffiert. Trage vor dem Drucken im Bereich Export deinen Namen ein. So gibst du dein Ergebnis ab, ohne dass das Programm etwas über dich speichert.

---

## 9. Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| Ein Baustein lässt sich nicht setzen. | Der Platz ist besetzt oder zu nah am Rand. Wähle eine freie Stelle. |
| `Prüfen` meldet *Eine Leitung konnte nicht sauber verlegt werden*. | Schiebe die Bausteine ein Stück auseinander. |
| Das Diagramm ist schraffiert und die Meldung lautet *instabil*. | Die Schaltung hat eine Rückführung, die nie zur Ruhe kommt. Suche die Schleife und setze einen Speicher oder einen anderen Baustein ein. |
| Die Wahrheitstabelle fehlt. | Sie gibt es nur für Schaltungen ohne Speicher, ohne Zähler und ohne Rückführung, mit höchstens 6 Eingängen. |
| In einer Übung vom Typ B lassen sich Eingänge nicht ändern. | Das ist so gewollt: *In dieser Übung sind Eingänge und Ausgänge vorgegeben.* |
| Der Lauf hat angehalten. | Er hält nach 2 Minuten ohne Bedienung an. Klicke auf `Start`. |
| Alles ist zu klein oder zu groß. | Schalte `Präsentation` ein oder aus. |

---

## 10. Kleines Wörterbuch

| Begriff | Bedeutung |
|---|---|
| Pegel | Der Wert eines Signals: 0 (auch L für *Low*) oder 1 (auch H für *High*). |
| Schritt k | Ein Zeitabschnitt der Simulation, nummeriert ab 0. |
| Normalform (DNF) | Disjunktive Normalform: je Tabellenzeile mit Ausgang 1 ein UND-Term, alle mit ODER verknüpft. |
| Gray-Code | Reihenfolge der Zeilen, bei der sich von Zeile zu Zeile nur ein Eingang ändert. |
| Flanke | Wechsel eines Signals von 0 auf 1 (steigend) oder von 1 auf 0 (fallend). |
| Taktgeber | Eingang, der von selbst regelmäßig zwischen 0 und 1 wechselt. |
| Taster | Eingang, der nur so lange seinen Pegel ändert, wie du ihn drückst. |
| Wahrheitstabelle | Tabelle aller Kombinationen der Eingänge mit dem zugehörigen Ausgang. |
| RS-Flipflop | Speicher mit zwei Eingängen: S (Setzen) macht den Ausgang Q zu 1, R (Rücksetzen) macht ihn zu 0. Ohne Signal bleibt Q, wie es war. |
| Vorrang (dominant) | Regel, wer gewinnt, wenn S und R gleichzeitig 1 sind. |
| Zähler | Baustein, der bei jeder Flanke am Takteingang um 1 weiterzählt (Vorwärtszähler) oder um 1 zurückzählt (Rückwärtszähler). |
| Messpunkt | Stelle in einer Schaltung, deren Signal zusätzlich im Diagramm erscheint. |
| Protokoll | Blatt mit Schaltplan, Bausteinliste, Tabelle und Diagramm. |
