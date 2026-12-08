import verificationReport from '../../../exercises/extra-verification/pruefprotokoll.csv?raw'

// Befehle folgen einer festen Steigerung: Organisatorisches (Entpacken, git clone, cd) ist immer vollständig.
// Der eigentliche Scan wird zuerst komplett gezeigt, dann als Lückentext und später nur noch als Ziel.

type Download = { file: string; label: string }
type Resource = { briefing: string; directions: string; downloads: Download[]; commands?: { label: string; value: string }[] }

export const missionResources: Record<number, Resource> = {
  1: {
    briefing: 'Die HHN Campus IT hat eine Trainingskopie des Statusdienstes für das Campusportal gesichert. Führe deinen ersten Git-Scan aus und lies den Treffer.',
    directions: 'Entpacke das ZIP, öffne ein Terminal im entpackten Ordner und klone das Bundle. Der Git-Scan funktioniert wie der Testscan aus dem Setup, nur mit git statt filesystem. file://. bedeutet: das Git-Repository im aktuellen Ordner.',
    downloads: [{ file: 'hhn-status.zip', label: 'Statusprojekt herunterladen' }],
    commands: [
      { label: 'Repository klonen', value: 'git clone hhn-status.bundle hhn-status\ncd hhn-status' },
      { label: 'Git-Scan', value: 'trufflehog git --config=../detectors.yml file://.' },
    ],
  },
  2: {
    briefing: 'Der Quellcode des Campusportals liegt als Ordner vor. Scanne den ganzen Ordner und finde alle Dateien mit Treffern.',
    directions: 'Entpacke das ZIP und öffne ein Terminal im entpackten Ordner, in dem detectors.yml liegt. Ergänze im Befehl das Ziel: den Ordner, der gescannt werden soll.',
    downloads: [{ file: 'hhn-webapp.zip', label: 'Webapp-Quellcode herunterladen' }],
    commands: [{ label: 'Filesystem-Scan (Lücke ergänzen)', value: 'trufflehog filesystem --config=detectors.yml ________' }],
  },
  3: {
    briefing: 'Im Campus-Connector wurde ein Deploy-Credential gelöscht. Prüfe, ob es trotzdem noch auffindbar ist, und finde den Commit, der es hinzugefügt hat.',
    directions: 'Entpacke das ZIP und klone das Bundle. Scanne zuerst den aktuellen Stand der Ordner config und src, danach die Git-Historie. Ergänze jeweils den Scan-Modus und beim zweiten Befehl das Ziel.',
    downloads: [{ file: 'hhn-connector.zip', label: 'Connector mit Git-Historie herunterladen' }],
    commands: [
      { label: 'Repository klonen', value: 'git clone hhn-connector.bundle hhn-connector\ncd hhn-connector' },
      { label: 'Aktuellen Stand scannen (Lücke ergänzen)', value: 'trufflehog __________ --config=../detectors.yml config src' },
      { label: 'Git-Historie scannen (Lücken ergänzen)', value: 'trufflehog ___ --config=../detectors.yml _______' },
    ],
  },
  4: {
    briefing: 'Die Mensakarten-App nutzt ein neues Token-Format: hhn_mensa_ gefolgt von 20 Hex-Zeichen (0–9, a–f). Der Scan kennt das Format noch nicht. Bringe TruffleHog bei, diese Tokens zu finden.',
    directions: 'Entpacke das ZIP und scanne den Ordner hhn-mensakarte. Der erste Scan meldet keinen Treffer, das ist erwartet. Öffne danach detectors.yml in einem Editor und ergänze unter dem vorhandenen Eintrag einen zweiten Detector. keywords ist ein fester Textteil, der in jedem Token vorkommt. Nur in Zeilen mit diesem Text prüft TruffleHog die Regex. Achte auf die gleiche Einrückung und scanne danach erneut.',
    downloads: [{ file: 'hhn-mensakarte.zip', label: 'Mensakarten-App herunterladen' }],
    commands: [
      { label: 'Scan', value: 'trufflehog filesystem --config=detectors.yml hhn-mensakarte' },
      { label: 'detectors.yml im Terminal öffnen (Speichern: Ctrl+O, Enter · Beenden: Ctrl+X)', value: 'nano detectors.yml' },
      { label: 'In detectors.yml ergänzen (Lücken füllen)', value: "  - name: HHNMensaKarte\n    keywords: [__________]\n    regex:\n      token: '____________________'" },
    ],
  },
  5: {
    briefing: 'In der Stundenplan-App stehen Beispielwerte in der Doku, Dummywerte in Tests und echte Tokens im gleichen Format. Der Scan meldet alles. Markiere die harmlosen Treffer, damit nur die echten Funde übrig bleiben.',
    directions: 'Entpacke das ZIP und scanne den Ordner hhn-stundenplan. Sieh dir jede gemeldete Zeile in der Datei an. Hänge an harmlose Zeilen den Kommentar trufflehog:ignore an und scanne erneut. In Python schreibst du # trufflehog:ignore, in Markdown <!-- trufflehog:ignore -->. Beende nano immer mit Ctrl+X. Taucht beim Scan eine Datei mit der Endung .save auf (z. B. README.md.save), ist das eine Notfallkopie von nano: Lösche sie mit rm, z. B. rm hhn-stundenplan/README.md.save, und scanne erneut.',
    downloads: [{ file: 'hhn-stundenplan.zip', label: 'Stundenplan-App herunterladen' }],
    commands: [
      { label: 'Scan', value: 'trufflehog filesystem --config=detectors.yml hhn-stundenplan' },
      { label: 'Gemeldete Datei öffnen, z. B. (Speichern: Ctrl+O, Enter · Beenden: Ctrl+X)', value: 'nano hhn-stundenplan/README.md' },
    ],
  },
  6: {
    briefing: 'Sichere die Release-Pipeline des Campusportals. Der Scan soll den ganzen Projektordner prüfen, den Ordner .git über scan-exclude.txt auslassen und den Job bei einem Finding fehlschlagen lassen.',
    directions: 'Entpacke das ZIP und wechsle in den Ordner hhn-pipeline. Die zwei fehlenden Optionen findest du mit trufflehog filesystem --help. Teste deinen Befehl lokal und lies direkt danach den Exitcode aus: Mit dem Testwert in sample/release.env erwartest du 183, nach dem Ersetzen durch einen Platzhalter 0. Trage den Befehl danach als run-Schritt in .github/workflows/scan.yml ein und reiche die ganze Datei ein. Beende nano immer mit Ctrl+X. Taucht beim Scan eine Datei mit der Endung .save auf, ist das eine Notfallkopie von nano mit dem alten Inhalt: Lösche sie mit rm, z. B. rm sample/release.env.save, und scanne erneut.',
    downloads: [{ file: 'hhn-pipeline.zip', label: 'Pipeline-Starter herunterladen' }],
    commands: [
      { label: 'In den Projektordner wechseln', value: 'cd hhn-pipeline' },
      { label: 'Optionen nachschlagen', value: 'trufflehog filesystem --help' },
      { label: 'Scan-Befehl (Lücken ergänzen)', value: 'trufflehog filesystem --config=detectors.yml _____________________________ ______ .' },
      { label: 'Exitcode direkt nach dem Scan ausgeben', value: 'printf "Exitcode: %s\\n" "$?"' },
    ],
  },
  7: {
    briefing: 'Der Release-Dienst des Campusportals ist betroffen. Finde alle aktuellen und historischen Funde und bewerte sie mit incident/iam-inventory.txt für deinen Incident Report.',
    directions: 'Entpacke das ZIP und klone das Bundle. Welche Scans du brauchst, entscheidest du selbst. Denk an Mission 3: aktueller Stand und Historie können Unterschiedliches zeigen.',
    downloads: [{ file: 'hhn-release.zip', label: 'Incident-Paket herunterladen' }],
    commands: [{ label: 'Repository klonen', value: 'git clone hhn-release.bundle hhn-release\ncd hhn-release' }],
  },
  8: {
    briefing: 'Die HHN Campus IT hat eine Kopie der Campus-App samt alter Sicherung erhalten. Finde auch die Funde, die man beim Durchklicken übersieht.',
    directions: 'Entpacke das ZIP und scanne den Ordner hhn-campus-app. Den Befehl kennst du aus Mission 2. Vergleiche danach mit ls hhn-campus-app und ls -a hhn-campus-app, was du ohne Scanner gesehen hättest.',
    downloads: [{ file: 'hhn-campus-app.zip', label: 'Campus-App herunterladen' }],
  },
  9: {
    briefing: 'Die HHN Campus IT untersucht einen historischen Deploy-Fund in der Campus-App. Finde den Commit und lies mit git show aus, wer als Autor eingetragen ist.',
    directions: 'Entpacke das ZIP und klone das Bundle. Führe den Git-Scan aus (wie in Mission 1). Setze die Commit-ID aus dem Treffer in den git-show-Befehl ein.',
    downloads: [{ file: 'hhn-commit-spur.zip', label: 'Campus-App mit Commit-Historie' }],
    commands: [
      { label: 'Repository klonen', value: 'git clone hhn-commit-spur.bundle hhn-commit-spur\ncd hhn-commit-spur' },
      { label: 'Commit anzeigen (Lücke ergänzen)', value: 'git show --no-patch _______' },
    ],
  },
  10: {
    briefing: 'Neue Optionen: --no-verification schaltet die Prüfung ab, ob ein gefundener Wert gültig ist. --results legt fest, welche Treffer angezeigt werden. Vergleiche zwei Scans und lies danach das simulierte Prüfprotokoll.',
    directions: 'Entpacke das ZIP und führe den Befehl zweimal aus: einmal mit unverified und einmal mit verified in der Lücke. Zähle jeweils die Blöcke mit Found.',
    downloads: [{ file: 'hhn-verification.zip', label: 'Verification-Übungspaket' }],
    commands: [{ label: 'Scan (Lücke zweimal unterschiedlich füllen)', value: 'trufflehog filesystem --config=detectors.yml --no-verification --results=__________ hhn-verification' }],
  },
  11: {
    briefing: 'Im fiktiven Mensa-Guthaben-Modul liegen Testdaten im Ordner tests. Diese sollen nicht mehr gemeldet werden. Der Ordner integration/tests-artifacts gehört aber weiter zum Scan.',
    directions: 'So funktioniert der Filter: --exclude-paths liest eine Textdatei. Jede Zeile darin ist ein Suchmuster (regulärer Ausdruck). TruffleHog vergleicht es mit jedem Dateipfad, z. B. hhn-mensa/tests/mock.env. Passt das Muster irgendwo im Pfad, wird die Datei übersprungen. Beispiel: Das Muster docs/ würde alle Dateien in einem Ordner docs ausschließen. Entpacke das ZIP und arbeite im Ordner, in dem detectors.yml liegt. Kontrolle: Nach dem Filter darf kein Treffer mehr aus tests/ kommen, integration/tests-artifacts/receipt.env muss aber noch da sein.',
    downloads: [{ file: 'hhn-mensa-scan.zip', label: 'Quellcode des Mensa-Guthaben-Moduls' }],
    commands: [
      { label: '1. Vollscan (Treffer zählen)', value: 'trufflehog filesystem --config=detectors.yml hhn-mensa' },
      { label: '2. Ausschlussdatei anlegen (Muster ergänzen)', value: "echo '________' > scan-exclude.txt" },
      { label: '3. Scan mit Ausschlussdatei', value: 'trufflehog filesystem --config=detectors.yml --exclude-paths=scan-exclude.txt hhn-mensa' },
    ],
  },
  12: {
    briefing: 'Die Campus-App hat einen Pre-Commit-Hook, der vor jedem Commit nach Secrets suchen und Commits mit Fund verhindern soll. Teste ihn mit einem Testwert. Irgendetwas stimmt mit dem Hook nicht.',
    directions: 'Entpacke das ZIP und richte die Übungskopie ein. Committe den Testwert und beobachte, was passiert. Mache den Commit danach rückgängig und finde in hooks/pre-commit den Fehler (die Kommentare im Skript erklären jeden Schritt). Teste den reparierten Hook. Ändere zum Schluss den Wert in probe.env im Editor in einen Platzhalter wie from-runtime und versuche den Commit zuerst ohne und dann mit git add.',
    downloads: [{ file: 'hhn-index-hook.zip', label: 'Campus-App mit Pre-Commit-Hook' }],
    commands: [
      { label: 'Übungskopie einrichten und Testwert vormerken', value: 'git clone hhn-index-hook.bundle hhn-index-hook\ncd hhn-index-hook\ngit config user.name "HHN Übung"\ngit config user.email "workshop@campus-it.hhn.example"\ngit config commit.gpgSign false\ngit config core.hooksPath hooks\nchmod +x hooks/pre-commit\ncp ../testwert.env probe.env\ngit add probe.env' },
      { label: '1. Commit mit Testwert versuchen', value: 'git commit -m "Probe mit Testwert"' },
      { label: '2. Commit rückgängig machen (die Datei bleibt vorgemerkt)', value: 'git reset --soft HEAD~1' },
      { label: '3. Hook-Skript öffnen und reparieren (Speichern: Ctrl+O, Enter · Beenden: Ctrl+X)', value: 'nano hooks/pre-commit' },
      { label: '4. Reparierten Hook testen', value: 'git commit -m "Probe nach Reparatur"' },
      { label: '5a. Wert in probe.env ändern', value: 'nano probe.env' },
      { label: '5b. Erst ohne, dann mit git add committen', value: 'git commit -m "Ohne git add"\ngit add probe.env\ngit commit -m "Mit git add"' },
    ],
  },
}

export const verificationCases = verificationReport.trim().split(/\r?\n/).slice(1).map((line) => line.split(';'))
