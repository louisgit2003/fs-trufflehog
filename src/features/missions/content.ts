
import incidentEvidence from '../../../exercises/mission-05/incident.log?raw'
import verificationReport from '../../../exercises/extra-verification/pruefprotokoll.csv?raw'

const flags = '--no-verification --results=unverified --no-update --fail-on-scan-errors'
const scanVerification = 'trufflehog filesystem --config=detectors.yml ' + flags + ' hhn-verification'
const scanMensa = 'trufflehog filesystem --config=detectors.yml ' + flags
const pipelineScan = 'trufflehog filesystem --config=detectors.yml --exclude-paths=scan-exclude.txt --no-verification --results=unverified --no-update --fail-on-scan-errors --fail .'

type Download = { file: string; label: string }
type Resource = { briefing: string; directions: string; downloads: Download[]; commands?: { label: string; value: string }[] }

export const missionResources: Record<number, Resource> = {
  1: {
    briefing: 'Die HHN Campus IT hat eine Trainingskopie des Statusdienstes für das Campusportal gesichert. Ermittle, welches Credential-Muster TruffleHog im ersten Commit erkennt.',
    directions: 'Entpacke das ZIP und öffne ein Terminal darin. Klone das mitgelieferte Git-Bundle. Es enthält das Statusprojekt mit seiner vollständigen Historie.',
    downloads: [{ file: 'hhn-status.zip', label: 'Statusprojekt herunterladen' }],
    commands: [{ label: 'Repository klonen', value: 'git clone hhn-status.bundle hhn-status\ncd hhn-status' },
      { label: 'Git-Scan', value: 'trufflehog git --config=../detectors.yml ' + flags + ' file://.' }],
  },
  2: {
    briefing: 'Der Quellcode des Campusportals liegt zur Untersuchung bereit. Führe einen Filesystem-Scan aus. Melde alle betroffenen Dateien und den Namen des Custom Detectors.',
    directions: 'Entpacke das ZIP und führe den Befehl im entpackten Verzeichnis aus. Vergleiche die Pfade relativ zu hhn-webapp. Die Anwendung selbst muss nicht gestartet werden.',
    downloads: [{ file: 'hhn-webapp.zip', label: 'Webapp-Quellcode herunterladen' }],
    commands: [{ label: 'Filesystem-Scan', value: 'trufflehog filesystem --config=detectors.yml ' + flags + ' hhn-webapp' }],
  },
  3: {
    briefing: 'Der Connector des Campusportals ist im aktuellen Stand bereinigt. Finde den ursprünglichen Commit, der das Deploy-Credential hinzugefügt hat. Gib den Pfad und mindestens die ersten sieben Zeichen der Commit-ID an.',
    directions: 'Entpacke das ZIP und klone das Bundle. Vergleiche den Arbeitsstand mit der Git-Historie.',
    downloads: [{ file: 'hhn-connector.zip', label: 'Connector mit Git-Historie herunterladen' }],
    commands: [{ label: 'Repository klonen', value: 'git clone hhn-connector.bundle hhn-connector\ncd hhn-connector' },
      { label: 'Aktuellen Stand vergleichen', value: 'trufflehog filesystem --config=../detectors.yml ' + flags + ' config src' },
      { label: 'Git-History-Scan', value: 'trufflehog git --config=../detectors.yml ' + flags + ' file://.' }],
  },
  4: {
    briefing: 'Die HHN Campus IT hat vier simulierte Findings mit IAM-Informationen angereichert. Sortiere sie von höchster zu niedrigster Priorität und wähle die Begründung.',
    directions: 'Die Verification-Angaben sind simuliert. Die CSV-Datei enthält dieselben Informationen wie die Tabelle in der Mission.',
    downloads: [{ file: 'findings.csv', label: 'Triage-Tabelle als CSV' }],
  },
  5: {
    briefing: 'Der Build-Runner des Campusportals hat nach einer Änderung des Dependency-Baums ungewöhnliche Prozesse registriert. Rekonstruiere den Ablauf anhand der simulierten Logs und entscheide, wie die HHN Campus IT reagieren sollte. Die Übung ist von der npm-Kampagne Shai-Hulud inspiriert.',
    directions: 'Das Protokoll ist fiktiv. Für diese Auswertung benötigst du nur die Zeitstempel und die beobachteten Ereignisse.',
    downloads: [{ file: 'incident.log', label: 'Incident-Log herunterladen' }],
  },
  6: {
    briefing: 'Sichere die Release-Pipeline des Campusportals. Ergänze in .github/workflows/scan.yml einen einzelnen Run-Schritt, der bei einem Finding den Job stoppt. Behalte Checkout, die beiden Trigger und Leserechte bei.',
    directions: 'Entpacke das ZIP und ergänze .github/workflows/scan.yml um den nativen Scan. Behalte Checkout, Leserechte und den vorbereiteten Installationsschritt für den Ubuntu-Runner bei. Führe den Scan im Projektordner zunächst mit dem Testwert und danach mit einem Platzhalter in sample/release.env aus. Lies den Exitcode direkt nach jedem Scan ab. Reiche die vollständige YAML-Datei zur Strukturprüfung ein.',
    downloads: [{ file: 'hhn-pipeline.zip', label: 'Pipeline-Starter herunterladen' }],
    commands: [
      { label: 'Scan-Befehl für den run-Schritt', value: pipelineScan },
      { label: 'Lokaler Test und Exitcode', value: 'cd hhn-pipeline\n' + pipelineScan + '\nprintf "Exitcode: %s\\n" "$?"' },
    ],
  },
  7: {
    briefing: 'Der Release-Dienst des Campusportals ist betroffen. Ermittle mit beiden Scans den aktuellen und den historischen Fund. Nutze incident/iam-inventory.txt und incident/timeline.log, um Priorität und Maßnahmen für deinen Incident Report abzuleiten.',
    directions: 'Das Git-Bundle enthält Projekt, Konfiguration, Historie, Logs und eine fehlerhafte Release-Pipeline. Gib nur Credential-Typen, Pfade und Commit-ID im Report an.',
    downloads: [{ file: 'hhn-release.zip', label: 'Incident-Paket herunterladen' }],
    commands: [{ label: 'Incident-Repository klonen', value: 'git clone hhn-release.bundle hhn-release\ncd hhn-release' },
      { label: 'Filesystem-Scan', value: 'trufflehog filesystem --config=../detectors.yml ' + flags + ' config src incident .github README.md' },
      { label: 'Git-History-Scan', value: 'trufflehog git --config=../detectors.yml ' + flags + ' file://.' }],
  },
  8: {
    briefing: 'Die HHN Campus IT hat eine Kopie der Campus-App samt alter Sicherung erhalten. Ordne beide JSON-Findings den richtigen Dateien, Typen und Zeilen zu. Melde den lokalen Detector und interpretiere den Verification-Status.',
    directions: 'Entpacke das JSON-Paket und führe den Scan aus dem Paketordner aus. Gib Pfade relativ zu hhn-campus-app an. Die Credential-Typen ergeben sich aus dem Kontext der betroffenen Zeilen. Übernimm nur die Metadaten.',
    downloads: [{ file: 'hhn-json-belege.zip', label: 'Campus-App für den JSON-Scan' }],
    commands: [{ label: 'Filesystem-Scan mit JSON-Ausgabe', value: 'trufflehog filesystem --config=detectors.yml ' + flags + ' --json hhn-campus-app' }],
  },
  9: {
    briefing: 'Die HHN Campus IT untersucht einen historischen Deploy-Fund in der Campus-App. Ermittle den Commit, den Autor, den Committer und den Autorzeitpunkt. Entscheide, was diese Metadaten für die Untersuchung belegen und welche Sofortmaßnahme folgt.',
    directions: 'Klone das lokale Bundle und ermittle den Commit im TruffleHog-Ergebnis. Ersetze FUND-COMMIT im Git-Befehl durch die gefundene Commit-ID. Die drei Zeilen sind wie die Formularfelder beschriftet. Übertrage jeweils den Wert hinter der Beschriftung.',
    downloads: [{ file: 'hhn-commit-spur.zip', label: 'Campus-App mit Commit-Historie' }],
    commands: [
      { label: 'Repository klonen', value: 'git clone hhn-commit-spur.bundle hhn-commit-spur\ncd hhn-commit-spur' },
      { label: 'Git-Scan', value: 'trufflehog git --config=../detectors.yml ' + flags + ' file://.' },
      { label: 'Commit-Metadaten auslesen', value: 'git show --no-patch --format="Autor (Name): %an%nCommitter (Name): %cn%nAutorzeitpunkt (ISO-Format): %aI" FUND-COMMIT' },
    ],
  },
  10: {
    briefing: 'Die HHN Campus IT vergleicht zwei lokale Scanfilter und ein simuliertes Verifikationsprotokoll. Zähle die Treffer pro Filter und entscheide anhand der Tabelle, welcher dokumentierte Verifikationsversuch wiederholt werden sollte.',
    directions: 'Entpacke das Verification-Paket und führe beide Befehle im Paketordner aus. Beide Scans überspringen die Verifikation. Die simulierten Prüfergebnisse stehen im Aufgabentab.',
    downloads: [{ file: 'hhn-verification.zip', label: 'Verification-Übungspaket' }],
    commands: [
      { label: 'Scanausgabe für unverified', value: scanVerification },
      { label: 'Scanausgabe für verified', value: scanVerification.replace('--results=unverified', '--results=verified') },
    ],
  },
  11: {
    briefing: 'Die HHN Campus IT prüft das fiktive Mensa-Guthaben-Modul. Erhebe zuerst alle Findings. Filtere anschließend nur den Ordner tests aus, einschließlich seiner Unterordner. Das anders benannte Integrationsverzeichnis tests-artifacts gehört weiter zum Scan.',
    directions: 'Entpacke das Archiv und arbeite im Paketordner. Erstelle vor dem zweiten Scan die Textdatei scan-exclude.txt mit einem regulären Ausdruck für den Ordner tests. Melde beide Trefferzahlen und die verbleibenden Pfade relativ zu hhn-mensa.',
    downloads: [{ file: 'hhn-mensa-scan.zip', label: 'Quellcode des Mensa-Guthaben-Moduls' }],
    commands: [
      { label: 'Vollständiger Filesystem-Scan', value: scanMensa + ' hhn-mensa' },
      { label: 'Scan mit Pfadfilter', value: scanMensa + ' --exclude-paths=scan-exclude.txt hhn-mensa' },
    ],
  },
  12: {
    briefing: 'Die HHN Campus IT testet einen lokalen Schutz für Commits der Campus-App. Beobachte, ob der vorbereitete Hook einen Testwert im Index blockiert, ob eine bloße Änderung im Arbeitsbaum reicht und was nach erneutem Vormerken passiert.',
    directions: 'Arbeite im macOS-Terminal oder in der WSL-Shell im lokalen Übungsrepository. Der vorbereitete Bash-Hook verwendet Git und TruffleHog. Führe die erste Probe mit dem vorgemerkten Testwert aus. Ersetze danach den Wert in probe.env im Editor durch einen Platzhalter, ohne erneut git add auszuführen. Wiederhole den Commit-Versuch. Merke die bereinigte Datei anschließend vor und versuche den Commit erneut.',
    downloads: [{ file: 'hhn-index-hook.zip', label: 'Campus-App mit Pre-Commit-Hook' }],
    commands: [
      { label: 'Übungskopie einrichten', value: 'git clone hhn-index-hook.bundle hhn-index-hook\ncd hhn-index-hook\ngit config user.name "HHN Übung"\ngit config user.email "workshop@campus-it.hhn.example"\ngit config commit.gpgSign false\ngit config core.hooksPath hooks\nchmod +x hooks/pre-commit' },
      { label: 'Testwert vormerken und ersten Commit versuchen', value: 'cp ../testwert.env probe.env\ngit add probe.env\ngit commit -m "Probe für Campus-App"' },
      { label: 'Nach dem Editieren zunächst ohne git add prüfen', value: 'git commit -m "Arbeitsbaumprobe"' },
      { label: 'Bereinigten Inhalt vormerken und prüfen', value: 'git add probe.env\ngit commit -m "Bereinigter Campus-App-Stand"' },
    ],
  },
}

