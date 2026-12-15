update hhn-campus-it.missions
set explanation = 'config/status.yml enthält in Zeile 4 ein synthetisches API-Credential. In der Terminalausgabe bezeichnet Detector Type den generischen Typ CustomRegex. Name nennt den lokalen Detector HHNCampusLab. Found unverified result zeigt einen Treffer, dessen Gültigkeit mit --no-verification ungeprüft bleibt.'
where id = 1;

update hhn-campus-it.hints
set body = 'Lies den Trefferblock in der Terminalausgabe. Der lokale Detector steht bei Name, der Status in der Kopfzeile. Gib den Credential-Typ an.'
where mission_id = 1 and level = 2;

update hhn-campus-it.hints
set body = 'Zähle die Trefferblöcke in der Terminalausgabe. Die abschließende Scan-Zusammenfassung ist eine Statistik.'
where mission_id = 10 and level = 1;
