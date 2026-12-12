# Referenzfälle / Cas de référence

Jede Datei enthält `circuit`, `stimulus` und `expect` (`signals` als 0/1-Zeichenketten, `counters` als Zahlenlisten je Schritt, `unstable` als 0/1-Zeichenkette). Die MATLAB-Tests (`tests/TestReference.m`) und die JavaScript-Tests lesen dieselben Dateien; die Ergebnisse müssen bitgleich sein.
