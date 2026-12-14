# Musterlösungen · HHN Campus IT

Diese Unterlage ist für die Kursleitung. Alle Ergebnisse wurden mit den aktuell generierten Übungsdateien und TruffleHog 3.99.8 sowie 3.100.1 nachgeprüft. Die künstlichen Credential-Werte müssen nicht abgeschrieben werden. Zu jeder Aufgabe stehen der Lösungsweg, das erwartete Ergebnis, die Eingabe in der App und die typische Falle.

## Grundlagen

Alle Scans folgen dem Grundbefehl aus dem Setup:

```sh
trufflehog <modus> --config=detectors.yml [optionen] <ziel>
```

- `filesystem` scannt den aktuellen Stand von Dateien und Ordnern, `git` mit dem Ziel `file://.` die ganze Git-Historie.
- In einem geklonten Repository liegt `detectors.yml` eine Ebene höher: `--config=../detectors.yml`.
- Jeder Treffer beginnt mit `Found unverified result`. `Name` nennt den Detector, `File` die Datei, `Line` die Zeile und bei Git-Scans `Commit` den Commit. `Detector Type: CustomRegex` ist nur der allgemeine Typ für eigene Muster.
- Beim ersten Scan aktualisiert sich TruffleHog selbst. Prüfe kurz vor dem Workshop mit `npm run fixtures:verify`, ob die aktuelle Version noch zu den Übungen passt.
- Die App vergleicht Texteingaben ohne Rücksicht auf Groß- und Kleinschreibung und doppelte Leerzeichen. Commit-IDs werden ab 7 Zeichen akzeptiert.

---

## 1. First Contact

**Lösungsweg**

```sh
git clone hhn-status.bundle hhn-status
cd hhn-status
trufflehog git --config=../detectors.yml file://.
```

**Ergebnis:** ein Treffer

```
Name: HHNCampusLab
Commit: c12cec55bfcaedaa171ac251cce9491a1bd30dfd
File: config/status.yml
Line: 4
```

**Eingabe in der App**

| Feld | Antwort |
| --- | --- |
| Name des Detectors | `HHNCampusLab` |
| Betroffene Datei | `config/status.yml` |
| Bonus: Zeile | `4` |

**Falle:** Bei `Detector Type` steht `CustomRegex`. Gefragt ist aber der Wert hinter `Name`.

---

## 2. Hidden Credentials

**Lösungsweg:** Im Lückentext das Ziel ergänzen, also den Ordner, der gescannt wird.

```sh
trufflehog filesystem --config=detectors.yml hhn-webapp
```

**Ergebnis:** zwei Treffer

| Datei | Zeile | Inhalt |
| --- | ---: | --- |
| `hhn-webapp/config/application.yml` | 2 | `registry_token: hhn_lab_registry_…` |
| `hhn-webapp/logs/application.log` | 2 | `token=hhn_lab_api_…` im Debug-Log |

**Eingabe in der App:** `config/application.yml` und `logs/application.log` ankreuzen, sonst nichts.

**Falle:** `.env.example` sieht verdächtig aus, enthält aber nur `API_TOKEN=replace-with-local-placeholder` und wird nicht gemeldet. Besprechenswert: Secrets landen auch in Logdateien.

---

## 3. Ghosts of Git

**Lösungsweg**

```sh
git clone hhn-connector.bundle hhn-connector
cd hhn-connector
trufflehog filesystem --config=../detectors.yml config src
trufflehog git --config=../detectors.yml file://.
```

Lücken: im ersten Befehl der Modus `filesystem`, im zweiten der Modus `git` und das Ziel `file://.`.

**Ergebnis**

- Filesystem-Scan: **kein Treffer**. Im aktuellen Stand ist das Credential gelöscht.
- Git-Scan: ein Treffer in `config/connector.yml`, Zeile 2, Commit `2ce0bca6692a60d4af4980f7132cd6f8b2999d52`.

Historie (`git log --oneline`):

```
a6a5c24 Updated Documentation
2c714f8 Removed Credentials
2ce0bca Added API Configuration
908b20d Initial Application
```

**Eingabe in der App**

| Feld | Antwort |
| --- | --- |
| Betroffene Datei | `config/connector.yml` |
| Commit-ID | `2ce0bca` (oder länger) |

**Falle:** Wer nur den aktuellen Stand prüft, meldet „nichts gefunden“. Der spätere Commit „Removed Credentials“ ändert nur den aktuellen Stand, die Historie behält den Wert. Bei einem echten Vorfall wird das Credential widerrufen und rotiert.

