# Operation Leaked Secrets · HHN Campus IT

Ihr übernehmt im Rollenspiel die Incident Response an der Hochschule Heilbronn. Das Campusportal, die Systeme, der Vorfall und die Zugangsdaten sind fiktiv. Arbeitet einzeln oder zu zweit. Haltet eure Antworten in einer eigenen Datei fest.

## Vorbereitung

Installiert Git und [TruffleHog v3.99.8](https://github.com/trufflesecurity/trufflehog/releases/tag/v3.99.8). Für Mission 6 benötigt ihr zusätzlich Node.js. Entpackt `setup.zip`. Öffnet ein Terminal in diesem Ordner und führt den Test aus.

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

Entpackt `hhn-webapp.zip` in einen eigenen Ordner. Scannt den Quellcode aus dem entpackten Paketordner.

```sh
trufflehog filesystem --config=detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors hhn-webapp
```

Listet alle betroffenen Dateien und den lokalen Detector auf. Erläutert, welche zusätzlichen Informationen ihr für eine belastbare Risikobewertung benötigt.

## 3. Ghosts of Git · 15 Minuten

Entpackt `hhn-connector.zip` und vergleicht den Arbeitsstand des Connectors mit seiner Historie.

```sh
git clone hhn-connector.bundle hhn-connector
cd hhn-connector
trufflehog filesystem --config=../detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors config src
trufflehog git --config=../detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors file://.
```

Gebt den betroffenen Pfad und die ersten sieben Zeichen der Commit-ID (oder den ganzen Hash) an. Erklärt den Unterschied zwischen beiden Ergebnissen.

## 4. Verified or Not? · 15 Minuten

Öffnet `findings.csv`. Sortiert die vier simulierten Findings von höchster zu niedrigster Priorität. Begründet die Reihenfolge mit dem beschriebenen Kontext. Diskutiert, welche Schlüsse sich aus dem Verification-Status ziehen lassen.

## 5. Supply Chain Compromised · 15 Minuten

Ordnet die sechs Ereignisse aus `incident.log` anhand ihrer Zeitstempel. Begründet den wahrscheinlichen Auslöser des Prozesses und benennt zwei Maßnahmen zur Eindämmung. Trennt Beobachtungen von Vermutungen.

## 6. Secure the Pipeline · 15 Minuten

Entpackt `hhn-pipeline.zip`. Ergänzt in `hhn-pipeline/.github/workflows/scan.yml` einen Schritt nach dem Checkout. Behaltet Push und Pull Request als Trigger sowie `contents: read` bei. Konfiguriert den Checkout so, dass er keine Zugangsdaten für spätere Workflow-Schritte speichert.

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

