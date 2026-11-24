
# Lösungen für die Kursleitung

## TruffleHog-Nachweise

Alle folgenden Scannergebnisse verwenden TruffleHog v3.99.8. Der JSON-Wert `DetectorName` lautet `CustomRegex`. `ExtraData.name` lautet `NexoraLab` und `Verified` ist `false`. Bei den Git-Scans sind die Commit-IDs durch feste Autoren, Zeitstempel, Texte und SHA-1-Objektformat reproduzierbar.

| Quelle | Pfad | Typ | Zeile oder Commit |
| --- | --- | --- | --- |
| Setup | `check.txt` | API | 2 |
| Mission 1 | `config/status.yml` | API | Zeile 4, `0671745f1543ee8c1e17785d442d797c3da77bec` |
| Mission 2 | `config/application.yml` | Registry | 2 |
| Mission 2 | `logs/application.log` | API | 2 |
| Mission 3 | `config/connector.yml` | Deploy | `ff1de29ae2f9d1c49f6d47df139b40afd3b6e2dc` |
| Mission 6 | `sample/release.env` | Registry | 2 |
| Final, Arbeitsstand | `config/runtime.env` | API | 2 |
| Final, historische Exposition | `config/legacy-release.env` | Deploy | `bd0d59fde95314eadd45faef247389964a4b1e6b` |

Die Fixture-Prüfung wird mit `npm run fixtures:prepare` und `npm run fixtures:verify -- /pfad/zu/trufflehog` ausgeführt. Beim Git-Scan der Final Mission ist auch der API-Fund aus dem aktuellen Stand sichtbar. Bei Mission 3 ergibt der Filesystem-Scan von `config` und `src` keine Treffer.

## Bewertung

1. **First Contact.** Name `NexoraLab`, Status `unverified`, Typ `API`. Bonus `4`.
2. **Hidden Credentials.** Genau die beiden oben genannten Pfade und `NexoraLab`. Ein gefundener Musterwert erfordert Kontext, insbesondere Umgebung und Berechtigungen.
3. **Ghosts of Git.** `config/connector.yml`, Commit `ff1de29` oder ein längeres passendes Präfix. Das Entfernen aus dem Arbeitsstand ändert frühere Commits nicht.
4. **Verified or Not?** `A B C D` oder `B A C D`. A und B erlauben potenziell Änderungen in Produktion. C ist lesendes Staging. D hat keine belegten produktiven Rechte.
5. **Supply Chain Compromised.** Abhängigkeit aktualisiert → Installation → Lifecycle-Prozess → Credential-Scan → Netzwerkverbindung → SOC-Alert. Die Abhängigkeitsinstallation ist der plausibelste Auslöser. Den Runner isolieren, Beweise sichern und Credentials widerrufen beziehungsweise rotieren.
6. **Secure the Pipeline.** Die [Referenz-YAML](../exercises/mission-06/reference.yml) enthält Push und Pull Request, `contents: read`, Ubuntu, Checkout mit vollständiger Historie und den definierten TruffleHog-Schritt. `--fail` führt beim Finding zu Exitcode 183. `--fail-on-scan-errors` übernimmt Scanfehler. Bei einer sauberen Quelle liefert der Scan Exitcode 0.
7. **The Nexora Incident.** Repository `nexora-release`, API und Deploy, beide oben genannten Dateien, `bd0d59f` oder ein längeres passendes Präfix. Das Deploy-Credential hat höchste Priorität wegen der Produktionsrechte. Sofort den Release-Pfad eingrenzen, Credentials widerrufen/rotieren sowie Logs und Deployment-Historie sichern. Langfristig Secret Store, Least Privilege mit kurzlebigen Credentials und verbindliches CI-Scanning einführen.

Ein mit diesen Testdaten erkanntes Muster zeigt, wie eine Credential-Exposition im Repository dokumentiert wird. Die Verification-Werte in Mission 4 sind fiktive Triage-Eingaben.

