
insert into hhn-campus-it.missions values
(1,'first-contact','First Contact','Ein öffentliches Statusprojekt ist der erste Hinweis auf geleakte Zugangsdaten.','Einfach',10,'Einen Git-Scan ausführen und Detector, Credential-Typ und Verification-Status einordnen.','Der Custom Detector NexoraLab erkennt im Statusprojekt ein synthetisches API-Credential. Beim deaktivierten Verifikationsschritt weist das Finding den Status unverified aus. Ein Fund belegt das Muster im Repository. Ob ein Credential tatsächlich gültig ist, müsste getrennt geprüft werden.'),
(2,'hidden-credentials','Hidden Credentials','In der internen Webapp stehen Test-Credentials zwischen Konfiguration und Laufzeitdaten.','Einfach',15,'Einen Filesystem-Scan ausführen und betroffene Pfade identifizieren.','NexoraLab findet ein Registry-Credential in config/application.yml und ein API-Credential in logs/application.log. Der Platzhalter in .env.example entspricht keinem Testmuster. Logs verdienen dieselbe Aufmerksamkeit wie Konfigurationsdateien.'),
(3,'ghosts-of-git','Ghosts of Git','Ein Deploy-Credential wurde gelöscht. Die Historie kann es weiterhin enthalten.','Mittel',15,'Das Finding einem historischen Commit zuordnen und die verbleibende Exposition erklären.','Der Commit Added API Configuration führt das Deploy-Credential ein. Removed Credentials ändert nur den aktuellen Stand. Ein neues Secret muss ausgestellt und das alte widerrufen werden. Eine Bereinigung der Historie kann Kopien außerhalb des Repositories nicht zurückholen.'),
(4,'verified-or-not','Verified or Not?','Das SOC braucht eine Triage für Findings mit unterschiedlichen Berechtigungen und Umgebungen.','Mittel',15,'Nach Umgebung, Berechtigungen und plausibler Auswirkung priorisieren.','A und B sind Produktionsrisiken und dürfen ihre Reihenfolge tauschen. A erlaubt Änderungen an Release-Artefakten. B hat potenziell direkte Auswirkungen auf Produktions-Deployments und verlangt schnelle Prüfung. C ist auf lesendes Staging begrenzt. D hat im Inventar keinen produktiven Zugriff.'),
(5,'supply-chain','Supply Chain Compromised','Fiktive Telemetrie zeigt, wie aus einer Abhängigkeitsänderung ein Sicherheitsvorfall wurde.','Mittel',15,'Eine Supply-Chain-Timeline rekonstruieren und geeignete Eindämmung wählen.','Nach dem Dependency-Update folgt die Installation. Ein unerwarteter Lifecycle-Prozess geht dem Credential-Scan voraus. Eine beobachtete Netzwerkverbindung belegt allein keinen Datentransfer. Isoliere den Runner, sichere die Beweise und rotiere potenziell betroffene Credentials.'),
(6,'secure-pipeline','Secure the Pipeline','Die Build-Pipeline benötigt einen Secret-Scan, der bei einem Finding zuverlässig stoppt.','Fortgeschritten',15,'Einen GitHub-Actions-Workflow mit reproduzierbarer und restriktiver Scan-Konfiguration erweitern.','Der Workflow läuft bei Push und Pull Request mit lesenden Repository-Rechten. Das gepinnte Container-Image scannt die Übungsdatei mit deaktivierter Verification. --fail liefert bei einem Finding Exitcode 183, der den Job fehlschlagen lässt. Die Plattform prüft die Struktur ohne Ausführung.'),
(7,'hhn-campus-it-incident','The Nexora Incident','Kombiniere zwei Scans mit dem IAM-Inventar und übergib deinen Incident Report.','Fortgeschritten',25,'Credential-Funde korrelieren, priorisieren und Sofortmaßnahmen sowie Prävention auswählen.','Das aktuelle API-Credential ist auf lesendes Staging beschränkt. Das gelöschte Deploy-Credential in der Git-Historie hat Produktionsrechte und höchste Priorität. Die Logs geben Hinweise auf einen Deployment-Versuch. Anhand der vorhandenen Beweise bleibt offen, ob er erfolgreich war.');

