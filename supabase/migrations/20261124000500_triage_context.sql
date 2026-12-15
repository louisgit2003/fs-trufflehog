
update hhn-campus-it.challenges set rules = rules || '{"assessment":{"kind":"text","accept":["context"]}}'::jsonb
where mission_id = 2;

update hhn-campus-it.missions set explanation = explanation ||
  ' Für die Bewertung prüfst du als Nächstes, welche Umgebung und Rechte ein Credential hätte.'
where id = 2;

update hhn-campus-it.missions set explanation = explanation ||
  ' Die fiktive Timeline ist von der Shai-Hulud-Kampagne inspiriert, bei der legitimes Secret Scanning missbraucht wurde.'
where id = 5;

