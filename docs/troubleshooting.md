
# Fehlerbehebung

| Symptom | Vorgehen |
| --- | --- |
| PowerShell blockiert `npm.ps1` | Verwende `npm.cmd` und `npx.cmd`. |
| Vite meldet fehlende Supabase-Konfiguration | Prüfe `.env.local` auf `VITE_SUPABASE_URL` und `VITE_SUPABASE_PUBLISHABLE_KEY`. Starte danach Vite neu. |
| Der anonyme Beitritt schlägt fehl | Aktiviere anonyme Anmeldung in Supabase Auth. Prüfe bei einer Gruppe aus derselben IP die Rate Limits und bei aktiviertem Turnstile die Site-Key-Konfiguration. |
| Admin-Anmeldung klappt, der Leitstand bleibt gesperrt | Prüfe die UUID unter Auth Users und den Eintrag in `nexora.profiles`. Melde dich nach der Korrektur neu an. |
| Du findest das alte Team nach einem Reload nicht | Öffne mit dem ursprünglichen Browserprofil die Startseite und wähle **Deine Sessions**. Bei gelöschtem Browserspeicher kann die alte anonyme Anmeldung nicht wiederhergestellt werden. Die Kursleitung kann bei der weiteren Teilnahme helfen. |
| Workshop- oder Team-Code wird abgelehnt | Verwende für das Team denselben Workshop und dessen zusätzlichen Team-Code. Ein Zweierteam erlaubt zwei Mitglieder. |
| TruffleHog steht nicht auf dem PATH | Starte `trufflehog.exe` mit vollständigem Pfad oder ergänze den PATH. Prüfe `trufflehog --version` vor dem Scan. |
| Git-Bundle wird nicht erkannt | Entpacke das ZIP, wechsle in seinen Zielordner und verwende `git clone NAME.bundle NAME`. Prüfe die Historie mit `git log --oneline`. |
| TruffleHog liefert keinen Testtreffer | Stelle sicher, dass der relative Pfad zu `detectors.yml` stimmt und `--results=unverified` gesetzt ist. Prüfe die Version v3.99.8. |
| TruffleHog warnt über Berechtigungen im Docker-Container | Nutze bei Git-Übungen die native Binary, wenn dein Docker-Host den gemounteten Git-Ordner als fremden Besitzer einstuft. |
| Mission 6 akzeptiert die YAML-Datei nicht | Kopiere die vollständige Datei aus dem Projekt. Prüfe Trigger, Berechtigungen, Checkout, Runner und den einzelnen Scan-Schritt. Bei einer fehlenden Edge Function prüfe Deployment bzw. den lokalen Functions-Dienst und die Function-Logs. |
| Eine Missions-URL liefert beim Neuladen 404 | Stelle sicher, dass die veröffentlichte Vercel-Konfiguration das SPA-Rewrite enthält. Downloads liegen unter `/downloads/`. |
| Das Admin-Dashboard zeigt eine Verbindungswarnung | Prüfe, ob die Supabase-API erreichbar ist. Der letzte empfangene Stand bleibt sichtbar. Nach Wiederverbindung aktualisiert sich die Anzeige selbstständig. |

Bei Backend-Fehlern helfen die Postgres-, Auth- und Edge-Function-Logs des Supabase-Projekts. Die Anwendungslogs enthalten Endpoint- und Fehlercodes. Teile bei Supportfragen keine Tokens oder Auth-Schlüssel.

