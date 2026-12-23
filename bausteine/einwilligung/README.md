# Baustein: Einwilligung und Messung

Google Analytics über den Tag Manager, ohne Tool eines Dritten. Bis jemand zustimmt, geht keine Anfrage an Google. Zwei Dateien, keine Pakete.

## Einbauen

1. `src/` aus diesem Ordner ins Projekt kopieren: `cp -r bausteine/einwilligung/src/. ../mein-projekt/src/`
2. Im Layout, vor `</body>`:

   ```astro
   ---
   import Einwilligung from '../components/Einwilligung.astro';
   ---
   <Einwilligung gtm="GTM-XXXXXXX" datenschutz="/datenschutz/" />
   ```

3. In den Footer einen Knopf zum Ändern der Wahl: `<button type="button" data-einwilligung-oeffnen>Einwilligung ändern</button>`
4. Farben und Knöpfe in `Einwilligung.astro` an `DESIGN.md` anpassen. Beide Knöpfe bleiben gleich groß und gleich auffällig.
5. Datenschutzerklärung im selben Pull Request ergänzen. Der Baustein ist Technik, keine Rechtsberatung.

Das übliche Snippet von Google kommt nirgends dazu. Es lädt sofort, auch ohne Einwilligung.

## Ereignisse

```ts
import { melde } from '../scripts/messung';
melde('anfrage', { formular: 'kontakt' });
melde('anfrage', { formular: 'kontakt' }, () => { location.href = '/danke/'; });
```

Ohne Einwilligung sendet `melde` nichts, die Weiterleitung läuft trotzdem.

## Was geprüft ist

`tests/einwilligung.mjs` baut den Baustein ein und klickt ihn im Browser durch:

- Vor der Wahl und nach „Ablehnen“ geht keine Anfrage an einen fremden Server.
- Nach „Zustimmen“ lädt der Tag Manager genau einmal, auch nach dem Neuladen.
- Nach dem Widerruf sind die Cookies `_ga` weg, und der Tag Manager bleibt draußen.
- Mit `ClientRouter` gilt die Wahl auch nach einem Seitenwechsel ohne Neuladen.
