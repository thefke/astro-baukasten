# CLAUDE.md · astro-baukasten

Öffentliches Repo von Thomas Hefke. Vorlagen für Websites mit Astro und Claude Code. Was jedes Projekt braucht, liegt in `vorlage/`, was nur manche brauchen, in `bausteine/`. Diese Datei gilt nur für die Arbeit am Baukasten selbst.

## Regeln

- Öffentlich: keine Kunden, keine Namen von Häusern oder Ansprechpartnern, keine Zahlen aus Kundenprojekten, keine Preise, keine Zugangsdaten. Fälle nur ohne Merkmale.
- Neue Regel in `vorlage/` nur mit Beleg aus mindestens einem echten Projekt. Der Beleg steht im Commit, nicht in der Datei.
- Wird eine Regel prüfbar, kommt sie zusätzlich in `vorlage/scripts/pruefen.mjs`, mit Testlauf gegen ein Projekt mit absichtlichen Fehlern.
- `pruefen.mjs` bleibt ohne Pakete und läuft mit Node 18.
- Vor jedem Merge muss `tests/vorlage-testen.sh` grün sein, lokal oder in der Action „Vorlage testen“. Neue Regel in `pruefen.mjs` oder `smoke.mjs`: absichtlichen Fehler dazu in das Skript.
- Jede Änderung an `vorlage/` oder `bausteine/` kommt ins `CHANGELOG.md`, mit dem, was beim Umstieg zu tun ist. Neue Version: Nummer oben im Changelog, in `vorlage/CLAUDE.md` und im Abschnitt „Neu in“ der README, der Selbsttest vergleicht die drei. Das Release legt danach die Action „Vorlage testen“ auf `main` an, mit dem Abschnitt aus dem Changelog als Text. Von Hand nie, ein Merge mit neuer Nummer ist also eine Veröffentlichung.
- Ein neuer Baustein bekommt einen eigenen Teil in `tests/vorlage-testen.sh`.
- Deutsch, du, kurze Sätze. Keine Gedankenstriche als Einschub, kein „nicht X, sondern Y“, keine Buzzwords.
- Die Quelle für Thomas' eigene Regeln ist `thefke/thomas-hefke-os`. Hier steht die allgemeine Fassung.
