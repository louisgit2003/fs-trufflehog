# Musterlösungen · HHN Campus IT

Diese Unterlage ist für die Kursleitung. Grundlage sind die aktuell generierten Übungsdateien, TruffleHog v3.99.8 und die [Aufgaben](aufgaben.md). Die künstlichen Credential-Werte müssen nicht abgeschrieben werden.

## Aufbau der Befehle

Alle Scans folgen dem Grundbefehl aus dem Setup: `trufflehog <modus> --config=detectors.yml <ziel>`. Neue Optionen kommen nur dort dazu, wo sie Thema sind: `--fail` und `--exclude-paths` in Mission 6, `--no-verification` und `--results` in Vertiefung 10. Beim ersten Scan aktualisiert sich TruffleHog selbst auf die neueste Version. Prüfe deshalb kurz vor dem Workshop mit `npm run fixtures:verify`, ob die aktuelle Version noch zu den Übungen passt.

In der Terminalausgabe beginnt jeder Treffer mit `Found unverified result`. `Name` nennt den Detector, `File` die Datei, `Line` die Zeile und bei Git-Scans `Commit` den Commit. `Detector Type: CustomRegex` ist nur der generische Typ für eigene Muster.

## 1. First Contact

- Detector: **`HHNCampusLab`**
- Datei: **`config/status.yml`**
- Bonus: Zeile **4**

## 2. Hidden Credentials

Lösungsbefehl: `trufflehog filesystem --config=detectors.yml hhn-webapp`

| Datei | Zeile | Typ |
| --- | ---: | --- |
| `config/application.yml` | 2 | Registry |
| `logs/application.log` | 2 | API |

`.env.example` enthält nur einen Platzhalter. Besprechenswert: Secrets landen auch in Logdateien.

## 3. Ghosts of Git

```sh
trufflehog filesystem --config=../detectors.yml config src
trufflehog git --config=../detectors.yml file://.
```

Der erste Scan findet nichts. Der Git-Scan findet ein Deploy-Credential in **`config/connector.yml`**, Commit **`2ce0bca`** (`2ce0bca6692a60d4af4980f7132cd6f8b2999d52`, „Added API Configuration“). Der spätere Commit „Removed Credentials“ ändert nur den aktuellen Stand. Bei einem echten Vorfall wird das Credential widerrufen und rotiert.

## 4. Eigener Detector

Vor der Änderung liefert der Scan **0** Treffer. Ergänzung in `detectors.yml`:

```yaml
  - name: HHNMensaKarte
    keywords: [hhn_mensa_]
    regex:
      token: 'hhn_mensa_[a-f0-9]{20}'
```

Danach meldet `HHNMensaKarte` **3** Treffer:

| Datei | Zeile |
| --- | ---: |
| `config/kasse.env` | 3 |
| `src/aufladen.py` | 4 |
| `logs/kasse.log` | 2 |

Die README enthält `hhn_mensa_beispielwert_hier`. Eine zu lockere Regex wie `hhn_mensa_\w+` meldet diese Zeile zusätzlich, also 4 Treffer. Die Formularprüfung akzeptiert nur 3. Besprechenswert: Genaue Muster vermeiden Fehlalarme. Die Lösung liegt auch unter `exercises/mission-04/solution/detectors.yml`.

## 5. Fehlalarme markieren

Der Scan meldet **5** Treffer.

| Datei | Zeile | Einordnung |
| --- | ---: | --- |
| `README.md` | 5 | Beispiel für das Format, markieren |
| `docs/schnittstelle.md` | 5 | Beispielaufruf, markieren |
| `tests/test_login.py` | 3 | Dummywert für Unit-Tests, markieren |
| `tests/test_login.py` | 5 | **Echt:** vergessenes Staging-Token im TODO-Kommentar |
| `config/stundenplan.env` | 2 | **Echt** |

Markierung in Python: `# trufflehog:ignore` am Zeilenende. In Markdown: `<!-- trufflehog:ignore -->`. Danach bleiben die zwei echten Funde übrig. Besprechenswert: Hätte man den ganzen Ordner `tests` ausgeschlossen, wäre das echte Token in Zeile 5 verschwunden. Das Ignore-Tag wirkt nur auf eine Zeile.

## 6. Secure the Pipeline

```sh
trufflehog filesystem --config=detectors.yml --exclude-paths=scan-exclude.txt --fail .
printf 'Exitcode: %s\n' "$?"
```

1. Mit dem Testwert meldet TruffleHog `sample/release.env`, Zeile 2, und endet mit **183**.
2. Nach dem Ersetzen durch einen Platzhalter liefert derselbe Scan **0**.

