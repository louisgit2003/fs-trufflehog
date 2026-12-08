# HHN Campus-App · Commit-Prüfung

Dieses Übungsrepository hat einen Pre-Commit-Hook unter `hooks/pre-commit`. Er soll vor jedem Commit mit TruffleHog nach Secrets suchen und den Commit bei einem Fund verhindern. Aktiviert wird er mit `git config core.hooksPath hooks` und `chmod +x hooks/pre-commit`.
