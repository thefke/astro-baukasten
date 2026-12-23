# Changelog

Was sich im Astro-Baukasten ändert, neueste Version oben. Wie du ein bestehendes Projekt nachziehst, steht in der [README](README.md#auf-eine-neue-version-gehen).

Versionen: Die erste Zahl steigt, wenn du in deinem Projekt etwas umbauen musst. Die zweite bei neuen Regeln und Dateien. Die dritte bei Korrekturen.

## 1.1.0 · 23.12.2026

### Neu

- `vorlage/netlify.toml`: Netlify deployt nur, wenn sich `src`, `public` oder die Konfiguration geändert haben. Doku, Skripte und Skills lösen keinen Deploy mehr aus. Gebaut wird mit `npm run check`, ein Befund stoppt den Deploy. Dazu Sicherheits-Header und langes Caching für Dateien mit Hash im Namen.
- `vorlage/scripts/sitemap.mjs`: schreibt nach dem Build die Sitemap. Das Datum je Seite ist der letzte Commit am Inhalt. Bisher üblich war der Tag des Builds, den Google ignoriert.
- `vorlage/scripts/pruefen.mjs`, Regel `sitemap`: meldet fehlende Seiten, Seiten mit `noindex` und Daten in der Zukunft.
- `vorlage/scripts/pruefen.mjs`, Regel `schema`: meldet ungültiges JSON-LD, `@id`-Verweise ohne Ziel auf derselben Seite und FAQ-Fragen, die nur im Schema stehen.
- `bausteine/einwilligung/`: Google Analytics über den Tag Manager, erst nach einem Ja. Mit Widerruf, auch mit `ClientRouter`. Zwei Dateien, keine Pakete.
- `vorlage/stand.md`: Übergabe an den nächsten Chat. Was ist live, was liegt auf `main`, was wartet, was ist als Nächstes dran?
- Fünf Lessons, L-004 bis L-008: Merge-Commits und `[skip netlify]`, Datum in der Sitemap, Formulare mit `ClientRouter`, Standbild hinter Videos, verschluckte Abstände in Astro 7.

### Geändert

- `vorlage/CLAUDE.md`: Bei größeren Aufgaben steht die Abnahme vor dem Bau, und ein frischer Chat prüft dagegen. Neue Regeln für Deploys, Sitemap, strukturierte Daten und Formulare. Oben steht jetzt die Version der Vorlage.
- Skill `abschluss`: schreibt `stand.md` neu.
- `vorlage/scripts/smoke.mjs`: findet Chromium in Cloud-Sessions von Claude Code von allein.
- Selbsttest: fünf Teile gleichzeitig, dazu Tests für Sitemap, Deploy-Regel und Einwilligung.

### Beim Umstieg beachten

- `package.json`: neu ist `"postbuild": "node scripts/sitemap.mjs"`. In `check` steht `npm run build` statt `astro build`, sonst läuft `postbuild` nicht mit.
- `astro.config`: Die Sitemap braucht `site: 'https://deine-domain.de'` oder einen Canonical je Seite.
- `@astrojs/sitemap` im Projekt: Das neue Skript schreibt dann nichts. Wer umsteigt, entfernt das Paket und meldet `/sitemap.xml` in der Search Console an.
- Eigene `netlify.toml`: nicht überschreiben. Den Block `[build]` übernehmen, Weiterleitungen und Header behalten.
- Eigene Einträge in `REGELN` und `AUSNAHMEN` in die neuen Skripte mitnehmen.
- Die neue Regel `schema` kann auf bestehenden Seiten Befunde melden. Mit der neuen `netlify.toml` stoppen sie den Deploy. Also zuerst `npm run check` lokal laufen lassen.

## 1.0.0 · 27.11.2026

- Vorlagen `CLAUDE.md`, `DESIGN.md`, `lessons.md`, `fragen.md` und der Skill `abschluss`.
- `pruefen.mjs` mit fünf Regeln: Farben, Weiterleitungen, Google Fonts, Gedankenstriche, Links.
- `smoke.mjs`: öffnet jede Seite im Browser, auf Handy und Desktop.
- Action `pruefen.yml` für jeden Pull Request, dazu der Selbsttest des Baukastens.
- MIT-Lizenz.
