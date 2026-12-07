# HHN Campusportal Build Check

Ergänze `.github/workflows/scan.yml` nach dem vorbereiteten Installationsschritt um einen nativen TruffleHog-Scan des Arbeitsbaums. Das Aufgabenblatt und die Webanwendung beschreiben die Bedingungen für den Scan. Gib die vollständige YAML-Datei ab.

Führe den Scan-Befehl im macOS-Terminal oder in WSL in diesem Projektordner aus. Lies den Exitcode direkt danach mit `printf 'Exitcode: %s\n' "$?"` ab. Beim Finding ist 183 zu erwarten. Ersetze anschließend den Testwert in `sample/release.env` durch einen Platzhalter und wiederhole den Scan. Dann ist 0 zu erwarten.

`install-trufflehog.sh` läuft auf dem Ubuntu-Runner in GitHub Actions. Für den Workshop genügen der lokale Test und die Abgabe der YAML-Datei.
