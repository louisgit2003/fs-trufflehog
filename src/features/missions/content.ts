
const flags = '--no-verification --results=unverified --no-update --json --fail-on-scan-errors'

type Download = { file: string; label: string }
type Resource = { briefing: string; directions: string; downloads: Download[]; commands?: { label: string; value: string }[] }

export const missionResources: Record<number, Resource> = {
  1: {
    briefing: 'Das SOC hat eine Trainingskopie des öffentlichen Statusprojekts gesichert. Ermittle, welches Credential-Muster TruffleHog im ersten Commit erkennt.',
    directions: 'Entpacke das ZIP und öffne ein Terminal darin. Klone das mitgelieferte Git-Bundle. Es enthält das Statusprojekt mit seiner vollständigen Historie.',
    downloads: [{ file: 'nexora-status.zip', label: 'Statusprojekt herunterladen' }],
    commands: [{ label: 'Repository klonen', value: 'git clone nexora-status.bundle nexora-status\ncd nexora-status' },
      { label: 'Git-Scan', value: 'trufflehog git --config=../detectors.yml ' + flags + ' file://.' }],
  },
  2: {
    briefing: 'Eine Kopie des Webapp-Quellcodes ist eingetroffen. Führe einen Filesystem-Scan aus. Melde alle betroffenen Dateien und den Namen des Custom Detectors.',
    directions: 'Entpacke das ZIP und führe den Befehl im entpackten Verzeichnis aus. Die Anwendung selbst muss nicht gestartet werden.',
    downloads: [{ file: 'nexora-webapp.zip', label: 'Webapp-Quellcode herunterladen' }],
    commands: [{ label: 'Filesystem-Scan', value: 'trufflehog filesystem --config=detectors.yml ' + flags + ' nexora-webapp' }],
  },
  3: {
    briefing: 'Der Connector ist im aktuellen Stand bereinigt. Finde den ursprünglichen Commit, der das Deploy-Credential hinzugefügt hat. Gib den Pfad und mindestens die ersten sieben Zeichen der Commit-ID an.',
    directions: 'Entpacke das ZIP und klone das Bundle. Vergleiche den Arbeitsstand mit der Git-Historie.',
    downloads: [{ file: 'nexora-connector.zip', label: 'Connector mit Git-Historie herunterladen' }],
    commands: [{ label: 'Repository klonen', value: 'git clone nexora-connector.bundle nexora-connector\ncd nexora-connector' },
      { label: 'Aktuellen Stand vergleichen', value: 'trufflehog filesystem --config=../detectors.yml ' + flags + ' config src' },
      { label: 'Git-History-Scan', value: 'trufflehog git --config=../detectors.yml ' + flags + ' file://.' }],
  },
  4: {
    briefing: 'Das SOC hat vier simulierte Findings mit IAM-Informationen angereichert. Sortiere sie von höchster zu niedrigster Priorität und wähle die Begründung.',
    directions: 'Die Verification-Angaben sind simuliert. Die CSV-Datei enthält dieselben Informationen wie die Tabelle in der Mission.',
    downloads: [{ file: 'findings.csv', label: 'Triage-Tabelle als CSV' }],
  },
  5: {
    briefing: 'Der Runner hat nach einer Änderung des Dependency-Baums ungewöhnliche Prozesse registriert. Rekonstruiere den Ablauf anhand der simulierten Logs und entscheide, wie das SOC reagieren sollte. Die Übung ist von der npm-Kampagne Shai-Hulud inspiriert.',
    directions: 'Das Protokoll ist fiktiv. Für diese Auswertung benötigst du nur die Zeitstempel und die beobachteten Ereignisse.',
    downloads: [{ file: 'incident.log', label: 'Incident-Log herunterladen' }],
  },
  6: {
    briefing: 'Ergänze die Datei .github/workflows/scan.yml. Behalte Checkout, die beiden Trigger und Leserechte bei. Ergänze einen einzelnen Run-Schritt, der bei einem Finding den Job stoppt.',
    directions: 'Entpacke das ZIP. Bearbeite die Workflow-Datei, führe den lokalen Scan-Test aus und kopiere die vollständige YAML-Datei in die Aufgabe. Der Server prüft die Struktur. GitHub Actions führt den Workflow in einem eigenen Workshop-Repository aus.',
    downloads: [{ file: 'nexora-pipeline.zip', label: 'Pipeline-Starter herunterladen' }],
    commands: [
      { label: 'Run-Schritt für GitHub Actions', value: 'docker run --rm --network none -v "$PWD:/work:ro" trufflesecurity/trufflehog:3.99.8 filesystem --config=/work/detectors.yml --no-verification --results=unverified --no-update --fail-on-scan-errors --fail /work/sample' },
      { label: 'Lokaler Test mit TruffleHog auf dem PATH', value: 'cd nexora-pipeline\nnode validate.mjs' },
    ],
  },
  7: {
    briefing: 'Zwei Befunde müssen in einen Incident Report. Ermittle mit beiden Scans den aktuellen und den historischen Fund. Nutze incident/iam-inventory.txt und incident/timeline.log, um deine Priorität und Maßnahmen abzuleiten.',
    directions: 'Das Git-Bundle enthält Projekt, Konfiguration, Historie, Logs und eine fehlerhafte Release-Pipeline. Gib nur Credential-Typen, Pfade und Commit-ID im Report an.',
    downloads: [{ file: 'nexora-release.zip', label: 'Incident-Paket herunterladen' }],
    commands: [{ label: 'Incident-Repository klonen', value: 'git clone nexora-release.bundle nexora-release\ncd nexora-release' },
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

export const incidentLog = [
  '09:15:02 dependency inventory: package version changed',
  '09:17:09 package manager: install initiated',
  '09:18:12 endpoint monitor: unexpected lifecycle process',
  '09:19:13 endpoint monitor: credential scanning process observed',
  '09:20:25 egress monitor: connection to relay.nexora.example',
  '09:25:00 SOC: correlated signal raised incident alert',
]

