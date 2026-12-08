
# Übungen und Testdaten

Die Downloads liegen nach `npm run fixtures:prepare` unter `public/downloads`. Dieselben Pakete werden bei `npm run dev` und `npm run build` erstellt. Die ZIP-Dateien für Git-Übungen enthalten ein Git-Bundle und `detectors.yml`. Das Bundle wird mit `git clone` geöffnet und enthält die benötigten Git-Commits.

## Aufgabenpaket für Studierende

Verteile `public/downloads/hhn-campus-it-aufgaben.zip`. Das Archiv enthält `AUFGABEN.md`, den [Spickzettel](trufflehog-spickzettel.pdf), den Setup-Test und die Dateien für die sieben Pflichtmissionen und fünf Vertiefungen. Die Anleitung enthält die nötigen Befehle und erklärt die Abgabe. App-Code, serverseitige Bewertungen und Musterlösungen liegen im privaten Projekt.

| Mission | Download | Untersuchung |
| --- | --- | --- |
| 1. First Contact | `hhn-status.zip` | Ersten Git-Scan ausführen (Befehl vollständig) und Detector und Datei ablesen. |
| 2. Hidden Credentials | `hhn-webapp.zip` | Filesystem-Scan mit Lücke für das Ziel. Alle betroffenen Dateien finden. |
| 3. Ghosts of Git | `hhn-connector.zip` | Lücken für Modus und Ziel. Arbeitsstand und Git-Historie vergleichen, Datei und Commit angeben. |
| 4. Eigener Detector | `hhn-mensakarte.zip` | In `detectors.yml` einen Detector mit Keyword und Regex ergänzen (Lückentext). |
| 5. Fehlalarme markieren | `hhn-stundenplan.zip` | Harmlose Treffer mit `trufflehog:ignore` markieren, echte Funde behalten. |
| 6. Secure the Pipeline | `hhn-pipeline.zip` | `--exclude-paths` und `--fail` über `--help` finden und den Scan in die Pipeline eintragen. |
| 7. The HHN Campus Incident | `hhn-release.zip` | Ohne vorgegebenen Scan-Befehl beide Quellen scannen und einen kurzen Incident Report einreichen. |

## Optionale Vertiefungen

In der Webanwendung schaltet sich jede Vertiefung nach ihrer zugehörigen Pflichtmission frei. Die Hinweise sind kostenlos. Punkte und Abschlussfortschritt werden anhand der Pflichtmissionen und der bestehenden Bonusaufgabe berechnet.

| Vertiefung | Freischaltung nach | Material | Richtzeit |
| --- | --- | --- | ---: |
| 8. Versteckte Dateien und Sicherungen | 2. Hidden Credentials | `hhn-campus-app.zip` | 10 Min. |
| 9. Wer steht im Commit? | 3. Ghosts of Git | `hhn-commit-spur.zip` | 10 Min. |
| 10. Verification richtig lesen | 4. Eigener Detector | `hhn-verification.zip` und Prüfprotokoll in der Aufgabe | 8 Min. |
| 11. Testpfade gezielt filtern | 2. Hidden Credentials | `hhn-mensa-scan.zip` | 12 Min. |
| 12. Pre-Commit-Hook reparieren | 6. Secure the Pipeline | `hhn-index-hook.zip` | 15 Min. |

Die Vertiefungen greifen die zusätzlichen Untersuchungs- und Präventionsaufgaben aus dem Branch `louis` auf. Filesystem-Suche, gelöschte Git-Secrets, CI und Abschlussbericht sind bereits als Pflichtmissionen abgedeckt. Für Verification verwendet der Workshop einen reproduzierbaren lokalen Scan und ein simuliertes Prüfprotokoll. Alle Übungsdaten sind eigene synthetische Campus-IT-Fixtures. [Aufgaben im Branch louis](https://github.com/INFECTEDGG/fs-entwicklung-trufflehog/tree/louis)

## TruffleHog

`detectors.yml` enthält den Custom Detector `HHNCampusLab`. Er erkennt synthetische Labormuster mit den Typen `api`, `deploy` und `registry`. In Mission 4 ergänzen die Teilnehmenden einen eigenen Detector `HHNMensaKarte`.

Alle Befehle folgen dem Grundbefehl `trufflehog <modus> --config=detectors.yml <ziel>`. Beim ersten Scan, also im Setup, aktualisiert sich TruffleHog selbst auf die neueste Version. Kurz vor dem Workshop daher `npm run fixtures:verify` mit der aktuellen Version ausführen. Weitere Optionen kommen nur dort dazu, wo sie Thema sind: `--fail` und `--exclude-paths` in Mission 6 und Vertiefung 11, `--no-verification` und `--results` in Vertiefung 10. Die Standardausgabe zeigt einen lesbaren Block pro Treffer. JSON-Ausgabe wird im Workshop nicht verwendet.

Organisatorische Befehle (Entpacken, `git clone`, `cd`, Git-Einrichtung) stehen immer vollständig in der Aufgabe. Der Scan-Befehl ist in Mission 1 vollständig, in den Missionen 2 bis 6 ein Lückentext und in Mission 7 selbst zu bauen.

## Terminal für den Workshop

Führe die Befehle im macOS-Terminal oder in der WSL-Shell aus. Unter Windows öffnet `wsl` aus PowerShell die Linux-Shell. Lege die Übungsordner im WSL-Heimatverzeichnis (`~`) ab. Git, TruffleHog und die vorhandene Bash für den Pre-Commit-Hook genügen für die praktische Bearbeitung.

## CI-Übung

Der Scan läuft im Ordner `hhn-pipeline`. Den Exitcode liest man direkt danach mit `printf 'Exitcode: %s\n' "$?"` ab. Mit dem synthetischen Finding liefert er 183, mit einem Platzhalter 0. Der Workflow übernimmt denselben Scan-Befehl. Der vorbereitete Installationsschritt ist für den Ubuntu-Runner von GitHub Actions bestimmt. Die Edge Function prüft die eingereichte YAML-Datei strukturell. Die [Referenzdatei](../exercises/mission-06/reference.yml) liegt bei den Unterlagen für die Kursleitung.

Die automatisierte Fixture-Prüfung bestätigt Detector, Fundorte, Git-Historie, Commit-IDs, den eigenen Detector aus Mission 4, die Ignore-Markierungen aus Mission 5 und die CI-Exitcodes. Die [Lösungen](solutions.md) dokumentieren die erwarteten Ergebnisse.