Referenz-YAML: [reference.yml](../exercises/mission-06/reference.yml). Die Bewertung verlangt den Ziel-Ordner `.` sowie `--config=detectors.yml`, `--exclude-paths=scan-exclude.txt` und `--fail` in beliebiger Reihenfolge, auch in der Schreibweise `--config detectors.yml` oder `-x scan-exclude.txt`. Erlaubt sind zusätzlich `--no-update`, `--no-verification`, `--results=unverified` und `--fail-on-scan-errors`. Andere Optionen wie `--json` werden abgelehnt. Trigger, `contents: read`, Checkout mit `persist-credentials: false` und der Installationsschritt müssen erhalten bleiben.

## 7. The HHN Campus Incident

```sh
trufflehog filesystem --config=../detectors.yml config src
trufflehog git --config=../detectors.yml file://.
```

| Nachweis | Typ | Datei | Fundstelle |
| --- | --- | --- | --- |
| Filesystem-Scan | API | `config/runtime.env` | Zeile 2, aktueller Stand |
| Git-Scan | API | `config/runtime.env` | `c8afc1b` (HEAD) |
| Git-Scan | Deploy | `config/legacy-release.env` | **`8352fb9`** (historisch) |

- Commit: **`8352fb9`** („Configure Production Release“)
- Dateien: **`config/runtime.env`** und **`config/legacy-release.env`**
- Höchste Priorität: **Deploy**, weil es laut `incident/iam-inventory.txt` Auslieferungen in Produktion ändern kann. Der API-Zugriff ist auf lesendes Staging beschränkt.
- Sofortmaßnahmen: Credentials widerrufen und rotieren, Release-Pfad eingrenzen, Audit-Logs und Deployment-Historie sichern und prüfen. Nur Maskieren reicht nicht.

Für die Nachbesprechung: Die Timeline verzeichnet um 09:03 einen unerwarteten Deployment-Versuch. Ob dafür das Credential verwendet wurde, belegen die vorliegenden Daten nicht.

## 8. Versteckte Dateien und Sicherungen

| Pfad relativ zu `hhn-campus-app` | Zeile | Typ |
| --- | ---: | --- |
| `.env` | 2 | API |
| `backup/alt.conf` | 3 | Registry |

`ls` ohne `-a` zeigt `.env` nicht an. Der Scanner liest versteckte Dateien und alte Sicherungen trotzdem.

## 9. Wer steht im Commit?

Der Git-Scan findet `config/archive.env` im Commit **`41ec99a`**. `git show --no-patch 41ec99a` zeigt `Author: Lea Beispiel`. Der Autorname ist nur ein in Git gespeicherter Wert. Wer das Credential benutzt hat, muss über Zugriffsprotokolle des Dienstes geklärt werden.

## 10. Verification richtig lesen

**2** Treffer mit `--results=unverified`, **0** mit `--results=verified`. Wegen `--no-verification` kann es keine verified-Treffer geben, das sagt nichts über die Gültigkeit. Im Prüfprotokoll ist **V-23** nach einer Zeitüberschreitung offen.

## 11. Testpfade gezielt filtern

Vollscan: **4** Treffer. Mit `tests/` (genauer `(^|/)tests/`) in `scan-exclude.txt` bleiben `src/payment.env` und `integration/tests-artifacts/receipt.env`. `tests/mock.env` und `tests/snapshots/mock.env` fallen weg und müssten getrennt geprüft werden. Ohne Schrägstrich (`tests`) würde auch `tests-artifacts` ausgeschlossen, dann bliebe nur ein Treffer.

## 12. Pre-Commit-Hook reparieren

Im Hook fehlt **`--fail`** in der Zeile mit `trufflehog` (Schritt 2). Ohne diese Option endet TruffleHog auch bei Treffern mit Exitcode 0. Der Hook erlaubt den Commit deshalb, obwohl ein Secret vorgemerkt ist. Korrigierte Zeile:

```sh
"${TRUFFLEHOG_BIN:-trufflehog}" filesystem --config="$temporary/detectors.yml" --no-update --fail "$snapshot" \
```

| Schritt | Ergebnis |
| --- | --- |
| 1: Testwert, Hook ohne `--fail` | Commit **erstellt** (der Fehler) |
| 2: `git reset --soft HEAD~1` | Commit rückgängig, Testwert bleibt vorgemerkt |
| 4: Hook mit `--fail` | **Blockiert** |
| 5a: Wert im Editor geändert, ohne `git add` | **Blockiert**, der Index enthält noch den Testwert |
| 5b: nach `git add probe.env` | Commit **erstellt** |

Besprechenswert: Dasselbe Problem wie in Mission 6. Ein Scan ohne `--fail` meldet Treffer nur, er stoppt nichts. Der Hook prüft die vorgemerkte Fassung im Git-Index, nicht die Datei im Editor. [Git-Dokumentation zum Pre-Commit-Hook](https://git-scm.com/docs/githooks)
