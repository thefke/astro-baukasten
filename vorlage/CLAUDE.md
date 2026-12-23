# CLAUDE.md · <Projektname>

> Stand: <TT.MM.JJJJ>. Claude liest diese Datei zu Beginn jeder Session. Was hier steht, gilt. Widerspricht ein Chat dieser Datei, gilt die Datei, und Claude sagt es.
> Vorlage: Astro-Baukasten 1.1.0. Neue Versionen stehen im `CHANGELOG.md` auf github.com/thefke/astro-baukasten.

## Projekt

- Was: <ein Satz, was die Website ist und für wen>
- Live: <Domain>. Vorschau: <URL der Vorschau>
- Wer entscheidet: <Name, Rolle>. Claude baut, <Name> gibt frei.

## Stack

- Astro, statisch, Ausgabe `dist/`. <Tailwind ja oder nein>. Hosting: <Netlify oder anderes>.
- Befehle: `npm run dev` (Vorschau lokal), `npm run build` (Build, danach die Sitemap), `npm run check` (Typen, Build und Prüfskript), `npm run smoke` (nach dem Build jede Seite im Browser).
- Keine neuen Pakete ohne Rückfrage.

## Ablauf je Session

1. Eine Session, eine Funktion. Neue Funktion, neuer Chat.
2. Zuerst lesen: diese Datei, `stand.md`, `DESIGN.md`, `lessons.md` (alle Einträge mit Status `offen` oder `bestätigt`), `fragen.md`.
3. Jede Session arbeitet auf einem eigenen Branch, nie direkt auf `main`.
4. Größere Aufgabe: zuerst die Abnahme aufschreiben, Punkt für Punkt so, dass man sie nachmessen kann. Dann bauen. Zum Schluss prüft ein frischer Chat oder ein Agent das Ergebnis gegen die Liste.
5. Vor jedem Commit: `npm run check`. Vor dem Pull Request zusätzlich `npm run smoke`. Die Action `.github/workflows/pruefen.yml` prüft jeden Pull Request mit denselben Befehlen. Rot heißt: nicht mergen.
6. Am Ende Skill `abschluss`. Danach liegt alles, was gelten soll, auf `main`.

## Deploys

- Ein Production-Deploy kostet <15> Credits. Budget im Monat: <N> Credits. Sind sie leer, pausiert Netlify alle Seiten des Teams.
- Takt: <Fertig heißt live.> ODER <Änderungen sammeln, höchstens ein Production-Deploy am Tag.>
- Doku, Skripte und Skills lösen keinen Deploy aus, das regelt `ignore` in `netlify.toml`. Liest der Build eine Datei außerhalb von `src/` und `public/`, kommt sie dort in die Liste.
- `[skip netlify]` nur, wenn eine Änderung an der Website warten soll. Netlify liest die oberste Commit-Nachricht: Ein Merge-Commit braucht den Zusatz selbst. Er wirkt auch mitten im Text oder als Zitat, in einem Commit, der live gehen soll, steht er nirgends.
- Netlify baut mit `npm run check`. Bei einem Befund bricht der Deploy ab, live bleibt die alte Fassung.
- Deploy-Vorschauen sind frei, geprüft wird dort. Nach jedem Deploy die geänderte Seite live aufrufen: Ein Merge auf `main` heißt noch nicht, dass sie online ist.

## Astro

- Feste Weiterleitungen in `netlify.toml` oder `public/_redirects`, nie mit `Astro.redirect`. Das baut eine Zwischenseite mit zwei Sekunden „Redirecting from …“.
- Ändern sich Adressen, kommt jede alte Adresse als Weiterleitung in `public/_redirects`. `npm run check` prüft danach jeden Link und jede Weiterleitung. Nach dem Deploy die Weiterleitungen mit `curl -I` ansehen.
- Die Sitemap schreibt `scripts/sitemap.mjs` nach jedem Build, mit dem Tag der letzten inhaltlichen Änderung je Seite aus git. Nie von Hand pflegen. Ändert ein Commit viele Seiten nur in der Gestaltung, kommt er dort in `NUR_GESTALTUNG`. Steht der Text einer Seite in einem Baustein, kommt der in `TEXT_IN`.
- Strukturierte Daten (JSON-LD): Verweise per `@id` nur auf Knoten derselben Seite. FAQ-Fragen nur, wenn sie wörtlich auf der Seite stehen. Beides prüft `npm run check`.
- Seitenwechsel ohne Neuladen (`ClientRouter`) hat Folgen: Ein `is:inline`-Skript läuft nur beim ersten Aufruf, für jeden Seitenaufruf braucht es `data-astro-rerun`. Formulare brauchen `data-astro-reload`, auch wenn ein eigenes Skript sie sendet, sonst schickt der Router sie zusätzlich ab. Ein eingebetteter Rahmen (iframe, etwa ein Player) überlebt den Wechsel nur mit eigenem Tausch des Seiteninhalts, siehe `lessons.md`.
- Astro 7 streicht den Zeilenumbruch zwischen Text und einem Element wie `<a>` oder `<strong>`. Soll dort ein Abstand stehen, kommt `{' '}` ans Zeilenende.
- Was beim Build feststeht, wird beim Build geholt. Nichts zur Laufzeit von fremden Servern laden, ohne den Datenschutz zu prüfen.
- Zahlen und Listen, die sich ändern, stehen in `src/data/`, nie von Hand im Text.
- Jede Seite nutzt ein Layout aus `src/layouts/`. Keine Seite baut eigene Navigation oder eigenen Footer.

## Gestaltung

- `DESIGN.md` ist Gesetz. Farben und Schriften im Code nur aus den Tokens dort. Weicht der Code ab, ist der Code falsch.
- Neue Farbe, Schrift oder neuer Baustein: zuerst in `DESIGN.md`, nach Freigabe in den Code.
- Vor dem Merge: Screenshot der geänderten Seite auf 390 px Breite und auf Desktop.
- Hinter einem Video liegt nur sein erstes Bild. So fällt es nicht auf, wenn das Video nicht startet.

## Texte

- Sprache: <Deutsch>. Anrede: <du oder Sie>.
- Fakten nur aus <Quelle, etwa Briefing oder Website des Kunden>. Fehlt eine Angabe: Frage in `fragen.md`. Nichts erfinden.

## Daten

- Keine Zugangsdaten, Tokens oder personenbezogenen Daten im Repo. Schlüssel nur als Umgebungsvariable.
- Tracking lädt erst nach Einwilligung.

## Ablage

- `src/`, `public/`: die Website
- `stand.md`: wo das Projekt gerade steht, neu geschrieben am Ende jeder Session
- `DESIGN.md`, `lessons.md`, `fragen.md`: Projektwissen
- `scripts/pruefen.mjs`: macht Regeln zu Prüfungen
- `scripts/smoke.mjs`: öffnet nach dem Build jede Seite im Browser
- `scripts/sitemap.mjs`: schreibt nach dem Build die Sitemap
- `netlify.toml`: Build, Deploy-Regel, Header
- `.github/workflows/pruefen.yml`: prüft jeden Pull Request
- `.claude/skills/`: wiederkehrende Abläufe als Skill

## Änderungen an dieser Datei

- Eine neue Regel kommt mit Datum und Anlass, meist aus `lessons.md`.
- Datum oben nachziehen.
- Die Datei bleibt kurz. Bedienwissen und Historie gehören in eigene Dateien, hier steht ein Verweis.
