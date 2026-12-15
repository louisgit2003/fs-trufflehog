-- Klarere Aufgaben: kurze Befehle, schrittweise neue Optionen, weniger Antwortfelder, konkrete Hinweise.
-- Mission 4 (eigener Detector) und Mission 5 (Fehlalarme markieren) ersetzen Triage und Supply-Chain-Log.

-- Pflichtmissionen ------------------------------------------------------------

update hhn-campus-it.missions set minutes = 10,
  objective = 'Den ersten Git-Scan ausführen und im Trefferblock Detector und Datei ablesen.',
  explanation = 'Der Git-Scan meldet einen Treffer in config/status.yml. Name zeigt den lokalen Detector HHNCampusLab aus detectors.yml. Detector Type CustomRegex ist nur der generische Typ für eigene Muster. Found unverified result heißt: Das Muster wurde erkannt, ob der Wert gültig ist, wurde nicht geprüft.'
where id = 1;

update hhn-campus-it.missions set minutes = 10,
  objective = 'Einen Ordner mit dem Filesystem-Modus scannen und alle betroffenen Dateien finden.',
  explanation = 'Der Filesystem-Scan meldet config/application.yml (Registry, Zeile 2) und logs/application.log (API, Zeile 2). Secrets stehen also nicht nur im Code, sondern auch in Logdateien. .env.example enthält nur einen Platzhalter und liefert keinen Treffer.'
where id = 2;

update hhn-campus-it.missions set minutes = 15,
  objective = 'Arbeitsstand und Git-Historie scannen und den Commit mit dem gelöschten Credential finden.',
  explanation = 'Der Filesystem-Scan des aktuellen Standes findet nichts. Der Git-Scan findet das Deploy-Credential in config/connector.yml im Commit „Added API Configuration“. Der spätere Commit „Removed Credentials“ ändert nur den aktuellen Stand. Der alte Commit bleibt in der Historie lesbar. Bei einem echten Vorfall wird das Credential deshalb widerrufen und rotiert.'
where id = 3;

update hhn-campus-it.missions set slug = 'eigener-detector', title = 'Eigener Detector', difficulty = 'Mittel', minutes = 15,
  summary = 'Die Mensakarten-App nutzt ein neues Token-Format, das der Scan noch nicht kennt.',
  objective = 'In detectors.yml einen eigenen Detector mit Keyword und Regex ergänzen und damit alle Tokens finden.',
  explanation = 'Ein Custom Detector besteht aus keywords und regex. TruffleHog prüft die Regex nur dort, wo ein Keyword vorkommt. Mit keywords: [hhn_mensa_] und der Regex hhn_mensa_[a-f0-9]{20} findet HHNMensaKarte drei Tokens: config/kasse.env, src/aufladen.py und logs/kasse.log. Eine zu lockere Regex wie hhn_mensa_\w+ meldet zusätzlich das Beispiel in der README. Genaue Muster vermeiden Fehlalarme.'
where id = 4;

update hhn-campus-it.missions set slug = 'fehlalarme', title = 'Fehlalarme markieren', difficulty = 'Mittel', minutes = 10,
  summary = 'In der Stundenplan-App stehen Beispielwerte, Testdaten und echte Tokens im gleichen Format.',
  objective = 'Harmlose Treffer mit trufflehog:ignore markieren, sodass nur die echten Funde übrig bleiben.',
  explanation = 'Der Scan meldet fünf Treffer. Das Beispiel in README.md, der Beispielaufruf in docs/schnittstelle.md und der Dummywert in tests/test_login.py, Zeile 3, sind harmlos. Echt sind config/stundenplan.env, Zeile 2, und das vergessene Staging-Token in tests/test_login.py, Zeile 5. Ein Kommentar mit trufflehog:ignore blendet genau eine Zeile aus. Ganze Ordner auszuschließen hätte hier das echte Token im Testordner versteckt.'
where id = 5;

