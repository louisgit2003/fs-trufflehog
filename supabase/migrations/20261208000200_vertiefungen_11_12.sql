-- Vertiefung 11: Hinweise passend zur ausführlicheren Aufgabenbeschreibung mit Lückentext.
update hhn-campus-it.hints h set body = v.body from (values
  (11,1,'Das Muster wird mit dem ganzen Dateipfad verglichen, z. B. hhn-mensa/tests/mock.env. Überlege, welcher Teil dieses Pfads nur bei den Testdateien vorkommt.'),
  (11,2,'Probiere zuerst tests als Muster und prüfe die Kontrolle: Dann verschwindet auch integration/tests-artifacts/receipt.env, weil tests darin vorkommt. Was steht im Pfad direkt nach dem Ordnernamen tests?'),
  (11,3,'Befehl: echo ''tests/'' > scan-exclude.txt. Danach bleiben src/payment.env und integration/tests-artifacts/receipt.env übrig. Vorher waren es 4 Treffer.')
) as v(mission_id, level, body)
where h.mission_id = v.mission_id and h.level = v.level;

-- Vertiefung 12: Der Hook hat einen eingebauten Fehler (--fail fehlt) und wird von den Teilnehmenden repariert.
update hhn-campus-it.missions set slug = 'hook-reparieren', title = 'Pre-Commit-Hook reparieren',
  summary = 'Der Pre-Commit-Hook der Campus-App soll Secrets stoppen, lässt aber einen Testwert durch.',
  objective = 'Den Fehler im Hook-Skript finden und beheben und danach prüfen, welche Dateifassung der Hook scannt.',
  explanation = 'Im Hook fehlt --fail. Ohne diese Option endet TruffleHog auch bei Treffern mit Exitcode 0, und der Hook erlaubt den Commit. Mit --fail liefert TruffleHog 183 und der Hook blockiert. Der Hook scannt die vorgemerkte Fassung im Git-Index: Eine Änderung im Editor ohne git add ändert daran nichts, erst nach git add geht der Commit durch.'
where id = 12;

update hhn-campus-it.challenges set rules = '{
  "missingOption":{"kind":"text","accept":["--fail","fail"]},
  "editedOnly":{"kind":"text","accept":["blocked"]}
}'::jsonb where mission_id = 12;

update hhn-campus-it.hints h set body = v.body from (values
  (12,1,'Öffne hooks/pre-commit und lies Schritt 3: Bei welchem Exitcode blockiert der Hook? Erinnere dich an Mission 6: Wann liefert TruffleHog diesen Exitcode?'),
  (12,2,'TruffleHog endet nur dann mit 183, wenn eine bestimmte Option gesetzt ist. Ohne sie ist der Exitcode immer 0, auch bei Treffern. Ergänze sie in Schritt 2 in der Zeile mit trufflehog.'),
  (12,3,'In der trufflehog-Zeile fehlt --fail (z. B. direkt vor "$snapshot"). Danach: Ohne git add bleibt der Commit blockiert, weil der Hook den Git-Index prüft. Nach git add geht er durch.')
) as v(mission_id, level, body)
where h.mission_id = v.mission_id and h.level = v.level;
