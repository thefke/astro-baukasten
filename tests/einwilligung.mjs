#!/usr/bin/env node
// Klickt den Baustein Einwilligung im Browser durch. Aufruf aus tests/vorlage-testen.sh:
//   node tests/einwilligung.mjs <gebautes Projekt>
// Die Seiten dazu legt das Testskript an: /mess/ und /mess-zwei/ ohne Router, /router/ und /router-zwei/ mit ClientRouter.
// Läuft unter www.beispiel.test, damit Cookies auf der Hauptdomain liegen können wie bei Google Analytics.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const PROJEKT = path.resolve(process.argv[2]);
const DIST = path.join(PROJEKT, 'dist');
const { chromium } = createRequire(path.join(PROJEKT, 'package.json'))('playwright');

const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = path.join(DIST, new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (!fs.existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPEN[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const basis = `http://www.beispiel.test:${server.address().port}`;

const CLOUD = '/opt/pw-browsers/chromium';
const pfad = process.env.CHROMIUM_PFAD || (fs.existsSync(CLOUD) ? CLOUD : '');
const browser = await chromium.launch({
  ...(pfad ? { executablePath: pfad } : {}),
  args: ['--host-resolver-rules=MAP *.beispiel.test 127.0.0.1', '--no-proxy-server'],
});

let fehler = 0;
function pruefe(was, ist, soll) {
  const gut = JSON.stringify(ist) === JSON.stringify(soll);
  if (!gut) fehler++;
  console.log(`${gut ? 'ok     ' : 'FEHLER '} ${was}${gut ? '' : `: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`}`);
}

// Ein frischer Browser je Ablauf. Fremde Anfragen zählt der Test und beantwortet sie leer.
async function ablauf(name, fn) {
  console.log(`\n${name}`);
  const context = await browser.newContext();
  const fremd = [];
  await context.route((url) => url.hostname !== 'www.beispiel.test', (r) => {
    fremd.push(r.request().url());
    return r.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => pruefe(`kein Skriptfehler (${e.message})`, false, true));
  const auf = async (url) => { await page.goto(basis + url, { waitUntil: 'load' }); await page.waitForTimeout(100); };
  await fn({ page, context, fremd, auf, leiste: page.locator('#einwilligung') });
  await context.close();
}

try {
  await ablauf('Ablehnen', async ({ page, fremd, auf, leiste }) => {
    await auf('/mess/');
    pruefe('Leiste steht da', await leiste.isVisible(), true);
    pruefe('vor der Wahl keine fremde Anfrage', fremd, []);
    pruefe('Text und Link kleben nicht aneinander', /Google\. Datenschutz/.test(await leiste.innerText()), true);
    const [a, b] = await page.locator('[data-einwilligung]').evaluateAll((k) => k.map((x) => {
      const s = getComputedStyle(x);
      return [Math.round(x.offsetHeight), Math.round(x.offsetWidth), s.color, s.backgroundColor, s.borderColor, s.fontWeight];
    }));
    pruefe('beide Knöpfe sehen gleich aus', a, b);
    pruefe('ohne Wahl läuft eine Weiterleitung trotzdem', await page.evaluate(() => new Promise((ok) => { window.melde('anfrage', {}, () => ok('weiter')); })), 'weiter');
    await page.click('[data-einwilligung="nein"]');
    pruefe('Leiste ist weg', await leiste.isVisible(), false);
    await auf('/mess-zwei/');
    pruefe('Wahl gilt auf der nächsten Seite', await leiste.isVisible(), false);
    pruefe('nach Ablehnen keine fremde Anfrage', fremd, []);
  });

  await ablauf('Zustimmen und widerrufen', async ({ page, context, fremd, auf, leiste }) => {
    await auf('/mess/');
    await page.click('[data-einwilligung="ja"]');
    await page.waitForTimeout(200);
    pruefe('Tag Manager lädt einmal', fremd, ['https://www.googletagmanager.com/gtm.js?id=GTM-TEST123']);
    const ereignisse = await page.evaluate(() => {
      window.melde('anfrage', { formular: 'kontakt' });
      window.melde('klick', { ziel: 'karte' });
      return window.dataLayer.slice(-2).map((e) => [e.event, e.formular ?? null, e.ziel ?? null, 'formular' in e]);
    });
    pruefe('Ereignis trägt keinen Wert vom letzten Mal', ereignisse, [['anfrage', 'kontakt', null, true], ['klick', null, 'karte', true]]);
    fremd.length = 0;
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(200);
    pruefe('nach dem Neuladen wieder genau einmal', fremd.length, 1);

    await context.addCookies([
      { name: '_ga', value: '1', domain: '.beispiel.test', path: '/' },
      { name: '_ga_ABC', value: '1', domain: 'www.beispiel.test', path: '/' },
      { name: 'sprache', value: 'de', domain: 'www.beispiel.test', path: '/' },
    ]);
    await page.click('[data-einwilligung-oeffnen]');
    pruefe('Knopf im Footer öffnet die Leiste', await leiste.isVisible(), true);
    fremd.length = 0;
    await Promise.all([page.waitForEvent('load'), page.click('[data-einwilligung="nein"]')]);
    await page.waitForTimeout(200);
    pruefe('nach dem Widerruf sind nur die Google-Cookies weg', (await context.cookies()).map((c) => c.name), ['sprache']);
    pruefe('nach dem Widerruf lädt nichts mehr', fremd, []);
    pruefe('Leiste bleibt zu', await leiste.isVisible(), false);
  });

  await ablauf('Seitenwechsel ohne Neuladen (ClientRouter)', async ({ page, fremd, auf, leiste }) => {
    await auf('/router/');
    await page.evaluate(() => { window.derselbeAufruf = true; });
    await page.click('a[href="/router-zwei/"]');
    await page.waitForURL('**/router-zwei/');
    await page.waitForTimeout(300);
    pruefe('Wechsel ohne Neuladen', await page.evaluate(() => window.derselbeAufruf === true), true);
    pruefe('ohne Wahl steht die Leiste auch nach dem Wechsel', await leiste.isVisible(), true);
    pruefe('noch keine fremde Anfrage', fremd, []);
    await page.click('[data-einwilligung="ja"]');
    await page.click('a[href="/router/"]');
    await page.waitForURL('**/router/');
    await page.waitForTimeout(300);
    pruefe('nach dem Wechsel zurück bleibt die Leiste weg', await leiste.isVisible(), false);
    pruefe('Tag Manager lädt über beide Seiten einmal', fremd.length, 1);
  });
} finally {
  await browser.close();
  server.close();
}

console.log(`\nEinwilligung: ${fehler ? `${fehler} Fehler` : 'alles in Ordnung'}.`);
process.exit(fehler ? 1 : 0);
