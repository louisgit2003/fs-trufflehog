
# Übungen und Testdaten

Die Downloads liegen nach `npm run fixtures:prepare` unter `public/downloads`. Dieselben Pakete werden bei `npm run dev` und `npm run build` erstellt. Die ZIP-Dateien für Git-Übungen enthalten ein Git-Bundle und `detectors.yml`. Das Bundle wird mit `git clone` geöffnet und enthält die benötigten Git-Commits.

| Mission | Download | Untersuchung |
| --- | --- | --- |
| 1. First Contact | `nexora-status.zip` | Lokalen Git-Scan ausführen und Detector, Verification und Credential-Typ bestimmen. |
| 2. Hidden Credentials | `nexora-webapp.zip` | Filesystem scannen und alle betroffenen Pfade einordnen. |
| 3. Ghosts of Git | `nexora-connector.zip` | Arbeitsstand und Git-Historie vergleichen. Datei, Commit und Grund angeben. |
| 4. Verified or Not? | `findings.csv` | Vier **simulierte** Findings anhand des IAM-Kontexts priorisieren. |
| 5. Supply Chain Compromised | `incident.log` | **Simulierte** SOC-Logs auswerten, Events sortieren und Eindämmung wählen. |
| 6. Secure the Pipeline | `nexora-pipeline.zip` | Checkout, Trigger und Leserechte beibehalten, Secrets per CI prüfen lassen. |
| 7. The Nexora Incident | `nexora-release.zip` | Beide Quellen scannen und einen strukturierten Incident Report einreichen. |

## TruffleHog v3.99.8

`detectors.yml` enthält den Custom Detector `NexoraLab`. Er erkennt synthetische Labormuster mit den Typen `api`, `deploy` und `registry`. `--no-verification` überspringt Provider-Prüfungen. `--results=unverified` gibt die Findings aus. `--no-update` lässt Update-Prüfungen während des Scans aus. Die Anwendung zeigt pro Mission die vollständigen Befehle.

Git-Scans laufen nach dem Klonen aus dem Repository mit `trufflehog git --config=../detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors file://.`. Filesystem-Scans verwenden dieselben Optionen und übergeben als letzte Argumente die zu prüfenden Pfade. In der Final Mission werden die Projektpfade explizit angegeben, damit die beiden Scan-Quellen vergleichbar bleiben.

## Docker als Alternative

Für Git-Bundles klonst du zuerst mit lokalem Git. Der Scancontainer muss sowohl den Repo-Ordner als auch dessen benachbartes `detectors.yml` lesen können. Führe diesen Git-Beispielscan aus dem **entpackten Paketordner** aus. Er setzt voraus, dass `nexora-status` bereits aus dem Bundle geklont wurde.

```sh
docker run --rm --network none -v "$PWD:/work:ro" trufflesecurity/trufflehog:3.99.8 git --config=/work/detectors.yml --no-verification --results=unverified --no-update --json --fail-on-scan-errors file:///work/nexora-status
```

In Windows PowerShell verwende `-v "$($PWD.Path):/work:ro"`. Für andere Git-Übungen ersetze den Namen des Repositories am Ende. Für Filesystem-Scans lautet die Quelle `filesystem` und die Pfade beginnen mit `/work/`. Stelle bei Mission 6 sicher, dass du den Containerbefehl der Aufgabe unverändert in der Ubuntu-CI-Umgebung ausführst.

## CI-Übung

`node validate.mjs` prüft im Starterprojekt das reale TruffleHog-Verhalten mit `--fail`. Mit dem synthetischen Finding erwartet das Skript Exitcode 183. Die Edge Function parst und bewertet die eingereichte YAML-Datei und speichert das Ergebnis. Ein tatsächlicher Workflow-Lauf ist über GitHub Actions in einem eigenen Übungsrepository möglich. Die [Referenzdatei](../exercises/mission-06/reference.yml) liegt bei den Unterlagen für die Kursleitung.

Die automatisierte Fixture-Prüfung bestätigt Detector, Status, Fundorte, Git-Historie, Commit-IDs und CI-Exitcodes. Die [Lösungen](solutions.md) dokumentieren die erwarteten Ergebnisse.