---

## 4. Eigener Detector

**Lösungsweg**

1. Erster Scan:
   ```sh
   trufflehog filesystem --config=detectors.yml hhn-mensakarte
   ```
   Ergebnis: **0 Treffer**. Das ist erwartet, denn `HHNCampusLab` erkennt nur `hhn_lab_…`.
2. Das Format steht in der Aufgabe und in `hhn-mensakarte/README.md`: `hhn_mensa_` gefolgt von 20 Hex-Zeichen. Beispiel aus `config/kasse.env`: `hhn_mensa_4f2a9c81d03e7b56a1c9`.
3. `nano detectors.yml` öffnen und unter dem vorhandenen Eintrag mit gleicher Einrückung ergänzen:
   ```yaml
     - name: HHNMensaKarte
       keywords: [hhn_mensa_]
       regex:
         token: 'hhn_mensa_[a-f0-9]{20}'
   ```
   Mit Ctrl+O und Enter speichern, mit Ctrl+X beenden.
4. Erneut scannen, derselbe Befehl wie in Schritt 1.

**Ergebnis:** drei Treffer mit `Name: HHNMensaKarte`

| Datei | Zeile |
| --- | ---: |
| `hhn-mensakarte/config/kasse.env` | 3 |
| `hhn-mensakarte/logs/kasse.log` | 2 |
| `hhn-mensakarte/src/aufladen.py` | 4 |

**Eingabe in der App:** Anzahl `3`. Dazu `config/kasse.env`, `logs/kasse.log` und `src/aufladen.py` ankreuzen, **nicht** `README.md`.

**Falle:** Die README enthält den Platzhalter `hhn_mensa_beispielwert_hier`. Eine zu lockere Regex wie `hhn_mensa_\w+` meldet diese Zeile zusätzlich, also 4 Treffer, und die App lehnt ab. Besprechenswert: Genaue Muster vermeiden Fehlalarme.

**Typische Fehler**

- Falsche Einrückung oder Tabs: TruffleHog meldet `error parsing the provided configuration file` mit Zeilennummer.
- Lücken nicht ausgefüllt oder typografische Anführungszeichen (TextEdit): kein Fehler, aber weiter 0 Treffer.

Die Lösungsdatei liegt auch unter `exercises/mission-04/solution/detectors.yml`.

---

## 5. Fehlalarme markieren

**Lösungsweg**

1. Scannen:
   ```sh
   trufflehog filesystem --config=detectors.yml hhn-stundenplan
   ```
   Ergebnis: **5 Treffer**.
2. Jede gemeldete Zeile ansehen und einordnen:

   | Datei | Zeile | Inhalt | Einordnung |
   | --- | ---: | --- | --- |
   | `README.md` | 5 | „Beispiel für das Format: …0123456789abcdef0123“ | harmlos, markieren |
   | `docs/schnittstelle.md` | 5 | Beispielaufruf mit `…00000000000000000000` | harmlos, markieren |
   | `tests/test_login.py` | 3 | `FAKE_TOKEN = "…aaaaaaaaaaaaaaaaaaaa"  # Dummywert für die Unit-Tests` | harmlos, markieren |
   | `tests/test_login.py` | 5 | `# TODO vor dem Commit entfernen: Token vom Staging-Server zum Debuggen …` | **echt** |
   | `config/stundenplan.env` | 2 | `STUNDENPLAN_REGISTRY=…` | **echt** |

3. Die drei harmlosen Zeilen markieren. Dazu die Datei mit nano öffnen, in die Zeile gehen, mit Ctrl+E ans Zeilenende springen und den Kommentar anhängen, ohne Enter:
   - `README.md` Zeile 5 und `docs/schnittstelle.md` Zeile 5: ` <!-- trufflehog:ignore -->`
   - `tests/test_login.py` Zeile 3: `  # trufflehog:ignore`
4. Erneut scannen. Es bleiben **2 Treffer**: `config/stundenplan.env` Zeile 2 und `tests/test_login.py` Zeile 5.

**Eingabe in der App**

| Feld | Antwort |
| --- | --- |
| Treffer vor dem Markieren | `5` |
| Echte Funde | `config/stundenplan.env, Zeile 2` und `tests/test_login.py, Zeile 5` |

**Falle:** Zeile 5 in `tests/test_login.py` liegt in einer Testdatei und in einem Kommentar, ist aber laut Text ein Token vom Staging-Server. Hätte man den ganzen Ordner `tests` ausgeschlossen, wäre dieser echte Fund verschwunden. Das Ignore-Tag wirkt nur auf eine Zeile.