update hhn-campus-it.missions set minutes = 20,
  objective = 'Den Scan-Befehl für die Pipeline selbst zusammenbauen: Ausschlussdatei und Fehlercode bei Findings.',
  explanation = 'Ein passender Befehl ist trufflehog filesystem --config=detectors.yml --exclude-paths=scan-exclude.txt --fail . Mit --fail endet der Scan bei einem Finding mit Exitcode 183, dadurch schlägt der Job fehl. Mit Platzhalter liefert derselbe Scan Exitcode 0. scan-exclude.txt schließt den Ordner .git aus. Die Plattform prüft die YAML-Struktur, ohne sie auszuführen.'
where id = 6;

update hhn-campus-it.missions set minutes = 25,
  objective = 'Selbst entscheiden, welche Scans nötig sind, und einen kurzen Incident Report abgeben.'
where id = 7;

update hhn-campus-it.challenges set rules = '{
  "detector":{"kind":"text","accept":["hhncampuslab","hhn campus lab"]},
  "file":{"kind":"text","accept":["config/status.yml","./config/status.yml"]}
}'::jsonb where mission_id = 1;

update hhn-campus-it.challenges set rules = rules - 'detector' - 'assessment' where mission_id = 2;
update hhn-campus-it.challenges set rules = rules - 'reason' where mission_id = 3;
update hhn-campus-it.challenges set rules = '{
  "count":{"kind":"text","accept":["3"]},
  "files":{"kind":"set","accept":["config/kasse.env","logs/kasse.log","src/aufladen.py"]}
}'::jsonb where mission_id = 4;
update hhn-campus-it.challenges set rules = '{
  "fullCount":{"kind":"text","accept":["5"]},
  "realFindings":{"kind":"set","accept":["config/stundenplan.env:2","tests/test_login.py:5"]}
}'::jsonb where mission_id = 5;
update hhn-campus-it.challenges set rules = rules - 'repository' - 'credentials' - 'prevention' where mission_id = 7;

-- Vertiefungen ----------------------------------------------------------------

update hhn-campus-it.missions set slug = 'versteckte-dateien', title = 'Versteckte Dateien und Sicherungen',
  summary = 'In der Campus-App liegen Secrets in einer versteckten Datei und in einer alten Sicherung.',
  objective = 'Mit einem Filesystem-Scan Funde finden, die man beim Durchklicken übersieht.',
  explanation = 'Der Scan findet .env (Zeile 2) im Projektstamm und backup/alt.conf (Zeile 3) in der Sicherung. Dateien mit Punkt am Anfang zeigt ls ohne -a nicht an, der Scanner liest sie trotzdem. Alte Sicherungen gehören ebenso zum Scan wie der aktuelle Code.'
where id = 8;

update hhn-campus-it.missions set
  summary = 'Finde heraus, wer beim historischen Deploy-Fund der Campus-App als Autor eingetragen ist, und was das belegt.',
  objective = 'Den Fund-Commit mit git show untersuchen und einordnen, was Git-Metadaten belegen.',
  explanation = 'Der Git-Scan verweist auf Commit 41ec99a und config/archive.env. git show --no-patch 41ec99a nennt Lea Beispiel als Autorin. Das ist nur ein in Git gespeicherter Name, den jeder frei setzen kann. Ob jemand das Credential benutzt hat, muss die Campus IT über Zugriffsprotokolle des Dienstes klären.'
where id = 9;

update hhn-campus-it.missions set
  objective = 'Mit --no-verification und --results zwei Scans vergleichen und ein Prüfprotokoll lesen.',
  explanation = 'Mit --results=unverified erscheinen zwei Treffer, mit --results=verified keiner. Weil --no-verification die Prüfung abschaltet, kann es gar keine verified-Treffer geben. Über die Gültigkeit sagt das nichts. Im Prüfprotokoll ist V-23 nach einer Zeitüberschreitung offen und muss wiederholt werden.'
where id = 10;

update hhn-campus-it.missions set
  objective = 'Mit --exclude-paths und einem regulären Ausdruck den Ordner tests aus dem Scan nehmen.',
  explanation = 'Der Vollscan liefert vier Treffer. Mit tests/ oder genauer (^|/)tests/ in scan-exclude.txt fallen tests/mock.env und tests/snapshots/mock.env weg. src/payment.env und integration/tests-artifacts/receipt.env bleiben. Ausgeschlossene Ordner gelten damit nicht als geprüft.'
