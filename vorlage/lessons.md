# Lessons

Jede Korrektur wird hier ein Eintrag, mit Beleg. Nur was im Projekt passiert ist, keine allgemeinen Tipps.

Status:

- `offen`: einmal passiert.
- `bestätigt`: Jemand hat die Regel bestätigt, oder sie ist ein zweites Mal passiert.
- `übernommen in <datei>`: steht jetzt als Regel in `CLAUDE.md`, `DESIGN.md` oder als Prüfung in `scripts/pruefen.mjs`. Der Eintrag bleibt stehen.

Claude liest vor jeder Session alle Einträge mit Status `offen` oder `bestätigt`.

## Vorlage

```
### L-000 · Kurztitel
- Datum: TT.MM.JJJJ
- Beleg: Seite, Datei oder Commit
- Was passiert ist: ein Satz
- Regel: ein Satz im Imperativ
- Status: offen
```

## Einträge

### L-001 · Feste Weiterleitungen nicht mit Astro.redirect
- Datum: <beim Kopieren ersetzen oder Eintrag löschen>
- Beleg: Beispiel aus einem anderen Projekt. Die Startseite leitete nach Sprache weiter und zeigte vorher zwei Sekunden „Redirecting from …“.
- Was passiert ist: `Astro.redirect` baut für statische Seiten eine Zwischenseite mit Wartezeit.
- Regel: Feste Weiterleitungen in `netlify.toml` oder `public/_redirects` eintragen.
- Status: übernommen in `CLAUDE.md` und `scripts/pruefen.mjs`

### L-002 · Nach einem Umzug der Adressen jeden Link prüfen
- Datum: <beim Kopieren ersetzen oder Eintrag löschen>
- Beleg: Beispiel aus einem anderen Projekt. Alle Seiten zogen in einen Sprachordner um, dazu kamen 20 Weiterleitungen. Das Skript prüfte 12 Seiten, 238 interne Verweise und alle Weiterleitungen. Absichtlich eingebaute Fehler hat es alle gefunden.
- Was passiert ist: Bei vielen geänderten Adressen sieht niemand mehr von Hand, ob jeder Link, jeder Anker und jede Weiterleitung ein Ziel hat.
- Regel: Nach jedem Build `npm run check` laufen lassen, nach dem Deploy die Weiterleitungen mit `curl -I` ansehen.
- Status: übernommen in `CLAUDE.md` und `scripts/pruefen.mjs` (Regel `links`)

### L-003 · Ein Player überlebt den Seitenwechsel nur ohne Umweg
- Datum: <beim Kopieren ersetzen oder Eintrag löschen>
- Beleg: Beispiel aus einem anderen Projekt mit Musikplayer am unteren Rand und `ClientRouter` (Astro 5.18). Gelesen in `astro/dist/transitions/swap-functions.js`, gemessen im Browser.
- Was passiert ist: Auch mit `transition:persist` brach die Musik beim Seitenwechsel ab. Astro ersetzt den ganzen `<body>` und hängt bewahrte Elemente danach wieder ein. Ein Rahmen (iframe) lädt dabei neu.
- Regel: Soll ein Rahmen den Seitenwechsel überleben, in `astro:before-swap` ein eigenes `event.swap` setzen, das nur den übrigen Seiteninhalt tauscht und den Rahmen stehen lässt. Danach im Browser prüfen, dass es nach drei Wechseln derselbe Rahmen ist.
- Status: übernommen in `CLAUDE.md`, Abschnitt Astro

### L-004 · Ein Merge-Commit löst trotz [skip netlify] einen Deploy aus
- Datum: <beim Kopieren ersetzen oder Eintrag löschen>
- Beleg: Beispiel aus einem anderen Projekt, dreimal in drei Wochen. Jeder Commit auf dem Branch trug den Zusatz, der Merge-Commit obenauf nicht. Netlify baute. Umgekehrt blieb einmal ein gewollter Deploy aus, weil der Zusatz als Zitat im Nachrichtentext stand.
- Was passiert ist: Netlify liest die oberste Commit-Nachricht, und `git merge` schreibt seine eigene.
- Regel: Was keinen Deploy auslösen soll, über `ignore` in `netlify.toml` regeln. Den Zusatz nur setzen, wenn eine Änderung an der Website warten soll.
- Status: übernommen in `netlify.toml` und `CLAUDE.md`

### L-005 · Das Datum in der Sitemap muss stimmen
- Datum: <beim Kopieren ersetzen oder Eintrag löschen>
- Beleg: Drei andere Projekte, alle am selben Tag umgestellt. Google schreibt in seiner Doku, dass es `lastmod` nur nutzt, wenn die Angabe nachweislich stimmt.
- Was passiert ist: Mit dem Tag des Builds als Datum gilt nach jedem Deploy jede Seite als geändert. Die Angabe ist dann wertlos.
- Regel: Das Datum kommt aus git, vom letzten Commit am Inhalt der Seite. Layout und Navigation zählen nicht. Ist es unsicher, fehlt es.
- Status: übernommen in `scripts/sitemap.mjs` und `scripts/pruefen.mjs` (Regel `sitemap`)

### L-006 · Der Router schickt Formulare selbst ab
- Datum: <beim Kopieren ersetzen oder Eintrag löschen>
- Beleg: Beispiel aus einem anderen Projekt mit `ClientRouter`. Ein Anfrageformular, das ein eigenes Skript sendet.
- Was passiert ist: Das Skript zeigte die Fehlermeldung, danach schickte der Router das Formular trotzdem als Seitenaufruf ab, mit allen Feldern in der Adresse.
- Regel: Formulare, die ein Skript sendet, bekommen `data-astro-reload`. Der Zuhörer läuft in der Capture-Phase und ruft `stopImmediatePropagation` auf.
- Status: übernommen in `CLAUDE.md`, Abschnitt Astro

### L-007 · Hinter einem Video liegt sein erstes Bild
- Datum: <beim Kopieren ersetzen oder Eintrag löschen>
- Beleg: Beispiel aus einem anderen Projekt. Auf dem iPhone startete der Clip im Kopf nach einem Seitenwechsel nicht, zu sehen war das Foto dahinter.
- Was passiert ist: Hinter dem Clip lag ein anderes Motiv. Startet das Video nicht, fällt das sofort auf.
- Regel: Als `poster` und Hintergrund nur das erste Bild des Clips nehmen. `muted` und `playsinline` auch im Skript setzen.
- Status: übernommen in `CLAUDE.md`, Abschnitt Gestaltung

### L-008 · Text und Link kleben aneinander
- Datum: <beim Kopieren ersetzen oder Eintrag löschen>
- Beleg: Zweimal passiert, in einem anderen Projekt beim Umzug auf Astro 7 und im Baukasten selbst. Im Browser stand „von Google.Datenschutz“.
- Was passiert ist: Der Link stand im Code in einer eigenen Zeile. Astro 7 streicht solche Zeilenumbrüche ab Werk (`compressHTML: 'jsx'`).
- Regel: `{' '}` ans Ende der Zeile vor dem Element setzen. Wer eine ältere Website umzieht und viele solche Stellen hat, setzt `compressHTML: true` in `astro.config`.
- Status: übernommen in `CLAUDE.md`, Abschnitt Astro
