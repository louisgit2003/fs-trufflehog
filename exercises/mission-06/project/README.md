# Nexora Build Check

Ergänze `.github/workflows/scan.yml`. Kopiere die vollständige YAML-Datei in die Mission. Der Befehl für den Scan steht in der Webanwendung.

Teste lokal mit `node validate.mjs`. Dazu müssen Node.js und TruffleHog v3.99.8 auf dem PATH liegen. Optional akzeptiert das Skript den Pfad zur TruffleHog-Binary als erstes Argument. Das Skript scannt das Verzeichnis `sample` und erwartet Exitcode 183, den TruffleHog mit `--fail` bei einem Finding liefert. Der Workflow wird unabhängig davon serverseitig strukturell geprüft.

GitHub Actions führt das Beispiel erst nach einem Push oder einem Pull Request aus. Verwende dafür ausschließlich ein eigenes Workshop-Repository.