export const findings = [
  { id: 'c', label: 'C · API', path: 'logs/preview.log', verification: 'Verified', access: 'Nur lesend', environment: 'Staging', impact: 'Vorschaudaten lesbar' },
  { id: 'a', label: 'A · Registry', path: 'release/registry.env', verification: 'Verified', access: 'Publizieren und Löschen', environment: 'Produktion', impact: 'Release-Artefakte austauschbar' },
  { id: 'd', label: 'D · API', path: 'fixtures/sample.txt', verification: 'Unverified', access: 'Kein produktiver Zugriff belegt', environment: 'Lokales Labor', impact: 'Kein Produktionszugriff belegt' },
  { id: 'b', label: 'B · Deploy', path: 'config/deploy.yml', verification: 'Unverified', access: 'Deployments laut IAM', environment: 'Produktion', impact: 'Rollout manipulierbar' },
]

export const timeline = [
  { id: 'scan', label: 'Credential-Scan beobachtet' },
  { id: 'install', label: 'Paketinstallation gestartet' },
  { id: 'alert', label: 'Security-Alert ausgelöst' },
  { id: 'process', label: 'Unerwarteter Lifecycle-Prozess beobachtet' },
  { id: 'update', label: 'Abhängigkeit aktualisiert' },
  { id: 'network', label: 'Unerwartete Netzwerkverbindung' },
]

export const incidentLog = incidentEvidence.trim().split(/\r?\n/).slice(1)

export const verificationCases = verificationReport.trim().split(/\r?\n/).slice(1).map((line) => line.split(';'))