where id = 11;

update hhn-campus-it.missions set
  objective = 'Beobachten, welche Dateifassung ein Pre-Commit-Hook prüft.'
where id = 12;

update hhn-campus-it.challenges set rules = rules - 'rootType' - 'rootLine' - 'backupType' - 'detector' - 'verifiedMeaning'
where mission_id = 8;
update hhn-campus-it.challenges set rules = jsonb_set(rules - 'committer' - 'authorTime' - 'firstAction', '{author,accept}',
  '["lea beispiel","lea beispiel <lea@campus-it.hhn.example>"]'::jsonb) where mission_id = 9;
update hhn-campus-it.challenges set rules = rules - 'verifiedMeaning' where mission_id = 10;
update hhn-campus-it.challenges set rules = rules - 'filteredCount' - 'filterCaveat' where mission_id = 11;
update hhn-campus-it.challenges set rules = rules - 'hookSource' where mission_id = 12;

-- Hinweise: Stufe 1 nennt den nächsten Schritt, Stufe 2 den Befehl oder die Stelle
-- in der Ausgabe, Stufe 3 die Lösung.

update hhn-campus-it.hints h set body = v.body from (values
  (1,1,'Klone zuerst das Bundle (Befehl unter Übungsdaten) und wechsle mit cd hhn-status in den Ordner. Erst dort funktioniert der Git-Scan.'),
  (1,2,'Im Treffer steht hinter Name der Detector und hinter File die Datei. Detector Type CustomRegex ist nicht gemeint.'),
  (1,3,'Detector: HHNCampusLab. Datei: config/status.yml.'),
  (2,1,'Scanne den ganzen Ordner hhn-webapp, nicht einzelne Dateien. Starte im Ordner, in dem detectors.yml liegt.'),
  (2,2,'Der Befehl lautet trufflehog filesystem --config=detectors.yml hhn-webapp. Jeder Block mit Found unverified result ist ein Treffer. Die Datei steht hinter File.'),
  (2,3,'Es gibt zwei Treffer: config/application.yml und logs/application.log. .env.example enthält nur einen Platzhalter.'),
  (3,1,'Der Filesystem-Scan findet im aktuellen Stand nichts. Das Credential wurde gelöscht. Scanne deshalb die Git-Historie.'),
  (3,2,'Im Ordner hhn-connector: trufflehog git --config=../detectors.yml file://. Commit-ID und Datei stehen im Trefferblock hinter Commit und File.'),
  (3,3,'Datei: config/connector.yml. Commit: die ersten sieben Zeichen hinter Commit im Treffer. git log --oneline zeigt dazu den Commit „Added API Configuration“.'),
  (4,1,'Öffne detectors.yml in einem Editor. Kopiere den Block von HHNCampusLab (ab - name) und füge ihn darunter noch einmal ein. Ändere dann Name, Keyword und Regex.'),
  (4,2,'Das Keyword ist der feste Anfang jedes Tokens: hhn_mensa_. In der Regex bedeutet [a-f0-9]{20} genau 20 Zeichen aus 0–9 und a–f. Achte auf gleiche Einrückung wie beim ersten Block.'),
  (4,3,'Neuer Block: - name: HHNMensaKarte, keywords: [hhn_mensa_], regex: token: ''hhn_mensa_[a-f0-9]{20}''. Danach: 3 Treffer in config/kasse.env, logs/kasse.log und src/aufladen.py.'),
  (5,1,'Scanne zuerst ohne Änderungen und zähle die Treffer. Lies dann jede gemeldete Zeile in der Datei: Ist das ein Beispiel oder ein Dummywert, oder ein echtes Token?'),
  (5,2,'Hänge an jede harmlose Zeile den Kommentar trufflehog:ignore an. In Python: # trufflehog:ignore, in Markdown: <!-- trufflehog:ignore -->. Scanne danach erneut.'),
  (5,3,'5 Treffer vorher. Harmlos: README.md, docs/schnittstelle.md, tests/test_login.py Zeile 3. Echt: config/stundenplan.env Zeile 2 und tests/test_login.py Zeile 5 (vergessenes Staging-Token).'),
  (6,1,'Starte mit dem Grundbefehl: trufflehog filesystem --config=detectors.yml . Es fehlen zwei Optionen. Suche in trufflehog filesystem --help nach „exclude“ und nach „183“.'),
  (6,2,'Die Optionen heißen --exclude-paths=scan-exclude.txt und --fail. Teste den Befehl im Ordner hhn-pipeline und lies danach den Exitcode mit dem printf-Befehl aus.'),
  (6,3,'Füge nach dem Installationsschritt ein: - name: Scan, darunter run: trufflehog filesystem --config=detectors.yml --exclude-paths=scan-exclude.txt --fail . (Einrückung wie beim Schritt darüber).'),
  (7,1,'Du brauchst zwei Scans wie in Mission 3: einen Filesystem-Scan für den aktuellen Stand und einen Git-Scan für die Historie.'),
  (7,2,'Im Ordner hhn-release: trufflehog filesystem --config=../detectors.yml config src und trufflehog git --config=../detectors.yml file://. Danach incident/iam-inventory.txt lesen.'),
  (7,3,'Dateien: config/runtime.env und config/legacy-release.env. Commit: der Git-Treffer zu legacy-release.env. Höchste Priorität: Deploy (Produktionsrechte). Sofort: eingrenzen, widerrufen, Logs prüfen.'),
  (8,1,'Mit ls siehst du die Datei .env nicht, weil sie mit einem Punkt beginnt. Der Scanner findet sie trotzdem. Scanne den Ordner hhn-campus-app.'),
  (8,2,'Befehl: trufflehog filesystem --config=detectors.yml hhn-campus-app. Du bekommst zwei Treffer. Pfad und Zeile stehen hinter File und Line.'),
  (8,3,'Projektstamm: .env. Sicherung: backup/alt.conf, Zeile 3.'),
  (9,1,'Führe im geklonten Ordner den Git-Scan aus und kopiere die Commit-ID aus dem Treffer.'),
  (9,2,'Setze die Commit-ID ein: git show --no-patch 41ec99a. Der Autor steht hinter Author.'),
  (9,3,'Autor ist Lea Beispiel. Git speichert diesen Namen nur. Er beweist nicht, wer das Credential später benutzt hat.'),
  (10,1,'Führe den Befehl zweimal aus, einmal mit --results=unverified und einmal mit --results=verified. Zähle jeweils die Blöcke mit Found.'),
  (10,2,'--no-verification schaltet die Prüfung ab. Deshalb kann der zweite Scan keine verified-Treffer liefern.'),
  (10,3,'2 Treffer mit unverified, 0 mit verified. Im Protokoll ist V-23 offen (Zeitüberschreitung).'),
  (11,1,'Lege im Paketordner die Textdatei scan-exclude.txt an. Jede Zeile darin ist ein regulärer Ausdruck für Pfade, die nicht gescannt werden.'),
  (11,2,'Das Muster muss tests als ganzen Ordnernamen treffen, nicht tests-artifacts. Ein Schrägstrich direkt nach tests hilft.'),
  (11,3,'Inhalt von scan-exclude.txt: tests/ (genauer: (^|/)tests/). Ohne Schrägstrich würde auch tests-artifacts ausgeschlossen. Danach bleiben src/payment.env und integration/tests-artifacts/receipt.env übrig.'),
  (12,1,'git status zeigt vor jedem Versuch, was für den Commit vorgemerkt ist.'),
  (12,2,'Der Hook liest die vorgemerkte Fassung aus dem Git-Index, nicht die Datei im Editor.'),
  (12,3,'Versuch 1: blockiert. Versuch 2 (ohne git add): blockiert. Versuch 3 (nach git add): Commit erstellt.')
) as v(mission_id, level, body)
where h.mission_id = v.mission_id and h.level = v.level;
