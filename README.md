
# Operation Leaked Secrets

**A TruffleHog Security Escape Room** für die Fallstudie Entwicklungswerkzeuge im Bachelor Wirtschaftsinformatik der Hochschule Heilbronn.

Im Rollenspiel übernehmen Studierende die Incident Response der HHN Campus IT für einen fiktiven Vorfall am Campusportal der Hochschule Heilbronn. Sie verwenden **TruffleHog v3.99.8** lokal, analysieren Git-Historien und Logs, sichern eine CI-Pipeline und reichen einen Incident Report ein. Sieben Pflichtmissionen und fünf optionale Vertiefungen sind für die Einzelteilnahme oder Zweierteams ausgelegt.

## Webanwendung lokal betreiben

1. Installiere Node.js ab 22.12, Git, Docker und die Supabase CLI. Installiere die Projektabhängigkeiten mit `npm ci`.
2. Starte `supabase start` und kopiere `.env.example` nach `.env.local`. Trage die lokale API-URL und den Publishable Key aus `supabase status` ein.
3. Lege ein Auth-Konto für die Kursleitung an und ordne ihm die serverseitige Admin-Rolle zu. [Einrichtung und SQL](docs/installation.md#admin-konto-einrichten)
4. Starte `npm run dev` und öffne `http://127.0.0.1:5173`. Unter `/admin` lässt sich die erste Session anlegen.

In Windows PowerShell kann `npm.cmd` verwendet werden.

## Architektur

React, TypeScript Strict Mode, Vite, Tailwind CSS, shadcn/ui Button, Lucide, Motion, React Router und TanStack Query bilden die Oberfläche. Supabase Auth verwaltet Browser-Sessions für pseudonyme Teilnehmer und Passwortkonten für die Kursleitung. PostgreSQL speichert Workshops, Teams, Hinweise, Versuche, Fortschritt, Punkte und Timer. Die Dashboards aktualisieren sich über Polling alle drei bis vier Sekunden.

Supabase-Migrationen legen das Schema, RPCs und alle Missionsdaten an. Tabellen und Bewertungsschlüssel liegen im privaten Schema `hhn-campus-it` mit RLS und entzogenen direkten API-Berechtigungen. `hhn-campus-it` ist der interne Arbeitsname aus der Anfangsphase des Projekts. Er steht nur im Datenbankschema und in der Supabase-Projekt-ID und ist für Teilnehmende nicht sichtbar. Die RPCs prüfen die Rolle beziehungsweise Mitgliedschaft und führen Zustandsänderungen in Transaktionen aus. Eine Edge Function authentifiziert die YAML-Einreichung und prüft die Workflow-Struktur mit einem YAML-Parser. Die Übungsdaten werden vor Entwicklungsstart und Build aus `exercises/` generiert. Git-Bundles enthalten die vollständige Historie.

| Variable | Verwendung |
| --- | --- |
| `VITE_SUPABASE_URL` | Öffentliche Projekt-URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Öffentlicher Publishable Key |
| `VITE_TURNSTILE_SITE_KEY` | Optionaler öffentlicher Site Key für die Sicherheitsabfrage beim anonymen Beitritt |

Der private Service-Role-Key bleibt in Supabase und wird von der Edge Function bezogen. Das Frontend baut nur Dateien unter `src/` und `public/` ein.

## Aufgaben verteilen

`npm run fixtures:prepare` erzeugt `public/downloads/hhn-campus-it-aufgaben.zip`. Das Paket enthält das Aufgabenblatt und die Übungsdateien für die sieben Pflichtmissionen und fünf Vertiefungen. Teilnehmende verwenden Git und TruffleHog im macOS-Terminal oder in WSL. Das Paket kann eigenständig über die Lernplattform der HHN verteilt werden. App-Code, Datenbankmigrationen und Musterlösungen bleiben im privaten Projekt. Die [Anleitung zum privaten Betrieb](docs/installation.md#privater-betrieb-und-weitergabe) beschreibt den Vercel-Zugriff.

## Prüfen und bereitstellen

| Befehl | Ergebnis |
| --- | --- |
| `npm run lint` | ESLint prüft Anwendung und Testskripte |
| `npm test` | Unit- und Datenbanktests führen die produktiven SQL-Migrationen in PGlite aus |
| `npm run fixtures:prepare` | Generiert Downloads und Git-Bundles |
| `npm run fixtures:verify -- /pfad/zu/trufflehog` | Prüft die vorbereiteten Pakete mit der echten Binary |
| `npm run test:e2e` | Playwright mit echter lokaler Supabase-Instanz und Axe |
| `npm run test:capacity` | 25 parallele Teilnehmende gegen die lokale Supabase-Testinstanz |
| `npm run build` | TypeScript-Prüfung und Vercel-fähiger Produktionsbuild in `dist/` |

Die Anleitung für Vercel, Supabase und die E2E-Konfiguration steht unter [Installation und Deployment](docs/installation.md).

## Workshop-Ablauf

| Minuten | Phase |
| ---: | --- |
| 0–30 | Theoretische Einführung |
| 30–40 | Installation und Funktionstest |
| 40–45 | Escape-Room-Einführung |
| 45–85 | Missionen 1–3 |
| 85–95 | Pause |
| 95–140 | Missionen 4–6 |
| 140–165 | Final Mission |
| 165–180 | Auflösung und Lessons Learned |

Der Session-Timer ist standardmäßig auf **120 Minuten ab Beginn der Missionen** eingestellt. Für eine angehaltene Uhr während der Pause setzt die Kursleitung bei der Erstellung **110 Minuten**. Phasen und Timer lassen sich im Leitstand getrennt steuern.

- [Leitfaden für die Kursleitung](docs/workshop-guide.md)
- [Anleitung für Studierende](docs/student-guide.md)
- [Admin-Leitstand](docs/admin-guide.md)
- [Übungen](docs/exercises.md)
- [Lösungen für die Kursleitung](docs/solutions.md)
- [Fehlerbehebung](docs/troubleshooting.md)

Die Fixtures enthalten synthetische Übungswerte und verwenden keine fremden Systeme. Die Logs und IAM-Daten sind fiktiv.

...