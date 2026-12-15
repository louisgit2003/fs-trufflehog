update hhn-campus-it.missions
set explanation = 'Auf dem Ubuntu-Runner installiert das vorbereitete Skript TruffleHog v3.99.8 aus einem Archiv mit festgelegter SHA-256-Prüfsumme. Checkout speichert keine Anmeldedaten. TruffleHog scannt den Arbeitsbaum unter Ausschluss von .git. Das synthetische Finding führt mit --fail zu Exitcode 183. Mit dem Platzhalter liefert derselbe Scan Exitcode 0. Die Plattform prüft die YAML-Struktur ohne Ausführung.'
where id = 6;

update hhn-campus-it.hints
set body = 'Behalte den vorbereiteten Installationsschritt bei. Scanne den Arbeitsbaum mit dem nativen TruffleHog-Befehl. --fail und --fail-on-scan-errors melden Findings und Scanfehler als fehlgeschlagen.'
where mission_id = 6 and level = 3;
