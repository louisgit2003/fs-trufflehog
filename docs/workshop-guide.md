
# Leitfaden für die Kursleitung

## Vor dem Termin

- Richte Supabase und Vercel ein. Verwende ein Admin-Konto und teste den Beitritt mit einem frischen Browserprofil.
- Führe kurz vor dem Termin `npm run fixtures:prepare` und `npm run fixtures:verify` mit der aktuellen TruffleHog-Version aus. TruffleHog aktualisiert sich bei den Teilnehmenden beim ersten Scan selbst, deshalb muss die neueste Version zu den Übungen passen. Teste Git, TruffleHog und den Setup-Scan im macOS-Terminal und in WSL. Halte den [Spickzettel](trufflehog-spickzettel.pdf) für Teilnehmende und Kursleitung bereit.
- Plane eine Session für ca. 25 Studierende. Die Login-Limits des Projekts müssen eine Gruppe hinter derselben Hochschul-IP zulassen.
- Lege die Session an und halte den Join-Code bereit. Verwende 120 Minuten bei laufender Uhr während der Pause oder 110 Minuten, wenn du den Timer in der Pause anhältst.
- Halte die [Musterlösungen](solutions.md) griffbereit. Für die Bearbeitung ohne Website verteilst du das [Aufgabenpaket](exercises.md#aufgabenpaket-für-studierende) über die Lernplattform. Für eine interaktive Session erhalten die Teilnehmenden Berechtigung für das private Deployment und den Join-Code.

## Ablauf

| Zeit | Moderation |
| ---: | --- |
| 0–30 Min. | Erkläre Secret-Typen, Detection, Verification, Git-Historie und begrenzte Berechtigungen. |
| 30–40 Min. | Bearbeitet gemeinsam **Installation** und vergleicht die lokalen Setup-Treffer. |
| 40–45 Min. | Lest das Briefing der HHN Campus IT und bildet Teams. |
| 45–85 Min. | Starte den Timer. Missionen 1–3 behandeln Git, Filesystem und Commit-Historie. |
| 85–95 Min. | Schalte die Phase auf **Pause**. Halte den Timer an, wenn du mit 110 Minuten geplant hast. |
| 95–140 Min. | Setze die Session fort. Missionen 4–6 behandeln eigene Detectors, Fehlalarme und CI. |
| 140–165 Min. | Setze die Phase auf **Final Mission**. Die Teams erstellen den Incident Report. |
| 165–180 Min. | Beende die Session und nutze die Abschlussübersicht für die Nachbesprechung. |

Nutze Fehlversuche und letzte Aktivität, um Teams mit Unterstützungsbedarf zu erkennen. Du kannst einen Hinweis kostenlos freigeben und für Gruppen bei Bedarf einzelne Missionen vorziehen. Die Hinweise sind gestuft: Stufe 1 nennt den nächsten Schritt, Stufe 2 den Befehl oder die Stelle in der Ausgabe, Stufe 3 die Lösung.

Die Befehle werden schrittweise offener: Mission 1 zeigt den Scan vollständig, die Missionen 2 bis 6 als Lückentext, Mission 7 gar nicht. Organisatorische Befehle wie `git clone` sind immer vollständig angegeben. In Mission 4 hilft es, kurz zu zeigen, wo `HHNCampusLab` in `detectors.yml` herkommt. Mission 5 bereitet Mission 6 vor: Eine Pipeline mit `--fail` ist nur brauchbar, wenn Fehlalarme sauber markiert sind.

## Nachbesprechung

Für Gruppen mit Zeitreserve lassen sich einzelne [Vertiefungen](exercises.md#optionale-vertiefungen) freigeben. Alle fünf zusammen brauchen etwa 55 Minuten. Plane sie als Auswahl, Folgetermin oder Hausaufgabe. Der Incident Report beendet den Pflichtteil.

Vergleicht das Finden und das Prüfen eines Credentials. Diskutiert, wie Secrets aus aktuellen Dateien, Git-Historie und externen Kopien entfernt werden und warum der Widerruf in der Regel zuerst nötig ist. Vergleicht IAM-Berechtigungen für Produktion und Staging. Lasst jedes Team eine praktikable Präventionsmaßnahme aus seinem Report begründen.

[Leitstand](admin-guide.md) · [Übungen](exercises.md) · [Lösungen](solutions.md)

