
# Admin-Leitstand

Öffne `/admin` und melde dich mit einem Auth-Konto an, dem die serverseitige Admin-Rolle zugewiesen ist.

1. **Workshop erstellen.** Gib einen Namen und die Länge des praktisch genutzten Zeitfensters an. Die Lobby zeigt den Join-Code.
2. **Workshop steuern.** Wähle die aktuelle Phase und starte, pausiere oder setze den Timer fort. Die Phase kann unabhängig vom Timer geändert werden. Die Buttons für ±5 Minuten ändern die verbleibende und die gesamte Dauer um denselben Betrag.
3. **Teams begleiten.** Die Übersicht aktualisiert sich ungefähr alle drei Sekunden. Öffne ein Team, um aktuelle Mission, Mitglieder, Versuche und Antwortdaten einzusehen. Bei Fehlversuchen werden die zu prüfenden Felder und die Metadaten des Versuchs gespeichert. Korrekte Antworten speichern nur erwartete Metadaten. Eingereichte Workflow-Dateien werden nach der Prüfung verworfen.
4. **Missionen steuern.** Aktiviere oder deaktiviere eine Mission für die Session. In den Teamdetails kannst du eine gesperrte Mission freigeben, einen Abschluss manuell markieren oder den nächsten Hinweis kostenlos bereitstellen. Kostenlose Hinweise zählen zum Hinweisverbrauch. Die Bonuspunkte für einen hinweisfreien Abschluss werden nur ohne verwendeten oder freigegebenen Hinweis vergeben.
5. **Abschließen.** Beende die Session und zeige die Abschlussübersicht. **Ergebnisse exportieren** lädt eine CSV mit Team, Mitgliedern, Missionen, Punkten, Fehlversuchen, Hinweisen, Einsatzzeit und Zeitstempeln.
6. **Zurücksetzen.** Ein Team-Reset löscht Versuche, Fortschritt, Punkte und Hinweise des Teams. Der Workshop-Reset betrifft alle Teams und setzt die Session in die Lobby. Teammitgliedschaften und Join-Code bleiben für den erneuten Lauf gültig. Lege für neue Kursgruppen eine neue Session an.

Die Punktwerte stehen zentral in `hhn-campus-it.scoring`. Standard sind 100 Punkte pro Mission, 50 zusätzlich für einen Abschluss ohne Hinweis, 25 für die Bonusaufgabe und Kosten von 10, 15 und 25 Punkten für die drei Hinweisstufen. Fehlversuche verändern den Score nicht. Die Abschlusszeit erfasst verstrichene Workshop-Zeit ohne Timerpausen.

