
# Leitfaden für die Kursleitung

## Vor dem Termin

- Richte Supabase und Vercel ein. Verwende ein Admin-Konto und teste den Beitritt mit einem frischen Browserprofil.
- Führe `npm run fixtures:prepare` und `npm run fixtures:verify` mit TruffleHog v3.99.8 aus. Teste Git und Terminal auf dem für den Kurs vorgesehenen Windows-, macOS- oder Linux-Rechner. Wenn ein Container verwendet wird, lade das TruffleHog-Image vor dem Termin.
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
| 95–140 Min. | Setze die Session fort. Missionen 4–6 behandeln Triage, Supply Chain und CI. |
| 140–165 Min. | Setze die Phase auf **Final Mission**. Die Teams erstellen den Incident Report. |
| 165–180 Min. | Beende die Session und nutze die Abschlussübersicht für die Nachbesprechung. |

Nutze Fehlversuche und letzte Aktivität, um Teams mit Unterstützungsbedarf zu erkennen. Du kannst einen Hinweis kostenlos freigeben und für Gruppen bei Bedarf einzelne Missionen vorziehen. Bei Mission 5 sollte die Schlussrunde zwischen beobachteten Prozessen, möglichen Auswirkungen und den vorhandenen Beweisen unterscheiden. Die fiktive Timeline dient der defensiven Untersuchung einer kompromittierten Abhängigkeit.

Als Hintergrund zur fiktiven Mission 5 dient die öffentliche Analyse der Shai-Hulud-Kampagne. [Advisory der Cyber Security Agency of Singapore](https://www.csa.gov.sg/alerts-and-advisories/alerts/al-2025-093/)

## Nachbesprechung

Für Gruppen mit Zeitreserve lassen sich einzelne [Vertiefungen](exercises.md#optionale-vertiefungen) freigeben. Alle fünf zusammen brauchen etwa 55 Minuten. Plane sie als Auswahl, Folgetermin oder Hausaufgabe. Der Incident Report beendet den Pflichtteil.

Vergleicht das Finden und das Prüfen eines Credentials. Diskutiert, wie Secrets aus aktuellen Dateien, Git-Historie und externen Kopien entfernt werden und warum der Widerruf in der Regel zuerst nötig ist. Vergleicht IAM-Berechtigungen für Produktion und Staging. Lasst jedes Team eine praktikable Präventionsmaßnahme aus seinem Report begründen.

[Leitstand](admin-guide.md) · [Übungen](exercises.md) · [Lösungen](solutions.md)