**Typische Fehler**

- Der Kommentar steht in einer neuen Zeile statt am Zeilenende: Er wirkt nicht.
- Eine Datei `README.md.save` taucht auf und es bleiben mehr Treffer: Das ist eine Notfallkopie von nano, wenn nano nicht mit Ctrl+X beendet wurde. Mit `rm hhn-stundenplan/README.md.save` löschen.

---

## 6. Secure the Pipeline

**Lösungsweg**

1. In den Ordner wechseln und die Hilfe lesen:
   ```sh
   cd hhn-pipeline
   trufflehog filesystem --help
   ```
2. Lückentext füllen:
   ```sh
   trufflehog filesystem --config=detectors.yml --exclude-paths=scan-exclude.txt --fail .
   printf "Exitcode: %s\n" "$?"
   ```
   - `--exclude-paths=scan-exclude.txt`: Die Datei liegt schon im Ordner und schließt `.git` aus (`(^|[/\\])\.git([/\\]|$)`).
   - `--fail`: Ohne diese Option endet der Scan auch bei einem Fund mit 0, und die Pipeline würde nie fehlschlagen.
3. Gegenprobe:
   - Mit dem Testwert meldet TruffleHog `sample/release.env`, Zeile 2. Exitcode **183**.
   - `nano sample/release.env`, den Wert durch einen Platzhalter ersetzen, z. B. `REGISTRY_TOKEN=from-secret-store`. Derselbe Scan liefert **0**.
4. `nano .github/workflows/scan.yml` öffnen und den Kommentar `# Ergänze den Scan-Schritt hier.` durch den Scan-Schritt ersetzen. Ergebnis:

```yaml
name: HHN Campusportal Secret Scan
on: [push, pull_request]
permissions:
  contents: read
jobs:
  secret-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - name: Install TruffleHog
        run: bash install-trufflehog.sh
      - name: Scan workshop source
        run: trufflehog filesystem --config=detectors.yml --exclude-paths=scan-exclude.txt --fail .
```

**Eingabe in der App:** die komplette Datei, z. B. mit `cat .github/workflows/scan.yml` ausgeben und kopieren. Die Referenz liegt unter [reference.yml](../exercises/mission-06/reference.yml).

**Was die Bewertung prüft**

- Ziel `.` sowie `--config=detectors.yml`, `--exclude-paths=scan-exclude.txt` und `--fail` in beliebiger Reihenfolge. Akzeptiert werden auch die Schreibweisen `--config detectors.yml`, `-x scan-exclude.txt` und `./`-Präfixe.
- Zusätzlich erlaubt sind `--no-update`, `--no-verification`, `--results=unverified` und `--fail-on-scan-errors`.
- Andere Optionen wie `--json` werden abgelehnt.
- Trigger, `contents: read`, Checkout mit `persist-credentials: false` und der Installationsschritt müssen erhalten bleiben.

**Typische Fehler**

- Der Exitcode wird nicht direkt nach dem Scan gelesen, z. B. nach einem Pipe mit `| grep`. Dann zeigt `$?` den Code des letzten Befehls.
- Bleibt nach dem Ersetzen 183: Prüfen, ob eine Notfallkopie `sample/release.env.save` liegt. Mit `rm sample/release.env.save` löschen.

---

## 7. The HHN Campus Incident

**Lösungsweg**

```sh
git clone hhn-release.bundle hhn-release
cd hhn-release
trufflehog filesystem --config=../detectors.yml config
trufflehog git --config=../detectors.yml file://.
cat incident/iam-inventory.txt
cat incident/timeline.log
```

Statt `config` geht auch `.` als Ziel. In `src` liegt kein Secret, der Scan meldet dort nichts.

**Ergebnis**

| Nachweis | Typ | Datei | Fundstelle |
| --- | --- | --- | --- |
| Filesystem-Scan | API | `config/runtime.env` | Zeile 2, aktueller Stand |
| Git-Scan | API | `config/runtime.env` | Zeile 2, Commit `c8afc1b` (HEAD) |
| Git-Scan | Deploy | `config/legacy-release.env` | Zeile 1, Commit **`8352fb9`**, nur in der Historie |

Historie:

```
c8afc1b Collect Campus IT Evidence
2588c25 Remove Legacy Release Credential
8352fb9 Configure Production Release
7aee0e8 Initial Release Service
```

`incident/iam-inventory.txt`:

