# Operation Leaked Secrets · HHN Campus IT

Ihr übernehmt im Rollenspiel die Incident Response der HHN Campus IT. Das Campusportal, die Campus-App, der Vorfall und die Zugangsdaten sind fiktiv. Arbeitet einzeln oder zu zweit. Haltet eure Antworten in einer eigenen Datei fest. Die Vertiefungen am Ende des Blatts sind optional.

## Vorbereitung

Installiert Git und [TruffleHog v3.99.8](https://github.com/trufflesecurity/trufflehog/releases/tag/v3.99.8). Für Mission 6 und die Pre-Commit-Vertiefung benötigt ihr zusätzlich Node.js. Entpackt `setup.zip`. Öffnet ein Terminal in diesem Ordner und führt den Test aus.

```sh
git --version
trufflehog --version
trufflehog filesystem --config=detectors.yml --no-verification --results=unverified --no-update --json check.txt
```

Prüft, ob ihr ein JSON-Finding für `check.txt` seht. In euren Antworten genügen Metadaten wie Pfad, Zeile, Commit und Credential-Typ.

## 1. First Contact · 10 Minuten

Die HHN Campus IT prüft den Statusdienst des Campusportals. Entpackt `hhn-status.zip` und klont das mitgelieferte Bundle.

```sh
git clone hhn-status.bundle hhn-status
cd hhn-status
trufflehog git --config=../detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors file://.
```

Gebt den Namen des lokalen Detectors, den Verification-Status und den Credential-Typ an. Als Bonus dokumentiert ihr die Zeilennummer.

## 2. Hidden Credentials · 15 Minuten

Die HHN Campus IT hat euch eine Kopie des Campusportals übergeben. Entpackt `hhn-webapp.zip` in einen eigenen Ordner. Scannt den Quellcode aus dem entpackten Paketordner.

```sh
trufflehog filesystem --config=detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors hhn-webapp
```

Listet alle betroffenen Dateien und den lokalen Detector auf. Erläutert, welche zusätzlichen Informationen ihr für eine belastbare Risikobewertung benötigt.

## 3. Ghosts of Git · 15 Minuten

Entpackt `hhn-connector.zip` und vergleicht den Arbeitsstand des Campus-Connectors mit seiner Historie.

```sh
git clone hhn-connector.bundle hhn-connector
cd hhn-connector
trufflehog filesystem --config=../detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors config src
trufflehog git --config=../detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors file://.
```

Gebt den betroffenen Pfad und die ersten sieben Zeichen der Commit-ID (oder den ganzen Hash) an. Erklärt den Unterschied zwischen beiden Ergebnissen.

## 4. Verified or Not? · 15 Minuten

Öffnet das simulierte Befundinventar der HHN Campus IT in `findings.csv`. Sortiert die vier Findings von höchster zu niedrigster Priorität. Begründet die Reihenfolge mit dem beschriebenen Kontext. Diskutiert, welche Schlüsse sich aus dem Verification-Status ziehen lassen.

## 5. Supply Chain Compromised · 15 Minuten

Untersucht den Build-Runner des Campusportals. Ordnet die sechs Ereignisse aus `incident.log` anhand ihrer Zeitstempel. Begründet den wahrscheinlichen Auslöser des Prozesses und benennt zwei Maßnahmen zur Eindämmung. Trennt Beobachtungen von Vermutungen.

## 6. Secure the Pipeline · 15 Minuten

Sichert die Release-Pipeline des Campusportals. Entpackt `hhn-pipeline.zip`. Ergänzt in `hhn-pipeline/.github/workflows/scan.yml` einen Schritt nach dem Checkout. Behaltet Push und Pull Request als Trigger sowie `contents: read` bei. Konfiguriert den Checkout so, dass er keine Zugangsdaten für spätere Workflow-Schritte speichert.

Verwendet `trufflesecurity/trufflehog:3.99.8` mit Dateisystemscan. Bindet das vorliegende Repository lesend unter `/work` ein, deaktiviert den Netzwerkzugriff für den Scan und verwendet die mitgelieferten Dateien `detectors.yml` und `scan-exclude.txt`. Scannt den ganzen Arbeitsbaum. Ein Finding oder ein Scanfehler soll den Job fehlschlagen lassen. Nutzt `trufflehog filesystem --help`, um die Optionen auszuwählen.

Führt im Projektordner `node validate.mjs` aus. Entfernt für den zweiten Test das synthetische Test-Credential aus der Stichprobe und prüft mit `node validate.mjs --clean`. Gebt die vollständige YAML-Datei und beide Testergebnisse ab.

## 7. The HHN Campus Incident · 25 Minuten

Entpackt `hhn-release.zip`. Prüft den Release-Dienst des Campusportals in beiden Scan-Modi.

```sh
git clone hhn-release.bundle hhn-release
cd hhn-release
trufflehog filesystem --config=../detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors config src incident .github README.md
trufflehog git --config=../detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors file://.
```

Lest `incident/iam-inventory.txt`, `incident/timeline.log` und die vorliegende Release-Pipeline. Schreibt einen kurzen Incident Report mit diesen Feldern:

- Betroffenes Repository
- Credential-Typen und Pfade
- Commit des historischen Findings
- Höchste Priorität und Begründung
- Drei Sofortmaßnahmen
- Drei langfristige Präventionsmaßnahmen

Haltet fest, welche Aussage zum möglichen Deployment-Versuch die vorliegenden Daten tatsächlich stützen.

## 8. JSON-Findings auswerten · 10 Minuten

Die Campus IT hat euch die Campus-App inklusive einer alten Sicherung übergeben. Entpackt `hhn-json-belege.zip` und startet aus dem Paketordner.

```sh
trufflehog filesystem --config=detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors hhn-campus-app
```

Gleicht den Fund im Projektstamm und den Fund in der Sicherung ab. Erstellt für beide eine Zeile mit relativem Dateipfad, Zeilennummer und Credential-Typ. Notiert zusätzlich den lokalen Detector-Namen und was `Verified: false` in diesem Scan bedeutet. Die künstlichen Credential-Werte gehören nicht in eure Antwort.

## 9. Wer steht im Commit? · 10 Minuten

Untersucht den historischen Deploy-Fund der Campus-App aus `hhn-commit-spur.zip`.

```sh
git clone hhn-commit-spur.bundle hhn-commit-spur
cd hhn-commit-spur
trufflehog git --config=../detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors file://.
git show --no-patch --format="%an | %aI | %cn | %cI" FUND-COMMIT
```

Ersetzt `FUND-COMMIT` durch die Commit-ID des Findings. Meldet die Commit-ID, den Autor, den Committer und den Autorzeitpunkt im ISO-Format. Was belegen die Metadaten zur Person, die das Credential an einem Dienst eingesetzt haben könnte? Welche Sofortmaßnahme sollte die Campus IT bei einem vergleichbaren echten Fund ergreifen?

## 10. Verification richtig lesen · 8 Minuten

Die Campus IT hat zusätzlich ein **simuliertes** Prüfprotokoll bereitgestellt. Verwendet für beide lokalen Scans das Paket aus Vertiefung 8.

```sh
trufflehog filesystem --config=detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors hhn-campus-app
trufflehog filesystem --config=detectors.yml --no-verification --results=verified --no-update --json --fail-on-scan-errors hhn-campus-app
```

Zählt die JSON-Findings pro Filter. Erklärt, welche Aussage beide Ausgaben über die Gültigkeit der Werte zulassen. Öffnet getrennt davon `hhn-pruefprotokoll.csv` und identifiziert den Fall, bei dem ein begonnener Verifikationsversuch technisch offen blieb.

## 11. Testpfade gezielt filtern · 12 Minuten

Die HHN Campus IT prüft das fiktive Mensa-Guthaben-Modul. Entpackt `hhn-mensa-scan.zip`. Führt zuerst den Vollscan aus. Erstellt dann im Paketordner `scan-exclude.txt` und tragt ein reguläres Ausdrucksmuster für den Ordner `tests` einschließlich seiner Unterordner ein. `integration/tests-artifacts` soll im Scan bleiben.

```sh
trufflehog filesystem --config=detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors hhn-mensa
trufflehog filesystem --config=detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors --exclude-paths=scan-exclude.txt hhn-mensa
```

Meldet beide Trefferzahlen und die verbleibenden Pfade relativ zu `hhn-mensa`. Erläutert, was der Ausschluss für die Bewertung der Test-Fixtures bedeutet.

## 12. Pre-Commit und Git-Index · 15 Minuten

Die Campus IT testet einen vorbereiteten lokalen Hook. Entpackt `hhn-index-hook.zip`. Klont das Bundle und richtet die Git-Identität im Übungsrepository ein.

```sh
git clone hhn-index-hook.bundle hhn-index-hook
cd hhn-index-hook
git config user.name "HHN Übung"
git config user.email "workshop@campus-it.hhn.example"
git config core.hooksPath hooks
cp ../testwert.env probe.env
git add probe.env
git commit -m "Testprobe im Index"
```

Protokolliert den ersten Commit-Versuch. Ändert den Wert in `probe.env` im Editor in einen Platzhalter wie `from-runtime`. Versucht den Commit nochmals, ohne die Datei vorher erneut vorzumerken. Führt zuletzt `git add probe.env` aus und versucht den Commit ein drittes Mal. Haltet für alle drei Versuche fest, ob der Commit erstellt wurde. Welche Dateifassung hat der Hook gelesen? Für die Übung arbeitet ihr in der lokalen Kopie.

