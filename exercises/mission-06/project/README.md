# HHN Campusportal Build Check

Ergänze `.github/workflows/scan.yml` um einen Scan des Arbeitsbaums. Das Aufgabenblatt und die Webanwendung beschreiben die Bedingungen für den Scan. Gib die vollständige YAML-Datei ab.

Teste lokal mit `node validate.mjs`. Dazu müssen Node.js und TruffleHog v3.99.8 auf dem PATH liegen. Du kannst auch den Pfad zur TruffleHog-Binary übergeben. Der Test scannt den Arbeitsbaum unter Ausschluss von `.git` und erwartet für das Finding Exitcode 183. Entferne danach den Testwert aus `sample/release.env` und prüfe mit `node validate.mjs --clean`, dass der Scan Exitcode 0 liefert.

GitHub Actions führt das Beispiel erst nach einem Push oder einem Pull Request aus. Verwende dafür ausschließlich ein eigenes Workshop-Repository.
