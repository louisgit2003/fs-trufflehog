
# Fehlerbehebung

| Symptom | Vorgehen |
| --- | --- |
| PowerShell blockiert `npm.ps1` | Verwende `npm.cmd` und `npx.cmd`. |
| Vite meldet einen ungültigen Supabase-Schlüssel oder die App meldet fehlende Konfiguration | Prüfe `.env.local` auf die API-URL in `VITE_SUPABASE_URL` und einen öffentlichen Publishable Key oder älteren `anon`-Key in `VITE_SUPABASE_PUBLISHABLE_KEY`. Starte danach Vite neu. |
| Der anonyme Beitritt schlägt fehl | Aktiviere anonyme Anmeldung in Supabase Auth. Prüfe bei einer Gruppe aus derselben IP die Rate Limits und bei aktiviertem Turnstile die Site-Key-Konfiguration. |
| Admin-Anmeldung klappt, der Leitstand bleibt gesperrt | Prüfe die UUID unter Auth Users und den Eintrag in `hhn-campus-it.profiles`. Melde dich nach der Korrektur neu an. |
| Du findest das alte Team nach einem Reload nicht | Öffne mit dem ursprünglichen Browserprofil die Startseite und wähle **Deine Sessions**. Bei gelöschtem Browserspeicher kann die alte anonyme Anmeldung nicht wiederhergestellt werden. Die Kursleitung kann bei der weiteren Teilnahme helfen. |
| Workshop- oder Team-Code wird abgelehnt | Verwende für das Team denselben Workshop und dessen zusätzlichen Team-Code. Ein Zweierteam erlaubt zwei Mitglieder. |
| TruffleHog steht nicht auf dem PATH | Prüfe `command -v trufflehog` und `trufflehog --version` im macOS-Terminal oder in WSL. Unter Windows startest du zuerst `wsl` in PowerShell und verwendest die Linux-Binary in dieser Shell. |
| Git-Bundle wird nicht erkannt | Entpacke das ZIP, wechsle in seinen Zielordner und verwende `git clone NAME.bundle NAME`. Prüfe die Historie mit `git log --oneline`. |
| TruffleHog liefert keinen Testtreffer | Stelle sicher, dass der relative Pfad zu `detectors.yml` stimmt (nach `cd` in ein geklontes Repository: `../detectors.yml`). Prüfe die Version v3.99.8. |
| `trufflehog --version` zeigt eine neuere Version oder der erste Scan dauert lange | Normal: TruffleHog aktualisiert sich beim ersten Scan selbst. Hängt der Scan, abbrechen und erneut starten. Ohne Schreibrechte auf die Binary hilft `--no-update` als Notlösung. |
| Mission 4 findet weiterhin nichts | Prüfe die Einrückung des neuen Blocks in `detectors.yml` (zwei Leerzeichen vor `- name`) und dass Keyword und Regex in einfachen Anführungszeichen bzw. eckigen Klammern stehen. |
| Regex oder YAML funktioniert trotz richtiger Eingabe nicht | Die Datei wurde vermutlich mit TextEdit bearbeitet, das aus `'` typografische Anführungszeichen macht. Mit `nano` oder VS Code neu bearbeiten. |
| Mission 5: Die Markierung wirkt nicht | `trufflehog:ignore` muss in derselben Zeile wie der Treffer stehen. |
| Der Pre-Commit-Hook startet in WSL nicht | Lege die Übungskopie im Linux-Heimatverzeichnis ab. Führe dort `git config core.hooksPath hooks` und `chmod +x hooks/pre-commit` aus. |
| Mission 6 akzeptiert die YAML-Datei nicht | Kopiere die vollständige Datei aus dem Projekt. Prüfe Trigger, Berechtigungen, Checkout, den vorbereiteten Installationsschritt und den einzelnen nativen Scan-Schritt. Bei einer fehlenden Edge Function prüfe den Betrieb von `grade-pipeline` und die Function-Logs. |
| Eine Missions-URL liefert beim Neuladen 404 | Stelle sicher, dass die veröffentlichte Vercel-Konfiguration das SPA-Rewrite enthält. Downloads liegen unter `/downloads/`. |
| Das Admin-Dashboard zeigt eine Verbindungswarnung | Prüfe, ob die Supabase-API erreichbar ist. Der letzte empfangene Stand bleibt sichtbar. Nach Wiederverbindung aktualisiert sich die Anzeige selbstständig. |

Bei Backend-Fehlern helfen die Postgres-, Auth- und Edge-Function-Logs des Supabase-Projekts. Die Anwendungslogs enthalten Endpoint- und Fehlercodes. Teile bei Supportfragen keine Tokens oder Auth-Schlüssel.

