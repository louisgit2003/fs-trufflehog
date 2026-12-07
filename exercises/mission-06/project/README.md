# HHN Campusportal Build Check

Ergänze `.github/workflows/scan.yml` nach dem vorbereiteten Installationsschritt um einen TruffleHog-Scan des ganzen Projektordners (`.`). Der Scan nutzt `detectors.yml` und `--no-update`, lässt die in `scan-exclude.txt` genannten Pfade aus und lässt den Job bei einem Finding fehlschlagen. Die passenden Optionen findest du mit `trufflehog filesystem --help`.

Teste deinen Befehl zuerst in diesem Ordner. Lies den Exitcode direkt danach mit `printf 'Exitcode: %s\n' "$?"` aus. Mit dem Testwert in `sample/release.env` ist 183 zu erwarten. Ersetze danach den Testwert durch einen Platzhalter und wiederhole den Scan. Dann ist 0 zu erwarten.

`install-trufflehog.sh` läuft nur auf dem Ubuntu-Runner in GitHub Actions. Für den Workshop genügen der lokale Test und die Abgabe der YAML-Datei.
