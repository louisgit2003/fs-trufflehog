# Musterlösungen · HHN Campus IT

Diese Unterlage ist für die Kursleitung. Grundlage sind die aktuell generierten Übungsdateien, TruffleHog v3.99.8 und die [Aufgaben](aufgaben.md). Für die Bewertung genügen Pfade, Kontext und Credential-Typen. Die künstlichen Credential-Werte müssen nicht abgeschrieben werden.

## So liest du die Scannergebnisse

In der Terminalausgabe zeigt `Detector Type` den generischen Typ `CustomRegex`. `Name` nennt den lokalen Detector `HHNCampusLab`. `Found unverified result` zeigt bei deaktivierter Verifikation einen Musterfund mit ungeprüfter Gültigkeit. Der [Setup-Scan](exercises.md) liefert ein Finding vom Typ API in `check.txt`, Zeile 2. Die eigentliche Risikobewertung setzt Informationen aus der jeweiligen Aufgabe voraus.

## 1. First Contact

- Der lokale Detector heißt **`HHNCampusLab`**.
- Der Verification-Status ist **`unverified`** beziehungsweise **`false`**.
- Das gefundene API-Credential steht im Konfigurationsfeld **`api_token`**.
- Die Bonusantwort ist Zeile **4** in `config/status.yml`. Das Git-Finding verweist auf den Commit `c12cec55bfcaedaa171ac251cce9491a1bd30dfd`.

Klone `hhn-status.bundle` und starte den Git-Scan aus dem geklonten Ordner. Der Trefferblock nennt die Datei, Zeile und Commit-ID. Prüfe die Feldbezeichnung im Arbeitsbaum oder mit `git show HEAD:config/status.yml`. Im echten Betrieb wären Gültigkeit und Reichweite des Credentials getrennt zu klären.

## 2. Hidden Credentials

Die beiden betroffenen Pfade sind relativ zum Projektordner `hhn-webapp` angegeben.

| Datei | Zeile | Credential-Typ |
| --- | ---: | --- |
| `config/application.yml` | 2 | Registry |
| `logs/application.log` | 2 | API |

Der lokale Detector ist bei beiden Findings `HHNCampusLab`. Im Scan aus dem Paketordner kann vor dem relativen Pfad zusätzlich `hhn-webapp/` stehen. `.env.example` enthält einen Platzhalter und liefert keinen Treffer.

Für die Risikobewertung ist die Antwort **„Umgebung, Berechtigungen und mögliche Auswirkungen des Credentials“** richtig. Ein Registry-Credential mit Schreibrechten für Produktionsartefakte wäre beispielsweise anders zu behandeln als ein lesendes Test-Credential. Die beiden Fundorte allein geben diese Rechte nicht an.

## 3. Ghosts of Git

Der Filesystem-Scan von `config` und `src` im ausgecheckten Stand liefert keine Findings. Der Git-Scan findet ein Deploy-Credential in `config/connector.yml`. Die Commit-ID lautet `2ce0bca6692a60d4af4980f7132cd6f8b2999d52`. Im Formular genügt `2ce0bca`.

```sh
git log --oneline
git show 2ce0bca -- config/connector.yml
```

`Added API Configuration` führt das Credential ein. `Removed Credentials` ändert den aktuellen Stand durch einen späteren Commit. Die frühere Dateiversion bleibt in der Historie. Im Formular wählst du die Erklärung zum **früheren Commit in der Git-Historie**. Bei einem echten Vorfall das Credential zuerst widerrufen und rotieren. Anschließend Zugriffe und weitere Kopien prüfen, bevor eine Bereinigung der Historie geplant wird.

## 4. Verified or Not?

Akzeptiert werden **A → B → C → D** und **B → A → C → D**. Als Begründung ist **„Umgebung, Rechte und mögliche Auswirkungen bestimmen die Priorität gemeinsam“** richtig.

| Finding | Einordnung |
| --- | --- |
| A · Registry | Publizieren und Löschen in Produktion ermöglicht Austausch oder Entfernung von Release-Artefakten. |
| B · Deploy | Das Lern-Szenario beschreibt Produktions-Deployments als möglichen Impact. Die fehlende Verification rechtfertigt schnelle Validierung des Risikos. |
| C · API | Der bestätigte Zugriff ist auf lesendes Staging begrenzt. |
| D · API | Für die lokale Fixture gibt es keinen belegten Produktionszugriff. |

