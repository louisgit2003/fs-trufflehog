
import incidentEvidence from '../../../exercises/mission-05/incident.log?raw'

const flags = '--no-verification --results=unverified --no-update --json --fail-on-scan-errors'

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
    briefing: 'Der Runner hat nach einer Änderung des Dependency-Baums ungewöhnliche Prozesse registriert. Rekonstruiere den Ablauf anhand der simulierten Logs und entscheide, wie die HHN Campus IT reagieren sollte. Die Übung ist von der npm-Kampagne Shai-Hulud inspiriert.',
    directions: 'Das Protokoll ist fiktiv. Für diese Auswertung benötigst du nur die Zeitstempel und die beobachteten Ereignisse.',
    downloads: [{ file: 'incident.log', label: 'Incident-Log herunterladen' }],
  },
  6: {
    briefing: 'Ergänze die Datei .github/workflows/scan.yml. Behalte Checkout, die beiden Trigger und Leserechte bei. Ergänze einen einzelnen Run-Schritt, der bei einem Finding den Job stoppt.',
    directions: 'Entpacke das ZIP und ergänze die Workflow-Datei. Der Scan prüft den Arbeitsbaum und schließt die Git-Metadaten aus. Teste zunächst mit dem synthetischen Finding und danach mit node validate.mjs --clean, nachdem du den Testwert aus sample/release.env entfernt hast. Reiche die vollständige YAML-Datei zur Strukturprüfung ein.',
    downloads: [{ file: 'hhn-pipeline.zip', label: 'Pipeline-Starter herunterladen' }],
    commands: [
      { label: 'Run-Schritt für GitHub Actions', value: 'docker run --rm --network none -v "$PWD:/work:ro" trufflesecurity/trufflehog:3.99.8 filesystem --config=/work/detectors.yml --exclude-paths=/work/scan-exclude.txt --no-verification --results=unverified --no-update --fail-on-scan-errors --fail /work' },
      { label: 'Lokaler Test mit TruffleHog auf dem PATH', value: 'cd hhn-pipeline\nnode validate.mjs' },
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

