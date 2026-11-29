
# Übungen und Testdaten

Die Downloads liegen nach `npm run fixtures:prepare` unter `public/downloads`. Dieselben Pakete werden bei `npm run dev` und `npm run build` erstellt. Die ZIP-Dateien für Git-Übungen enthalten ein Git-Bundle und `detectors.yml`. Das Bundle wird mit `git clone` geöffnet und enthält die benötigten Git-Commits.

## Aufgabenpaket für Studierende

Verteile `public/downloads/hhn-campus-it-aufgaben.zip`. Das Archiv enthält `AUFGABEN.md`, den Setup-Test und die Dateien für die sieben Pflichtmissionen und fünf Vertiefungen. Die Anleitung enthält die nötigen Befehle und erklärt die Abgabe. App-Code, serverseitige Bewertungen und Musterlösungen liegen im privaten Projekt.

| Mission | Download | Untersuchung |
| --- | --- | --- |
| 1. First Contact | `hhn-status.zip` | Lokalen Git-Scan ausführen und Detector, Verification und Credential-Typ bestimmen. |
| 2. Hidden Credentials | `hhn-webapp.zip` | Filesystem scannen und alle betroffenen Pfade einordnen. |
| 3. Ghosts of Git | `hhn-connector.zip` | Arbeitsstand und Git-Historie vergleichen. Datei, Commit und Grund angeben. |
| 4. Verified or Not? | `findings.csv` | Vier **simulierte** Findings anhand des IAM-Kontexts priorisieren. |
| 5. Supply Chain Compromised | `incident.log` | **Simulierte** Logs der Campus IT auswerten, Ereignisse sortieren und Eindämmung wählen. |
| 6. Secure the Pipeline | `hhn-pipeline.zip` | Checkout, Trigger und Leserechte beibehalten, Secrets per CI prüfen lassen. |
| 7. The HHN Campus Incident | `hhn-release.zip` | Beide Quellen scannen und einen strukturierten Incident Report einreichen. |

## Optionale Vertiefungen

In der Webanwendung schaltet sich jede Vertiefung nach ihrer zugehörigen Pflichtmission frei. Die Hinweise sind kostenlos. Punkte und Abschlussfortschritt werden anhand der Pflichtmissionen und der bestehenden Bonusaufgabe berechnet.

| Vertiefung | Freischaltung nach | Material | Richtzeit |
| --- | --- | --- | ---: |
| 8. JSON-Findings auswerten | 2. Hidden Credentials | `hhn-json-belege.zip` | 10 Min. |
| 9. Wer steht im Commit? | 3. Ghosts of Git | `hhn-commit-spur.zip` | 10 Min. |
| 10. Verification richtig lesen | 4. Verified or Not? | `hhn-json-belege.zip` und `hhn-pruefprotokoll.csv` | 8 Min. |
| 11. Testpfade gezielt filtern | 2. Hidden Credentials | `hhn-mensa-scan.zip` | 12 Min. |
| 12. Pre-Commit und Git-Index | 6. Secure the Pipeline | `hhn-index-hook.zip` | 15 Min. |

Die Vertiefungen greifen die zusätzlichen Untersuchungs- und Präventionsaufgaben aus dem Branch `louis` auf. Filesystem-Suche, gelöschte Git-Secrets, CI und Abschlussbericht sind bereits als Pflichtmissionen abgedeckt. Für Verification verwendet der Workshop einen reproduzierbaren lokalen Scan und ein simuliertes Prüfprotokoll. Alle Übungsdaten sind eigene synthetische Campus-IT-Fixtures. [Aufgaben im Branch louis](https://github.com/INFECTEDGG/fs-entwicklung-trufflehog/tree/louis)

## TruffleHog v3.99.8

`detectors.yml` enthält den Custom Detector `HHNCampusLab`. Er erkennt synthetische Labormuster mit den Typen `api`, `deploy` und `registry`. `--no-verification` überspringt Provider-Prüfungen. `--results=unverified` gibt die Findings aus. `--no-update` lässt Update-Prüfungen während des Scans aus. Die Anwendung zeigt pro Mission die vollständigen Befehle.

Git-Scans laufen nach dem Klonen aus dem Repository mit `trufflehog git --config=../detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors file://.`. Filesystem-Scans verwenden dieselben Optionen und übergeben als letzte Argumente die zu prüfenden Pfade. In der Final Mission werden die Projektpfade explizit angegeben, damit die beiden Scan-Quellen vergleichbar bleiben.

## Docker als Alternative

Für Git-Bundles klonst du zuerst mit lokalem Git. Der Scancontainer muss sowohl den Repo-Ordner als auch dessen benachbartes `detectors.yml` lesen können. Führe diesen Git-Beispielscan aus dem **entpackten Paketordner** aus. Er setzt voraus, dass `hhn-status` bereits aus dem Bundle geklont wurde.

```sh
docker run --rm --network none -v "$PWD:/work:ro" trufflesecurity/trufflehog:3.99.8 git --config=/work/detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors file:///work/hhn-status
```

In Windows PowerShell verwende `-v "$($PWD.Path):/work:ro"`. Für andere Git-Übungen ersetze den Namen des Repositories am Ende. Für Filesystem-Scans lautet die Quelle `filesystem` und die Pfade beginnen mit `/work/`. Stelle bei Mission 6 sicher, dass du den Containerbefehl der Aufgabe unverändert in der Ubuntu-CI-Umgebung ausführst.

## CI-Übung

`node validate.mjs` prüft den Arbeitsbaum unter Ausschluss von `.git`. Mit dem synthetischen Finding erwartet das Skript Exitcode 183. Nach Entfernen des Testwertes erwartet `node validate.mjs --clean` den Exitcode 0. Die Edge Function parst und bewertet die eingereichte YAML-Datei und speichert das Ergebnis. Ein Workflow-Lauf ist über GitHub Actions in einem eigenen Übungsrepository möglich. Die [Referenzdatei](../exercises/mission-06/reference.yml) liegt bei den Unterlagen für die Kursleitung.

Die automatisierte Fixture-Prüfung bestätigt Detector, Status, Fundorte, Git-Historie, Commit-IDs und CI-Exitcodes. Die [Lösungen](solutions.md) dokumentieren die erwarteten Ergebnisse.

