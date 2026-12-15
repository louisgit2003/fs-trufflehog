
# Installation und Deployment

Für die Teilnahme am Workshop genügen Git und TruffleHog im macOS-Terminal oder in WSL. Die folgenden Schritte richten die Webanwendung und den Supabase-Entwicklungsstack ein.

## Lokale Voraussetzungen für die Webanwendung

- Node.js ab 22.12, npm und Git für Frontend, Tests und Git-Bundles
- Docker und Supabase CLI v3 für lokale Authentifizierung, PostgreSQL, PostgREST und Edge Runtime
- TruffleHog v3.99.8 für Fixture-Prüfungen. Die [Release-Dateien](https://github.com/trufflesecurity/trufflehog/releases/tag/v3.99.8) enthalten Archive und SHA-256-Prüfsummen.

```sh
npm ci
supabase start
supabase status
```

Kopiere `.env.example` als `.env.local`. Übernimm aus `supabase status` ausschließlich die API-URL und den Publishable Key in die beiden `VITE_SUPABASE_*`-Felder. In PowerShell steht `npm.cmd` zur Verfügung. Das lokale Supabase-Projekt heißt `hhn-campus-it`. Die Standardports sind 54321 für die API, 54322 für PostgreSQL und 54323 für Studio. Die lokalen Container gehören in eine Entwicklungsumgebung.

## Admin-Konto einrichten

Erstelle in Supabase Studio unter **Authentication → Users** ein Konto mit E-Mail und Passwort und bestätige die Adresse. Kopiere die UUID dieses Kontos. Die SQL-Konsole weist die Rolle zu.

```sql
insert into hhn-campus-it.profiles(user_id, role)
values ('UUID-DES-AUTH-KONTOS'::uuid, 'admin')
on conflict (user_id) do update set role = excluded.role;
```

Die Rollenprüfung verlangt ein dauerhaftes Auth-Konto und den Eintrag in `hhn-campus-it.profiles`. Zum Entziehen der Admin-Rolle setze `role` auf `student`. UI-Anmeldungen verwenden die Route `/admin`.

## Anwendung und Tests

```sh
npm run dev
npm run lint
npx --no-install tsc --noEmit
npm test
npm run fixtures:prepare
npm run fixtures:verify -- trufflehog
npm run build
```

`supabase start` führt Migrationen auf einer neuen lokalen Instanz aus. Auf einer vorhandenen lokalen Instanz führt `supabase migration up --local` neue Migrationen aus. Die Migrationen enthalten auch Aufgaben, Hinweise und Bewertungsschlüssel.

Für den vollständigen Browsertest und den Kapazitätstest muss die lokale Instanz laufen. Lege in `.env.e2e.local` die Zugangsdaten eines lokalen Admin-Testkontos ab. Falls `.env.local` auf ein anderes Projekt zeigt, setze in `.env.e2e.local` außerdem `VITE_SUPABASE_URL` und `VITE_SUPABASE_PUBLISHABLE_KEY` für die Testinstanz. Die Testskripte akzeptieren als Backend nur `http://127.0.0.1:PORT`. Installiere Playwrights Chromium oder setze für ein bereits installiertes Chrome beziehungsweise Edge `E2E_BROWSER_CHANNEL=chrome` oder `E2E_BROWSER_CHANNEL=msedge`.

```dotenv
E2E_ADMIN_EMAIL=
E2E_ADMIN_PASSWORD=
```

```sh
npx playwright install chromium
npm run test:e2e
npm run test:capacity
```

Playwright startet einen eigenen Vite-Server auf Port 4174. Die Integrationstests erstellen Workshops in der lokalen Testdatenbank. Git ignoriert die Datei mit den Testzugangsdaten. Der Test für mobiles Onboarding läuft mit `npm run test:e2e -- -g 'Mobiles Onboarding'` auch ohne Supabase-Konfiguration. Wenn die Edge Runtime vor Änderungen am Funktionscode gestartet wurde, starte `supabase functions serve` oder die lokale Instanz neu. Der Einstiegspunkt ist `supabase/functions/grade-pipeline/index.ts`.

## Supabase Cloud und Vercel

1. Lege ein Supabase-Projekt an. Aktiviere in den Auth-Einstellungen **Allow new users to sign up**, anonyme Anmeldungen für Teilnehmende und den E-Mail-Provider für die Kursleitung. Lege die Konten der Kursleitung in Auth an und setze die Vercel-URL als Site URL.
2. Verknüpfe und migriere das Projekt. Die Edge Function prüft den Bearer-Token mit Supabase Auth. `--no-verify-jwt` ermöglicht diese Prüfung auch für Projekte mit asymmetrischen Signing Keys.
3. Weise dem Auth-Konto der Kursleitung die Admin-Rolle wie oben zu.
4. Importiere den Quellcode als Vite-Projekt in Vercel. Setze `VITE_SUPABASE_URL` und `VITE_SUPABASE_PUBLISHABLE_KEY` für die jeweilige Deployment-Umgebung. Der Build startet über `npm run build` und erzeugt `dist/`. `vercel.json` richtet das Routing für Direktaufrufe und Downloads ein.
5. Wenn in Supabase Auth Turnstile aktiviert ist, setze `VITE_TURNSTILE_SITE_KEY` in Vercel und konfiguriere den privaten Turnstile-Schlüssel ausschließlich in Supabase. Prüfe das Join-Verhalten aus dem Hochschulnetz. Bei gemeinsam genutzter NAT-Adresse muss das Supabase-Limit für anonyme Anmeldungen die gesamte Gruppe abdecken. Die lokale Konfiguration erlaubt 90 Anmeldungen pro Stunde und IP.
6. Prüfe eine frische Session und einen anonymen Beitritt im Inkognitofenster. Führe den Setup-Scan aus, lade ein Bundle herunter und lade eine Missionsroute neu.

```sh
supabase login
supabase link --project-ref DEIN_PROJEKT
supabase db push --remote --dry-run
supabase db push --remote
supabase functions deploy grade-pipeline --no-verify-jwt --use-api
```

Der Link zum Supabase-Projekt und der Vercel-Deployment-Status werden im jeweiligen Anbieter verwaltet. [Supabase Auth](https://supabase.com/docs/guides/auth/auth-anonymous) · [Vite auf Vercel](https://vercel.com/docs/frameworks/frontend/vite)

## Privater Betrieb und Weitergabe

1. Halte das GitHub-Repository privat. Es enthält die App, die serverseitige Bewertung in `supabase/migrations/`, die [Musterlösungen](solutions.md) und die [CI-Referenz](../exercises/mission-06/reference.yml).
2. Aktiviere im Vercel-Projekt unter **Security → Deployment Protection** die **Vercel Authentication** mit dem Bereich **All Deployments**. Prüfe die Produktions-URL anschließend in einem abgemeldeten Browserfenster. Wer die Webanwendung benutzen soll, braucht Zugriff auf das Vercel-Projekt. Der Workshop-Code steuert innerhalb der Website die Teilnahme an einer Session. [Vercel-Anleitung zur Deployment Protection](https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan)
3. Erzeuge mit `npm run fixtures:prepare` das Archiv `public/downloads/hhn-campus-it-aufgaben.zip`. Lade ausschließlich dieses Archiv in die für die Studierenden vorgesehene Lernplattform hoch. `AUFGABEN.md` im ZIP erklärt alle Missionen für die Bearbeitung ohne Workshop-Login. Die Lernplattform kann auch die Abgabe der Antworten übernehmen. Für eine öffentliche Download-Seite kannst du denselben ZIP-Inhalt getrennt bereitstellen.

## Bestehendes Deployment aktualisieren

Prüfe im verknüpften Projekt zuerst die ausstehenden Migrationen. Wende sie an und veröffentliche die Edge Function für den eingesetzten Aufgabenstand, bevor du das Frontend veröffentlichst.

```sh
supabase db push --remote --dry-run
supabase db push --remote
supabase functions deploy grade-pipeline --no-verify-jwt --use-api
```

Prüfe nach der Veröffentlichung einen Einzelbeitritt mit kurzem Anzeigenamen, das Öffnen einer Vertiefung und die Abgabe der Referenz-YAML in Mission 6. Bestehende Fortschritte zählen für die Freischaltung der Vertiefungen. Bereits ausgegebene Join-Codes, freigegebene Commit-IDs früherer Übungspakete und die bisherigen Workflow-Vorlagen werden weiterhin unterstützt.