Die Angaben **Verified** und **Unverified** in der Tabelle sind simuliert. Sie unterscheiden sich von den tatsächlich offline erzeugten TruffleHog-Findings aus den anderen Missionen.

## 5. Supply Chain Compromised

| Zeit | Beobachtung |
| --- | --- |
| 09:15:02 | Paketversion geändert |
| 09:17:09 | Installation gestartet |
| 09:18:12 | Unerwarteter Lifecycle-Prozess beobachtet |
| 09:19:13 | Credential-Scan beobachtet |
| 09:20:25 | Ausgehende Verbindung beobachtet |
| 09:25:00 | Alarm der HHN Campus IT ausgelöst |

Im Formular ist die **Installation der geänderten Abhängigkeit mit unerwartetem Lifecycle-Prozess** der plausible Auslöser. Für die erste Eindämmung sind **Runner isolieren und Beweise sichern** sowie **potenziell betroffene Credentials widerrufen und rotieren** zu wählen. Die Netzwerkverbindung ist beobachtet. Inhalt und Erfolg einer möglichen Datenübertragung lassen sich aus dem Protokoll nicht ableiten.

## 6. Secure the Pipeline

Übernimm die vollständige [Referenz-YAML](../exercises/mission-06/reference.yml) für die Einreichung. Im Starter fehlt der Scan-Schritt. Die Referenz nutzt Push und Pull Request, `contents: read`, einen Ubuntu-Runner und `persist-credentials: false` beim Checkout.

`install-trufflehog.sh` lädt auf dem Ubuntu-Runner das Release-Archiv v3.99.8, prüft die festgelegte SHA-256-Summe und stellt die Binary auf dem Pfad für nachfolgende Schritte bereit. Der Scan läuft direkt über `trufflehog filesystem`. `scan-exclude.txt` schließt `.git` aus. Für historische Exposition ist ein eigener Git-Scan erforderlich. `--fail` macht Findings zum Pipeline-Fehler. `--fail-on-scan-errors` meldet Fehler des Scans ebenfalls als fehlgeschlagen.

Führe die Gegenprobe im entpackten Projektordner durch.

```sh
trufflehog filesystem --config=detectors.yml --exclude-paths=scan-exclude.txt --no-verification --results=unverified --no-update --fail-on-scan-errors --fail .
printf 'Exitcode: %s\n' "$?"
```

1. Mit dem Testwert meldet TruffleHog `sample/release.env`, Zeile 2, Credential-Typ Registry, und beendet den Scan mit **183**.
2. Ersetze in der Übungskopie den Testwert aus `sample/release.env` durch einen Platzhalter. Lasse die übrigen Dateien stehen.
3. Wiederhole die beiden Befehle. Derselbe Scan über den Arbeitsbaum liefert **0**.

Die Webanwendung bewertet die Struktur und den Scan-Befehl. Das lokale Prüfskript überprüft die realen Exitcodes. Ein Lauf auf GitHub Actions wird durch einen Push oder Pull Request im eigenen Übungsrepository ausgelöst.

## 7. The HHN Campus Incident

Gib als betroffenes Repository **`hhn-release`** an.

| Nachweis | Typ | Datei | Fundstelle |
| --- | --- | --- | --- |
| Filesystem-Scan | API | `config/runtime.env` | Zeile 2, aktueller Stand |
| Git-Scan | API | `config/runtime.env` | `c8afc1b775bb1834d762156bc73819afdfb6bfa1` (HEAD) |
| Git-Scan | Deploy | `config/legacy-release.env` | `8352fb9ab4fe92e1169665e5377fc88b421561da` (historisch) |

Wähle die beiden Credential-Typen **API** und **Deploy**, die beiden Tabellenpfade und für den historischen Commit mindestens `8352fb9`. Der API-Fund ist in beiden Scans sichtbar. Das Deploy-Credential liegt ausschließlich in der Historie der Übung. Der Commit `Configure Production Release` führt es ein. Höchste Priorität hat **Deploy**, weil das im `incident/iam-inventory.txt` dokumentierte Credential produktive Auslieferungen ändern und den Dienst neu starten kann. Der API-Zugriff beschränkt sich laut Inventar auf das Lesen von Staging-Metadaten.

**Richtige Sofortmaßnahmen**

- Betroffenen Release-Pfad eingrenzen und Änderungen kontrolliert pausieren.
- Betroffene Credentials widerrufen und rotieren.
- Audit-Logs und Deployment-Historie sichern und prüfen.

