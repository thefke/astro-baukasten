# Astro-Baukasten: Websites mit Claude Code

Vorlagen aus sieben Astro-Projekten, gebaut mit Claude Code zwischen Mai und Dezember 2026. Sie sorgen dafür, dass eine Korrektur beim nächsten Chat noch gilt.

Von Thomas Hefke, [thomas-hefke.de](https://thomas-hefke.de/?utm_source=github&utm_medium=referral&utm_campaign=astro-baukasten).

## Neu in 1.1.0 (23.12.2026)

- Deploys: `netlify.toml` baut nur, wenn sich an der Website etwas geändert hat. Doku und Skripte kosten keine Credits mehr.
- Sitemap mit echtem Datum: Jede Seite trägt den Tag ihrer letzten inhaltlichen Änderung, gelesen aus git.
- Zwei neue Prüfungen: Sitemap und strukturierte Daten (JSON-LD).
- Baustein Einwilligung: Google Analytics erst nach einem Ja, ohne Cookie-Tool eines Dritten.
- `stand.md`: Der nächste Chat weiß, was live ist, was wartet und was dran ist.

Alles im Einzelnen steht im [CHANGELOG](CHANGELOG.md). Du nutzt den Baukasten schon? Dann weiter bei [Auf eine neue Version gehen](#auf-eine-neue-version-gehen).

## Was drin ist

Alles, was in jedes Projekt gehört, liegt im Ordner `vorlage/`. Was nur manche brauchen, liegt in `bausteine/`.

| Datei | Wofür |
|---|---|
| `vorlage/CLAUDE.md` | Regeln und Ablauf. Claude liest sie zu Beginn jeder Session. |
| `vorlage/DESIGN.md` | Farben, Schrift, Bausteine. Die Farben prüft das Skript. |
| `vorlage/lessons.md` | Jede Korrektur mit Beleg. Daraus werden Regeln. |
| `vorlage/fragen.md` | Offene Fragen an Kunde oder Team. |
| `vorlage/stand.md` | Wo das Projekt gerade steht. Der Skill `abschluss` schreibt die Datei am Ende jeder Session neu. |
| `vorlage/.claude/skills/abschluss/SKILL.md` | Session sauber beenden, bevor der nächste Chat startet. |
| `vorlage/scripts/pruefen.mjs` | Macht Regeln zu Prüfungen. Node 18 oder neuer, keine Pakete. |
| `vorlage/scripts/smoke.mjs` | Öffnet nach dem Build jede Seite im Browser, auf Handy und Desktop. Braucht Playwright. |
| `vorlage/scripts/sitemap.mjs` | Schreibt nach dem Build die Sitemap, mit Änderungsdatum je Seite aus git. Keine Pakete. |
| `vorlage/netlify.toml` | Build, Deploy-Regel und Header für Netlify. |
| `vorlage/.github/workflows/pruefen.yml` | Die Action: prüft jeden Pull Request mit denselben Befehlen wie lokal. |
| `bausteine/einwilligung/` | Einwilligung für Google Analytics über den Tag Manager, zwei Dateien. Einbau in der README dort. |

## So startest du

1. Neues Astro-Projekt anlegen: `npm create astro@latest`. Dann ein GitHub-Repo dafür.
2. Den Inhalt von `vorlage/` ins Projekt kopieren, auch den Ordner `.claude/`. Zum Beispiel: `cp -r vorlage/. ../mein-projekt/`
3. In `package.json` unter `scripts` ergänzen:

   ```json
   "postbuild": "node scripts/sitemap.mjs",
   "check": "astro check && npm run build && node scripts/pruefen.mjs",
   "smoke": "node scripts/smoke.mjs"
   ```

   Dann die Pakete dafür: `npm i -D @astrojs/check typescript playwright` und einmal `npx playwright install chromium`. In `astro.config` die Adresse der Website eintragen, sonst entsteht keine Sitemap: `site: 'https://deine-domain.de'`.
4. Platzhalter in spitzen Klammern ausfüllen. Mindestens: Projekt, Stack und Deploys in `CLAUDE.md`, die Farben in `DESIGN.md`. Anderer Host als Netlify: `netlify.toml` löschen.
5. Damit Rot den Merge sperrt: in GitHub unter Settings, Rules, Rulesets eine Regel für `main` anlegen und den Status-Check `pruefen` verlangen. Die Action liegt mit dem Ordner `.github/` schon im Projekt.
6. Claude Code im Projekt starten. Erster Satz: „Lies CLAUDE.md und DESIGN.md und sag mir, was noch fehlt.“
7. Am Ende jeder Session: `/abschluss`.

## Die sieben Lessons dahinter

1. Jede Session abschließen. Am Ende steht ein fertiger Stand auf main. Für jede neue Funktion ein neuer Chat.
2. Alles in GitHub. Jede Änderung hat eine Version und einen Satz, warum.
3. Die Doku liegt neben dem Code. Jede Korrektur wird eine Zeile in `lessons.md`, bestätigte Lessons werden Regeln in `CLAUDE.md`.
4. Was in Markdown steht, prüft ein Skript. Weicht der Code von der Doku ab, ist der Code falsch.
5. Was regelmäßig anfällt, wird ein Skill. Der erste ist `abschluss`.
6. Deploys kosten Geld. Bei Netlify kostet jeder Production-Deploy Credits. Wie oft eine Seite live geht, steht in `CLAUDE.md`. Was gar keinen Deploy braucht, filtert `netlify.toml`.
7. Weiterleitungen gehören auf den Server. `Astro.redirect` baut eine Zwischenseite mit zwei Sekunden „Redirecting from …“.

## Das Prüfskript

`node scripts/pruefen.mjs` kennt sieben Regeln:

- Farben: Jede Hex-Farbe im Code muss als Token in `DESIGN.md` stehen, zwischen den Markierungen `<!-- pruefen:farben -->`.
- Weiterleitungen: kein `Astro.redirect` in `src/`.
- Schriften: keine Requests an Google Fonts. Schriften selbst hosten.
- Gedankenstriche: kein Gedankenstrich als Einschub in Texten unter `src/content/` und `src/pages/`. Zitate, Seitentitel und Bis-Striche wie „10–12 Uhr“ bleiben erlaubt.
- Links: Nach dem Build prüft das Skript in `dist/` jeden internen Link, jeden Anker und jede Zeile in `_redirects`. Es meldet Ziele, die es nicht gibt, fehlende Anker, relative Links, Weiterleitungen ins Leere und Weiterleitungen, die nie greifen, weil es für ihre Quelle eine Datei gibt. Weiterleitungen in `netlify.toml` prüft es nicht, dazu gibt es einen Hinweis. Ohne `dist/` wird die Regel übersprungen. Deshalb gehört sie hinter den Build: `npm run check`.
- Sitemap: `dist/sitemap.xml` nennt jede Seite mit Canonical und keine mit `noindex`. Kein Datum liegt in der Zukunft.
- Schema: Jeder JSON-LD-Block ist gültiges JSON, Verweise per `@id` haben ihr Ziel auf derselben Seite, und jede Frage aus einem FAQ-Schema steht wörtlich auf der Seite.

Eine Regel abschalten: oben im Skript in `REGELN` auf `false` setzen. Eine Zeile ausnehmen: `pruefen:erlaubt` als Kommentar in dieselbe Zeile schreiben. Exit-Code 1 bei Befunden, so bricht `npm run check` ab, bevor etwas live geht.

## Die Sitemap

`scripts/sitemap.mjs` läuft nach jedem `npm run build` und schreibt `dist/sitemap.xml`. Neue Seiten kommen von allein dazu, Seiten mit `noindex` bleiben draußen.

Google nutzt das Änderungsdatum nur, wenn es nachweislich stimmt. Der Tag des Builds tut das nicht. Das Skript nimmt deshalb den letzten Commit am Inhalt der Seite. Änderungen an Layout, Navigation und Styles zählen nicht. Ist ein Datum unsicher, fehlt es. Drei Listen oben im Skript passen es an dein Projekt an.

Nutzt du `@astrojs/sitemap`, schreibt das Skript nichts und sagt es. Eine von beiden reicht.

## Deploys bei Netlify

`netlify.toml` zählt auf, was auf der Website landet: `src`, `public` und die Konfiguration. Ändert ein Push nichts davon, überspringt Netlify den Deploy. Das ersetzt `[skip netlify]` in jeder Commit-Nachricht, das beim Merge gern verloren geht.

Netlify baut mit `npm run check`. Findet das Prüfskript etwas, bricht der Deploy ab, und die alte Fassung bleibt live.

## Der Smoke-Test

`npm run build && npm run smoke` öffnet jede Seite aus `dist/` in Chromium, auf 390 und auf 1280 px Breite. Drei Regeln:

- Laden: Antwort 200, keine Skriptfehler, keine Fehler in der Konsole, keine fehlenden Bilder, Styles oder Schriften der eigenen Seite.
- Inhalt: genau eine `h1` und ein Seitentitel.
- Mobil: kein seitliches Scrollen bei 390 px.

Fremde Server blockt der Test, damit kein Aufruf in Analytics landet. Links prüft er nicht, das macht schon das Prüfskript. Große Seiten: `SMOKE_MAX=50 npm run smoke` öffnet nur die ersten 50 Seiten. Eine Regel abschalten oder eine Seite ausnehmen: oben im Skript in `REGELN` und `AUSNAHMEN`. In Cloud-Sessions von Claude Code findet der Test Chromium von allein. Liegt es woanders: `CHROMIUM_PFAD=/pfad/zu/chromium npm run smoke`.

## Die Action

`vorlage/.github/workflows/pruefen.yml` läuft bei jedem Pull Request und jedem Push auf `main`: `npm ci`, `npm run check`, Chromium installieren, `npm run smoke`. Das sind dieselben Befehle wie lokal, rot in der Action heißt rot auf deinem Rechner. In öffentlichen Repos kostet sie nichts, in privaten zählen die Minuten gegen das Kontingent des Kontos.

## So testet sich der Baukasten

`tests/vorlage-testen.sh` läuft bei jeder Änderung am Baukasten (Action „Vorlage testen“). Es legt ein Minimalprojekt aus `tests/projekt/` an, wie `npm create astro` mit dem Template minimal, und kopiert die Vorlage hinein. Danach laufen fünf Teile gleichzeitig:

- sauber: dieselben Befehle wie die Action der Vorlage, alles grün.
- fehler: absichtliche Fehler. Die Regeln aus Prüfskript und Smoke-Test müssen anschlagen, und `astro check` muss einen Typfehler finden.
- sitemap: ein Projekt mit Git-Verlauf. Jede Seite muss ihr richtiges Datum tragen.
- deploy: Was löst bei Netlify einen Deploy aus, was nicht?
- einwilligung: der Baustein, im Browser durchgeklickt.

## Auf eine neue Version gehen

Welche Version du hast, steht oben in deiner `CLAUDE.md`. Fehlt die Zeile, ist es 1.0.0.

Öffne Claude Code in deinem Projekt und gib diesen Auftrag:

> Klone https://github.com/thefke/astro-baukasten in einen Ordner außerhalb dieses Projekts und lies dort CHANGELOG.md. Vergleiche `vorlage/` mit unserem Projekt. Zeig mir zuerst als Liste, was neu ist, was davon zu uns passt und was wir schon anders gelöst haben. Unsere eigenen Regeln, Lessons, Farben und Ausnahmen bleiben. Übernimm erst nach meinem Ja, auf einem eigenen Branch, und lass danach `npm run check` und `npm run smoke` laufen.

Bescheid bekommst du über GitHub: oben im Repo auf Watch, dann Custom, dann Releases.

## Für das Team, das die Website pflegt

Wer die Website nicht baut, aber mit Claude pflegt, braucht andere Sätze. Dafür gibt es den [Claude-Spickzettel fürs Marketingteam](https://thomas-hefke.de/ki-workshops-enablement/spickzettel/check/?utm_source=github&utm_medium=referral&utm_campaign=astro-baukasten), zwei Seiten als PDF.

## Grenzen

- Gebaut für Astro als statische Seite. Bei Server-Rendering passt der Abschnitt Astro in `CLAUDE.md` nur zum Teil.
- Die Vorlagen sind ein Start. Was in dein Projekt gehört, zeigen erst die Korrekturen der ersten Wochen.
- Die Zahl der Credits je Deploy hängt vom Netlify-Tarif ab. Vor dem Ausfüllen im eigenen Konto nachsehen.
- Netlify wartet nicht auf die Action. Der Deploy bricht bei Befunden aus `npm run check` ab, der Smoke-Test läuft dort nicht mit.
- Der Baustein Einwilligung ist Technik, keine Rechtsberatung. Die Datenschutzerklärung schreibst du selbst.
- Der Smoke-Test sieht nur, was ohne Klick passiert. Formulare, Menüs und Abläufe über mehrere Seiten brauchen eigene Tests.

## Lizenz

MIT, siehe `LICENSE`. Du darfst alles nutzen, ändern und weitergeben, auch in Kundenprojekten. Die Lizenzdatei bleibt dabei.