- API: Staging, lesender Zugriff auf Vorschau-Metadaten
- DEPLOY: Produktion, Auslieferungen verändern und Service neu starten
- REGISTRY: kein Credential dieser Art im Inventar

**Eingabe in der App**

| Feld | Antwort |
| --- | --- |
| Commit-ID des historischen Findings | `8352fb9` |
| Betroffene Dateien | `config/runtime.env` und `config/legacy-release.env` |
| Höchste Priorität | **Deploy-Credential**, weil es in Produktion Auslieferungen verändern kann |
| Sofortmaßnahmen | **widerrufen und rotieren**, **Release-Pfad eingrenzen**, **Audit-Logs und Deployment-Historie sichern und prüfen** (nicht „nur maskieren“) |

**Falle:** Nur der Filesystem-Scan zeigt bloß das harmlosere API-Credential. Das gefährlichere Deploy-Credential findet nur der Git-Scan. Nur Maskieren reicht nicht, weil der Wert in der Historie bleibt.

**Für die Nachbesprechung:** Die Timeline verzeichnet um 08:55 das Entfernen des Deploy-Credentials aus dem aktuellen Stand und um 09:03 einen unerwarteten Deployment-Versuch. Ob dafür das Credential verwendet wurde, belegen die vorliegenden Daten nicht.

---

## 8. Versteckte Dateien und Sicherungen (Vertiefung)

**Lösungsweg**

```sh
trufflehog filesystem --config=detectors.yml hhn-campus-app
ls hhn-campus-app
ls -a hhn-campus-app
```

**Ergebnis**

| Pfad relativ zu `hhn-campus-app` | Zeile | Typ |
| --- | ---: | --- |
| `.env` | 2 | API |
| `backup/alt.conf` | 3 | Registry |

`ls` zeigt nur `README.md` und `backup`. Erst `ls -a` zeigt `.env`.

**Eingabe in der App**

| Feld | Antwort |
| --- | --- |
| Fund im Projektstamm: Dateipfad | `.env` |
| Fund in der Sicherung: Dateipfad | `backup/alt.conf` |
| Fund in der Sicherung: Zeile | `3` |

Akzeptiert werden auch `./`-Präfixe und Pfade mit `hhn-campus-app/` davor.

**Merke:** Der Scanner liest versteckte Dateien und alte Sicherungen, auch wenn man sie beim Durchklicken übersieht.

---

## 9. Wer steht im Commit? (Vertiefung)

**Lösungsweg**

```sh
git clone hhn-commit-spur.bundle hhn-commit-spur
cd hhn-commit-spur
trufflehog git --config=../detectors.yml file://.
git show --no-patch 41ec99a
```

**Ergebnis:** Der Git-Scan findet `config/archive.env`, Zeile 2, Commit `41ec99ab5282e17bb6695368f614be29a7438c08`. `git show` zeigt:

```
Author: Lea Beispiel <lea@campus-it.hhn.example>
Date:   Mon Jan 12 08:45:00 2026 +0000
    Import archived deployment settings
```

**Eingabe in der App**

| Feld | Antwort |
| --- | --- |
| Commit-ID des Funds | `41ec99a` |
| Autor laut git show | `Lea Beispiel` (auch mit E-Mail akzeptiert) |
| Was belegt der Autorname? | „Nur welcher Name in Git gespeichert ist …“ |

**Merke:** Name und E-Mail im Commit sind frei eintragbare Werte. Wer das Credential tatsächlich benutzt hat, muss über die Zugriffsprotokolle des Dienstes geklärt werden.

---

## 10. Verification richtig lesen (Vertiefung)

**Lösungsweg:** Die Lücke einmal mit `unverified` und einmal mit `verified` füllen.

```sh
trufflehog filesystem --config=detectors.yml --no-verification --results=unverified hhn-verification
trufflehog filesystem --config=detectors.yml --no-verification --results=verified hhn-verification
```

**Ergebnis**

- `unverified`: **2** Treffer (`config/app.env` Zeile 2, `config/registry.conf` Zeile 3)
- `verified`: **0** Treffer

**Prüfprotokoll in der App**

| Fall | Prüfung | Ergebnis |
| --- | --- | --- |
| V-21 | ausgeführt | gültig bestätigt |
| V-22 | ausgeführt | abgelaufen gemeldet |
| **V-23** | **versucht** | **Zeitüberschreitung** |
| V-24 | übersprungen | nur Mustererkennung |

**Eingabe in der App**