**Richtige Prävention**

- Secrets über einen zentralen Secret Store zur Laufzeit bereitstellen.
- Least Privilege und kurzlebige Credentials einsetzen.
- Secret Scanning als verbindlichen CI/CD-Check integrieren. Die vorliegende fiktive Pipeline hat aktuell keinen Scan und nutzt `contents: write`. Für den Scanner reichen lesende Rechte.

**Beispiel für das Fazit des Incident Reports.** Die Git-Historie belegt die frühere Exposition des produktiven Deploy-Credentials. Die Timeline verzeichnet um 09:03 einen unerwarteten Deployment-Versuch. Aus den vorliegenden Logs ergibt sich keine Zuordnung zu diesem Credential und kein Beleg für einen erfolgreichen Rollout. Zur Klärung müssen IAM- und Deployment-Audit-Logs korreliert werden.

## 8. JSON-Findings auswerten

| Pfad relativ zu `hhn-campus-app` | Zeile | Typ |
| --- | ---: | --- |
| `.env` | 2 | API |
| `backup/alt.conf` | 3 | Registry |

Beide Findings weisen `HHNCampusLab` als lokalen Detector aus. `DetectorName: CustomRegex` bezeichnet den generischen Typ. `Verified: false` bedeutet bei den verwendeten Flags, dass der Scanner das Muster erkannt und die Verifikation übersprungen hat.

## 9. Wer steht im Commit?

Der Git-Scan findet `config/archive.env` im Commit `41ec99ab5282e17bb6695368f614be29a7438c08`. Die ersten sieben Zeichen `41ec99a` genügen im Formular. Der Git-Befehl aus der Aufgabe gibt für diesen Commit die drei Werte passend zum Formular aus.

```text
Autor (Name): Lea Beispiel
Committer (Name): HHN Campus IT Training
Autorzeitpunkt (ISO-Format): 2026-01-12T08:45:00Z
```

Der Autorzeitpunkt wird mit `Z` oder mit `+00:00` akzeptiert. Das Git-Objekt enthält getrennte Autoren- und Committerangaben. Ein tatsächlicher Zugriff am Dienst müsste über Auditdaten untersucht werden. Die sofortige Eindämmung eines vergleichbaren echten Fundes beginnt mit Widerruf und Rotation des exponierten Credentials.

## 10. Verification richtig lesen

**2** Findings mit `--results=unverified`, **0** mit `--results=verified`. Beide Befehle verwenden `--no-verification`. Die leere zweite Ausgabe lässt keine Aussage über die Gültigkeit der Werte zu. Im getrennten simulierten Protokoll bleibt **V-23** nach einer Zeitüberschreitung offen und braucht einen erneuten Prüfschritt. V-24 wurde bewusst übersprungen. V-22 ist ein dokumentiertes negatives Prüfergebnis.

## 11. Testpfade gezielt filtern

Der Gesamtbefund enthält **4** Findings. Mit einer Zeile wie `(^|[/\\])tests[/\\]` in `scan-exclude.txt` bleiben **2** Findings. Das Muster erfasst den Verzeichnisbestandteil `tests` unabhängig vom Pfadtrenner und lässt `tests-artifacts` im Scope.

- `src/payment.env` liefert ein Deploy-Finding.
- `integration/tests-artifacts/receipt.env` liefert ein API-Finding.

Die übrigen Treffer `tests/mock.env` und `tests/snapshots/mock.env` verschwinden durch den Ausschluss aus dem Ergebnis. Sie müssen in einem separaten Test-Fixture-Scan beurteilt werden.

## 12. Pre-Commit und Git-Index

| Versuch | Beobachtung | Stand im Index |
| --- | --- | --- |
| Mit vorgemerkt künstlichem Credential | Blockiert | Testwert |
| Nach Änderung im Editor ohne `git add` | Blockiert | Weiterhin Testwert |
| Nach erneutem `git add` | Commit erstellt | Bereinigter Wert |

Der Hook legt eine temporäre Kopie der vorgemerkten Dateiinhalte an. Wenn TruffleHog darin ein Finding erkennt, blockiert der Hook den Commit. Der zweite Versuch zeigt den Unterschied zwischen dem Arbeitsbaum im Editor und der Fassung im Index. Ein serverseitiger CI-Scan bleibt als weitere Schutzschicht sinnvoll. [Git-Dokumentation zum Pre-Commit-Hook](https://git-scm.com/docs/githooks)