insert into hhn-campus-it.challenges(mission_id,rules,bonus_rules) values
(1,'{"detector":{"kind":"text","accept":["nexoralab","hhn-campus-it lab"]},"verification":{"kind":"text","accept":["unverified","nicht verifiziert","false","nicht überprüft"]},"credential":{"kind":"text","accept":["api","api-token","api token","api credential"]}}','{"line":{"kind":"text","accept":["4","zeile 4","line 4"]}}'),
(2,'{"files":{"kind":"set","accept":["config/application.yml","logs/application.log"]},"detector":{"kind":"text","accept":["nexoralab","hhn-campus-it lab"]}}',null),
(3,'{"file":{"kind":"text","accept":["config/connector.yml","./config/connector.yml"]},"commit":{"kind":"commit","accept":"ff1de29ae2f9d1c49f6d47df139b40afd3b6e2dc"},"reason":{"kind":"text","accept":["git-history"]}}',null),
(4,'{"order":{"kind":"order","accept":[["a","b","c","d"],["b","a","c","d"]]},"reason":{"kind":"text","accept":["scope"]}}',null),
(5,'{"timeline":{"kind":"order","accept":[["update","install","process","scan","network","alert"]]},"vector":{"kind":"text","accept":["dependency"]},"containment":{"kind":"set","accept":["isolate","rotate"]}}',null),
(6,'{"workflow":{"kind":"server","accept":null}}',null),
(7,'{"repository":{"kind":"text","accept":["hhn-campus-it-release","hhn-campus-it release service","hhn-campus-it release"]},"credentials":{"kind":"set","accept":["api","deploy"]},"files":{"kind":"set","accept":["config/legacy-release.env","config/runtime.env"]},"commit":{"kind":"commit","accept":"bd0d59fde95314eadd45faef247389964a4b1e6b"},"priority":{"kind":"text","accept":["deploy"]},"immediate":{"kind":"set","accept":["contain","revoke","review"]},"prevention":{"kind":"set","accept":["ci","least","store"]}}',null);

insert into hhn-campus-it.hints values
(1,1,'Ein Git-Finding enthält Metadaten über die Stelle im Repository und über die Erkennung.'),
(1,2,'Verwende die JSON-Ausgabe und suche die Felder DetectorName, ExtraData.name, Verified und Raw. Übermittle niemals den Wert aus Raw.'),
(1,3,'Der projektspezifische Detector steht in detectors.yml. Der Reiter „Übungsdaten“ zeigt die Scan-Option --no-verification. Der Name des gefundenen Konfigurationsfelds gibt den Typ an.'),
(2,1,'Sensible Werte können auch in Laufzeitprotokollen stehen.'),
(2,2,'Scanne den Ordner hhn-campus-it-webapp mit dem benachbarten detectors.yml. Lies SourceMetadata.Data.Filesystem.file und ExtraData.name.'),
(2,3,'Vergleiche den YAML-Eintrag im Ordner config mit der Warnzeile im Ordner logs. Der Beispiel-Platzhalter in .env.example wird nicht erkannt.'),
(3,1,'Der aktuelle Dateistand und die Commit-Historie können verschiedene Befunde liefern.'),
(3,2,'Ein Git-Bundle enthält die Commits. Klone es, wechsle in das geklonte Repository und verwende den History-Scan.'),
(3,3,'Lies Datei und Commit aus SourceMetadata.Data.Git. git show <Commit> zeigt den Patch, der das Credential eingeführt hat.'),
(4,1,'Achte zuerst auf Umgebung und Rechte. Der Verification-Status ist zusätzlicher Kontext.'),
(4,2,'Potenzielle Manipulation in Produktion wiegt schwerer als Leserechte in einem begrenzten Staging-System.'),
(4,3,'Behandle A und B als Produktionsrisiken. C hat begrenzte Leserechte. Für D ist keine produktive Berechtigung belegt.'),
(5,1,'Ordne die Ereignisse anhand der Zeitstempel im Log.'),
(5,2,'Unterscheide Auslöser, beobachteten Prozess und spätere Reaktion des SOC.'),
(5,3,'Die Installation der geänderten Abhängigkeit erklärt den Start des Lifecycle-Prozesses. Die Eindämmung betrifft den Runner und die möglicherweise exponierten Zugangsdaten.'),
(6,1,'Der Job muss das Repository auschecken und der Scan muss bei einem Finding einen Fehlercode liefern.'),
(6,2,'Behalte die beiden Trigger und lesende Berechtigungen bei. Ergänze einen Run-Schritt direkt nach Checkout.'),
(6,3,'Übernimm den bereitgestellten Containerbefehl in einen run-Schritt. Verwende weder continue-on-error noch eine Shell-Umleitung, die den Exitcode verschluckt.'),
(7,1,'Kombiniere den aktuellen Dateistand, frühere Commits und das fiktive IAM-Inventar.'),
(7,2,'Der Filesystem-Scan ergibt ein Staging-Finding. Der Git-Scan ergänzt einen älteren Pfad mit einem Credential für Produktionsrechte.'),
(7,3,'Gib den Commit an, der das historische Deploy-Credential einführt. Priorisiere den Zugriff auf Produktion. Begrenze den betroffenen Release-Pfad, widerrufe die Credentials und überprüfe die Audit-Logs.');

