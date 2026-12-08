# Operation Leaked Secrets · HHN Campus IT

Ihr übernehmt im Rollenspiel die Incident Response der HHN Campus IT. Das Campusportal, die Campus-Apps, der Vorfall und die Zugangsdaten sind fiktiv. Arbeitet einzeln oder zu zweit. Haltet eure Antworten in einer eigenen Datei fest. Die Vertiefungen am Ende des Blatts sind optional.

Die Befehle werden im Lauf der Missionen offener: Am Anfang sind sie vollständig angegeben, danach mit Lücken (`____`), die ihr selbst füllt, und am Ende baut ihr sie selbst. Befehle zum Entpacken, Klonen und Ordnerwechseln sind immer vollständig angegeben.

## Vorbereitung

Verwendet Git und [TruffleHog v3.99.8](https://github.com/trufflesecurity/trufflehog/releases/tag/v3.99.8) im macOS-Terminal oder in WSL. Unter Windows startet ihr `wsl` in PowerShell und führt ab dann alle Befehle in der Linux-Shell aus. Legt die entpackten Übungsdateien unter `~` in WSL ab, damit Git auch die Dateirechte des Hooks anwenden kann. Entpackt `setup.zip`, wechselt in den Ordner mit `check.txt` und führt den Test aus.

```sh
git --version
trufflehog --version
trufflehog filesystem --config=detectors.yml check.txt
```

So ist jeder Scan aufgebaut:

| Teil | Bedeutung |
| --- | --- |
| `filesystem` | Modus: Dateien und Ordner scannen. Später kommt `git` für die Git-Historie dazu. |
| `--config=detectors.yml` | Lädt die Erkennungsregeln für die Übungsdaten. |
| `check.txt` | Ziel: Datei oder Ordner, der gescannt wird. Steht immer am Ende. |

Beim ersten Scan aktualisiert sich TruffleHog gegebenenfalls selbst auf die neueste Version. Das kann einen Moment dauern und passiert nur einmal.

In einigen Missionen bearbeitet ihr Dateien. Das geht direkt im Terminal mit `nano dateiname`: Speichern mit Ctrl+O und Enter, Beenden mit Ctrl+X. VS Code funktioniert ebenfalls. TextEdit auf dem Mac ist ungeeignet, weil es Anführungszeichen automatisch umwandelt.

Jeder Treffer beginnt mit `Found unverified result`. Darunter stehen `Name` (der Detector), `File` (die Datei) und `Line` (die Zeile). Prüft, ob ihr für `check.txt` genau einen Treffer seht.

## 1. First Contact · 10 Minuten

Die HHN Campus IT prüft den Statusdienst des Campusportals. Entpackt `hhn-status.zip`, klont das Bundle und führt euren ersten Git-Scan aus. `file://.` bedeutet: das Git-Repository im aktuellen Ordner.

```sh
git clone hhn-status.bundle hhn-status
cd hhn-status
trufflehog git --config=../detectors.yml file://.
```

**Antwort:** Name des Detectors und betroffene Datei. Bonus: die Zeilennummer.

## 2. Hidden Credentials · 10 Minuten

Entpackt `hhn-webapp.zip`. Öffnet das Terminal im entpackten Ordner, in dem `detectors.yml` liegt, und scannt den ganzen Ordner `hhn-webapp`. Ergänzt das Ziel.

```sh
trufflehog filesystem --config=detectors.yml ________
```

**Antwort:** alle Dateien mit Treffern.

## 3. Ghosts of Git · 15 Minuten

Im Campus-Connector wurde ein Deploy-Credential gelöscht. Entpackt `hhn-connector.zip` und klont das Bundle. Scannt zuerst den aktuellen Stand der Ordner `config` und `src`, danach die Git-Historie. Ergänzt die Lücken.

```sh
git clone hhn-connector.bundle hhn-connector
cd hhn-connector
trufflehog __________ --config=../detectors.yml config src
trufflehog ___ --config=../detectors.yml _______
```

**Antwort:** betroffene Datei und die ersten sieben Zeichen der Commit-ID.

## 4. Eigener Detector · 15 Minuten

Die Mensakarten-App nutzt ein neues Token-Format: `hhn_mensa_` gefolgt von 20 Hex-Zeichen (0–9, a–f). Entpackt `hhn-mensakarte.zip` und scannt den Ordner.

```sh
trufflehog filesystem --config=detectors.yml hhn-mensakarte
```

Der Scan findet nichts, weil `detectors.yml` das Format nicht kennt. Öffnet `detectors.yml` mit `nano detectors.yml` und ergänzt unter dem vorhandenen Eintrag einen zweiten Detector mit gleicher Einrückung. Füllt die Lücken und scannt erneut.

```yaml
  - name: HHNMensaKarte
    keywords: [__________]
    regex:
      token: '____________________'
```

`keywords` ist ein fester Textteil, der in jedem Token vorkommt. Nur in Zeilen mit diesem Text prüft TruffleHog die Regex.

**Antwort:** Anzahl der Treffer von `HHNMensaKarte` und die Dateien.

## 5. Fehlalarme markieren · 10 Minuten

In der Stundenplan-App stehen Beispielwerte in der Doku, Dummywerte in Tests und echte Tokens im gleichen Format. Entpackt `hhn-stundenplan.zip` und scannt den Ordner.

```sh
trufflehog filesystem --config=detectors.yml hhn-stundenplan
```

Seht euch jede gemeldete Zeile in der Datei an, z. B. mit `nano hhn-stundenplan/README.md`. Hängt an harmlose Zeilen den Kommentar `trufflehog:ignore` an. In Python schreibt ihr `# trufflehog:ignore`, in Markdown `<!-- trufflehog:ignore -->`. Scannt erneut, bis nur noch echte Funde übrig sind.

Beendet nano immer mit Ctrl+X. Taucht beim Scan eine Datei mit der Endung `.save` auf (z. B. `README.md.save`), ist das eine Notfallkopie von nano. Löscht sie und scannt erneut:

```sh
rm hhn-stundenplan/README.md.save
```

**Antwort:** Trefferzahl vor dem Markieren und die echten Funde (Datei und Zeile).

## 6. Secure the Pipeline · 20 Minuten

Entpackt `hhn-pipeline.zip` und wechselt in den Ordner `hhn-pipeline`. Der Scan soll den ganzen Ordner (`.`) prüfen, die Pfade aus `scan-exclude.txt` auslassen und bei einem Finding mit einem Fehlercode enden. Die zwei fehlenden Optionen findet ihr in der Hilfe.

```sh
cd hhn-pipeline
trufflehog filesystem --help
trufflehog filesystem --config=detectors.yml _____________________________ ______ .
printf 'Exitcode: %s\n' "$?"
```

Mit dem Testwert in `sample/release.env` erwartet ihr Exitcode 183. Ersetzt den Testwert durch einen Platzhalter und wiederholt Scan und `printf`. Dann erwartet ihr 0. Tragt euren Befehl danach in `.github/workflows/scan.yml` als `run`-Schritt nach der vorbereiteten Installation ein. Trigger, `contents: read` und Checkout bleiben unverändert.

Beendet nano immer mit Ctrl+X. Taucht beim Scan eine Datei mit der Endung `.save` auf, ist das eine Notfallkopie von nano mit dem alten Inhalt. Löscht sie und scannt erneut:

```sh
rm sample/release.env.save
```

**Antwort:** die vollständige YAML-Datei und beide Exitcodes.

## 7. The HHN Campus Incident · 25 Minuten

Der Release-Dienst des Campusportals ist betroffen. Entpackt `hhn-release.zip` und klont das Bundle.

```sh
git clone hhn-release.bundle hhn-release
cd hhn-release
```

Welche Scans ihr braucht, entscheidet ihr selbst. Denkt an Mission 3. Lest danach `incident/iam-inventory.txt`.

**Incident Report:**

- Commit-ID des historischen Findings
- Alle betroffenen Dateien (aktuell und historisch)
- Credential mit der höchsten Priorität laut IAM-Inventar
- Sofortmaßnahmen

## 8. Versteckte Dateien und Sicherungen · 10 Minuten

Entpackt `hhn-campus-app.zip` und scannt den Ordner `hhn-campus-app`. Den Befehl kennt ihr aus Mission 2. Vergleicht danach mit `ls hhn-campus-app` und `ls -a hhn-campus-app`, was ihr ohne Scanner gesehen hättet.

**Antwort:** Pfad des Funds im Projektstamm sowie Pfad und Zeile des Funds in der Sicherung.

## 9. Wer steht im Commit? · 10 Minuten

Entpackt `hhn-commit-spur.zip`, klont das Bundle und führt den Git-Scan aus (wie in Mission 1). Setzt die Commit-ID aus dem Treffer in den `git show`-Befehl ein.

```sh
git clone hhn-commit-spur.bundle hhn-commit-spur
cd hhn-commit-spur
git show --no-patch _______
```

**Antwort:** Commit-ID, Autor und was der Autorname belegt.

## 10. Verification richtig lesen · 8 Minuten

Neue Optionen: `--no-verification` schaltet die Prüfung ab, ob ein gefundener Wert gültig ist. `--results` legt fest, welche Treffer angezeigt werden. Entpackt `hhn-verification.zip` und führt den Befehl zweimal aus: einmal mit `unverified`, einmal mit `verified` in der Lücke.

```sh
trufflehog filesystem --config=detectors.yml --no-verification --results=__________ hhn-verification
```

Zählt die Treffer pro Scan. Welcher begonnene Prüfversuch blieb im simulierten Prüfprotokoll technisch offen?

| Fall | Prüfung | Simuliertes Ergebnis |
| --- | --- | --- |
| V-21 | Prüfung ausgeführt | Gültigkeit vom Dienst bestätigt |
| V-22 | Prüfung ausgeführt | Dienst hat ein abgelaufenes Credential gemeldet |
| V-23 | Prüfung versucht | Zeitüberschreitung beim Dienst |
| V-24 | Prüfung übersprungen | Nur Mustererkennung im lokalen Scan |

## 11. Testpfade gezielt filtern · 12 Minuten

Im Mensa-Guthaben-Modul liegen Testdaten im Ordner `tests`. Diese sollen nicht mehr gemeldet werden. Der Ordner `integration/tests-artifacts` gehört aber weiter zum Scan.

**So funktioniert der Filter:** `--exclude-paths` liest eine Textdatei. Jede Zeile darin ist ein Suchmuster (regulärer Ausdruck). TruffleHog vergleicht es mit jedem Dateipfad, z. B. `hhn-mensa/tests/mock.env`. Passt das Muster irgendwo im Pfad, wird die Datei übersprungen. Beispiel: Das Muster `docs/` würde alle Dateien in einem Ordner `docs` ausschließen.

Entpackt `hhn-mensa-scan.zip` und arbeitet im Ordner, in dem `detectors.yml` liegt.

1. Vollscan ausführen und die Treffer zählen:
   ```sh
   trufflehog filesystem --config=detectors.yml hhn-mensa
   ```
2. Ausschlussdatei anlegen. Ergänzt das Muster:
   ```sh
   echo '________' > scan-exclude.txt
   ```
3. Scan mit Ausschlussdatei ausführen:
   ```sh
   trufflehog filesystem --config=detectors.yml --exclude-paths=scan-exclude.txt hhn-mensa
   ```

**Kontrolle:** Nach dem Filter darf kein Treffer mehr aus `tests/` kommen, `integration/tests-artifacts/receipt.env` muss aber noch da sein.

**Antwort:** Trefferzahl beim Vollscan und die Pfade, die mit Filter übrig bleiben.

## 12. Pre-Commit-Hook reparieren · 15 Minuten

Die Campus-App hat einen Pre-Commit-Hook, der vor jedem Commit nach Secrets suchen und Commits mit Fund verhindern soll. Irgendetwas stimmt mit dem Hook nicht. Entpackt `hhn-index-hook.zip`, richtet die Übungskopie ein und merkt den Testwert vor.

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

1. Versucht den Commit und beobachtet, was passiert:
   ```sh
   git commit -m "Probe mit Testwert"
   ```
2. Macht den Commit rückgängig. Die Datei bleibt dabei vorgemerkt:
   ```sh
   git reset --soft HEAD~1
   ```
3. Öffnet `hooks/pre-commit` mit `nano hooks/pre-commit`. Die Kommentare erklären jeden Schritt. Findet den Fehler und behebt ihn. Denkt an Mission 6.
4. Testet den reparierten Hook mit `git commit -m "Probe nach Reparatur"`.
5. Ändert den Wert in `probe.env` mit `nano probe.env` in `from-runtime`. Versucht den Commit zuerst **ohne** `git add`, danach mit `git add probe.env`.

**Antwort:** die Option, die im Hook fehlte, und ob der Commit nach der Änderung im Editor ohne `git add` durchging.