| Feld | Antwort |
| --- | --- |
| Treffer mit unverified | `2` |
| Treffer mit verified | `0` |
| Offener Prüffall | `V-23` |

**Falle:** 0 verified heißt hier **nicht** „alles harmlos“. Wegen `--no-verification` wurde gar nicht geprüft, also kann es keine verified-Treffer geben. V-23 ist der einzige Fall, bei dem die Prüfung begonnen, aber nicht abgeschlossen wurde. V-24 wurde gar nicht erst begonnen.

---

## 11. Testpfade gezielt filtern (Vertiefung)

**Lösungsweg**

1. Vollscan:
   ```sh
   trufflehog filesystem --config=detectors.yml hhn-mensa
   ```
   Ergebnis: **4 Treffer** in `src/payment.env`, `integration/tests-artifacts/receipt.env`, `tests/mock.env` und `tests/snapshots/mock.env`.
2. Ausschlussdatei anlegen, im Ordner mit `detectors.yml`:
   ```sh
   echo 'tests/' > scan-exclude.txt
   ```
3. Scan mit Ausschlussdatei:
   ```sh
   trufflehog filesystem --config=detectors.yml --exclude-paths=scan-exclude.txt hhn-mensa
   ```
   Ergebnis: **2 Treffer**, `src/payment.env` und `integration/tests-artifacts/receipt.env`.

**Eingabe in der App**

| Feld | Antwort |
| --- | --- |
| Trefferzahl beim Vollscan | `4` |
| Verbleibende Pfade | `src/payment.env` und `integration/tests-artifacts/receipt.env` |

**Falle:** Mit dem Muster `tests` ohne Schrägstrich fällt auch `integration/tests-artifacts/receipt.env` weg, weil `tests` darin vorkommt. Dann bleibt nur 1 Treffer übrig. Genauer als `tests/` ist `(^|/)tests/`. Die ausgeschlossenen Testdateien müssen trotzdem getrennt geprüft werden.

---

## 12. Pre-Commit-Hook reparieren (Vertiefung)

**Lösungsweg**

1. Übungskopie einrichten (Befehle vorgegeben) und Testwert vormerken:
   ```sh
   git clone hhn-index-hook.bundle hhn-index-hook
   cd hhn-index-hook
   git config user.name "HHN Übung"
   git config user.email "workshop@campus-it.hhn.example"
   git config commit.gpgSign false
   git config core.hooksPath hooks
   chmod +x hooks/pre-commit
   cp ../testwert.env probe.env
   git add probe.env
   ```
2. `git commit -m "Probe mit Testwert"`: Der Commit wird **erstellt**, obwohl ein Secret vorgemerkt ist. Das ist der Fehler.
3. `git reset --soft HEAD~1`: Der Commit wird zurückgenommen, `probe.env` bleibt vorgemerkt. Nur einmal ausführen, das Repository hat davor nur einen Commit.
4. `nano hooks/pre-commit`: Schritt 3 im Skript zeigt, dass der Hook nur bei Exitcode 183 blockiert. TruffleHog liefert 183 aber nur mit `--fail`. In der `trufflehog`-Zeile (Schritt 2) `--fail` ergänzen:
   ```sh
   "${TRUFFLEHOG_BIN:-trufflehog}" filesystem --config="$temporary/detectors.yml" --no-update --fail "$snapshot" \
   ```
5. `git commit -m "Probe nach Reparatur"`: **blockiert** mit „Commit blockiert: TruffleHog hat ein Secret im Git-Index gefunden.“
6. `nano probe.env`, den Wert durch `from-runtime` ersetzen. Dann:
   - `git commit -m "Ohne git add"`: **blockiert**, weil der Index noch den Testwert enthält.
   - `git add probe.env` und `git commit -m "Mit git add"`: Commit **erstellt**.

**Eingabe in der App**

| Feld | Antwort |
| --- | --- |
| Fehlende Option im Hook | `--fail` |
| Reparierter Hook, ohne git add | **Commit blockiert** |

**Merke:** Dasselbe Prinzip wie in Mission 6. Ein Scan ohne `--fail` meldet Treffer nur, er stoppt nichts. Der Hook prüft die vorgemerkte Fassung im Git-Index, nicht die Datei im Editor. Siehe die [Git-Dokumentation zum Pre-Commit-Hook](https://git-scm.com/docs/githooks).

**Typischer Fehler:** `git clone` meldet „already exists“, wenn man neu anfangen will. Dann `cd ..`, `rm -rf hhn-index-hook` und neu klonen.
