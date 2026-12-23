#!/usr/bin/env node
// Schreibt dist/sitemap.xml aus dem fertigen Build, mit echtem Änderungsdatum je Seite.
// Läuft als postbuild nach jedem `npm run build`. Nie von Hand pflegen.
//
//   node scripts/sitemap.mjs            Projekt im aktuellen Ordner
//   node scripts/sitemap.mjs <ordner>   anderes Projekt
//
// Node 18 oder neuer, keine Pakete. Ersetzt @astrojs/sitemap. Liegt schon eine
// sitemap-index.xml in dist/, schreibt das Skript nichts und sagt es.
//
// Welche Seiten: jede HTML-Datei in dist/ ohne noindex, 404.html nie. Neue Seiten kommen von allein dazu.
//   loc       der Canonical der Seite. Ohne Canonical: `site` aus astro.config plus Pfad.
//   hreflang  die <link rel="alternate" hreflang> der Seite
//   lastmod   der Tag, an dem sich der Inhalt der Seite zuletzt geändert hat, aus git
//
// Google wertet lastmod nur aus, wenn es nachweislich stimmt. Darum zählt nie der Tag des
// Builds, sondern der letzte Commit auf:
//   feste Seite       die Datei unter src/pages/ und was sie aus src/content/ oder src/data/ importiert
//   Seite aus einer Sammlung ([slug].astro mit getCollection)   die eine Inhaltsdatei dazu
//   Liste (feste Seite mit getCollection)   dazu der Tag, an dem zuletzt ein Eintrag kam oder ging
// Layout, Navigation und Styles zählen nicht, sonst trägt nach jeder kleinen Änderung jede
// Seite ein neues Datum. Ist ein Datum nicht sicher bekannt, fehlt es. Lieber keins als ein falsches.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Daten, die auf jeder Seite stehen. Sie bestimmen nicht den Stand einer einzelnen Seite.
const GILT_FUER_ALLE = ['src/data/navigation.json', 'src/data/site.ts'];

// Seiten, deren Text in einem Baustein steht, zum Beispiel
// { 'src/pages/ueber.astro': ['src/components/Lebenslauf.astro'] }
const TEXT_IN = {};

// Commits, die viele Seiten berühren und nur die Gestaltung ändern (Anfang des Hashes reicht).
const NUR_GESTALTUNG = [];

const ROOT = path.resolve(process.argv[2] || process.cwd());
const DIST = path.join(ROOT, 'dist');
const SEITEN = path.join(ROOT, 'src', 'pages');
const INHALT = path.join(ROOT, 'src', 'content');
const HEUTE = new Date().toISOString().slice(0, 10);

if (!fs.existsSync(DIST)) {
  console.error(`Kein Build in ${DIST}. Erst npm run build.`);
  process.exit(2);
}
if (fs.existsSync(path.join(DIST, 'sitemap-index.xml'))) {
  console.log('sitemap: dist/sitemap-index.xml ist schon da (@astrojs/sitemap), nichts geschrieben. Eine von beiden reicht.');
  process.exit(0);
}

const relativ = (p) => path.relative(ROOT, p).split(path.sep).join('/');

function alleDateien(ordner) {
  if (!fs.existsSync(ordner)) return [];
  return fs.readdirSync(ordner, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(ordner, e.name);
    return e.isDirectory() ? alleDateien(p) : [p];
  });
}

// ---- Stand je Datei aus git ----

function git(...args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

// Netlify und GitHub Actions klonen flach. Dann einmal die Historie nachladen, ohne Dateiinhalte.
if (git('rev-parse', '--is-shallow-repository') === 'true') git('fetch', '--unshallow', '--filter=blob:none', '--quiet', 'origin');

// Bleibt der Klon flach, sehen seine ältesten Commits so aus, als hätten sie jede Datei angelegt.
// Ihr Datum sagt nichts, die Datei gilt dann als unbekannt.
const grenze = new Set();
const flach = git('rev-parse', '--git-path', 'shallow');
if (flach && fs.existsSync(path.resolve(ROOT, flach))) {
  for (const h of fs.readFileSync(path.resolve(ROOT, flach), 'utf8').split('\n')) if (h.trim()) grenze.add(h.trim());
}

// Je Datei unter src/ die Commits, neueste zuerst: { hash, tag, art } mit art A (neu), M (geändert), D (gelöscht).
// -c zeigt auch Dateien, die erst ein Merge beim Lösen eines Konflikts geändert hat. Ihre Art hat je Elternteil einen Buchstaben (MM).
const verlauf = new Map();
{
  let hash = '';
  let tag = '';
  const log = git('-c', 'core.quotePath=false', 'log', '-c', '--format=%x01%H %cs', '--name-status', '--no-renames', '--relative', '--', 'src');
  for (const zeile of log.split('\n')) {
    if (zeile.startsWith('\x01')) {
      [hash, tag] = zeile.slice(1).split(' ');
    } else if (zeile.includes('\t')) {
      const [art, datei] = zeile.split('\t');
      if (!verlauf.has(datei)) verlauf.set(datei, []);
      verlauf.get(datei).push({ hash, tag, art });
    }
  }
}

const nurGestaltung = (c) => NUR_GESTALTUNG.some((h) => c.hash.startsWith(h));
const sicher = (c) => (c && !grenze.has(c.hash) && c.tag <= HEUTE ? c.tag : null);

// Letzter Commit, der den Inhalt der Datei geändert hat. null heißt: nicht sicher bekannt.
function dateiStand(datei) {
  const commits = verlauf.get(datei) || [];
  return sicher(commits.find((c) => !nurGestaltung(c)) || commits[commits.length - 1]);
}

// Tag, an dem in einer Sammlung zuletzt eine Datei dazukam oder wegfiel
function listenStand(sammlung) {
  const anfang = `src/content/${sammlung}/`;
  let neuester = null;
  for (const [datei, commits] of verlauf) {
    if (!datei.startsWith(anfang)) continue;
    for (const c of commits) {
      if (/^(A+|D+)$/.test(c.art) && (!neuester || c.tag > neuester.tag)) neuester = c;
    }
  }
  return sicher(neuester);
}

const spaetestes = (tage) => (tage.length && tage.every(Boolean) ? [...tage].sort().pop() : null);

// ---- Von der gebauten Seite zur Quelle ----

const ENDUNGEN = ['.astro', '.md', '.mdx', '.html'];

function festeSeite(route) {
  const name = route || 'index';
  for (const kandidat of [name, `${name}/index`]) {
    for (const e of ENDUNGEN) {
      const p = path.join(SEITEN, kandidat + e);
      if (fs.existsSync(p)) return p;
    }
  }
  return null;
}

// Seiten mit Platzhalter im Namen: [slug].astro, [...pfad].astro, [sprache]/[slug].astro
const dynamisch = alleDateien(SEITEN)
  .filter((p) => p.endsWith('.astro') && relativ(p).includes('['))
  .map((p) => {
    const muster = path.relative(SEITEN, p).split(path.sep).join('/').replace(/\.astro$/, '').replace(/(^|\/)index$/, '');
    const regex = muster.split('/').map((teil) => teil
      .split(/(\[[^\]]+\])/)
      .map((s) => (s.startsWith('[...') ? '.+' : s.startsWith('[') ? '[^/]+' : s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
      .join('')).join('/');
    return { datei: p, regex: new RegExp(`^${regex}$`) };
  });

const sammlungenIn = (datei) => [...new Set([...fs.readFileSync(datei, 'utf8').matchAll(/getCollection\(\s*['"]([\w-]+)['"]/g)].map((m) => m[1]))];

// Die eine Inhaltsdatei zu einer Adresse wie blog/mein-post. Trifft mehr als eine zu: null.
function inhaltsdatei(route, sammlung) {
  const ordner = path.join(INHALT, sammlung);
  const eintraege = alleDateien(ordner).map((p) => ({
    p,
    id: path.relative(ordner, p).split(path.sep).join('/').replace(/\.[^.]+$/, '').replace(/\/index$/, '').toLowerCase(),
  }));
  const teile = route.toLowerCase().split('/');
  for (let i = 0; i < teile.length; i++) {
    const treffer = eintraege.filter((e) => e.id === teile.slice(i).join('/'));
    if (treffer.length) return treffer.length === 1 ? treffer[0].p : null;
  }
  return null;
}

// Was eine feste Seite aus src/content/ und src/data/ importiert, relativ oder über @/ und ~/
function importe(datei) {
  const raus = [];
  for (const [, ziel] of fs.readFileSync(datei, 'utf8').matchAll(/from\s+['"]((?:\.{1,2}|@|~)\/[^'"]+)['"]/g)) {
    const rein = ziel.replace(/\?.*$/, '');
    const abs = /^[@~]\//.test(rein) ? path.join(ROOT, 'src', rein.slice(2)) : path.resolve(path.dirname(datei), rein);
    const da = ['', '.ts', '.js', '.mjs', '.json'].map((e) => abs + e).find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
    if (!da) continue;
    const rel = relativ(da);
    if (/^src\/(content|data)\//.test(rel) && !GILT_FUER_ALLE.includes(rel)) raus.push(rel);
  }
  return raus;
}

function seitenStand(html) {
  const route = path.relative(DIST, html).split(path.sep).join('/').replace(/\.html$/, '').replace(/(^|\/)index$/, '');
  const fest = festeSeite(route);
  if (fest) {
    const rel = relativ(fest);
    const dateien = [rel, ...importe(fest), ...(TEXT_IN[rel] || [])];
    return spaetestes([...dateien.map(dateiStand), ...sammlungenIn(fest).map(listenStand)]);
  }
  for (const d of dynamisch.filter((x) => x.regex.test(route))) {
    const treffer = sammlungenIn(d.datei).map((s) => inhaltsdatei(route, s)).filter(Boolean);
    if (treffer.length) return treffer.length === 1 ? dateiStand(relativ(treffer[0])) : null;
  }
  return null;
}

// ---- Sitemap ----

const config = fs.readdirSync(ROOT).find((f) => /^astro\.config\.(mjs|js|ts|mts)$/.test(f));
const site = config ? (fs.readFileSync(path.join(ROOT, config), 'utf8').match(/^\s*site\s*:\s*['"`](https?:\/\/[^'"`]+)['"`]/m) || [])[1] : null;

const attribut = (tag, name) => (tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`, 'i')) || [])[1];
const xml = (s) => s.replace(/&amp;/g, '&').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const eintraege = [];
const ohneAdresse = [];
for (const datei of alleDateien(DIST).filter((f) => f.endsWith('.html'))) {
  const rel = path.relative(DIST, datei).split(path.sep).join('/');
  if (rel === '404.html' || rel === '404/index.html') continue;
  const kopf = fs.readFileSync(datei, 'utf8').split(/<\/head>/i)[0];
  const metas = kopf.match(/<meta\b[^>]*>/gi) || [];
  if (metas.some((m) => /^(robots|googlebot)$/i.test(attribut(m, 'name') || '') && /noindex|none/i.test(attribut(m, 'content') || ''))) continue;
  // Seiten, die nur weiterleiten, gehören nicht in die Sitemap
  if (metas.some((m) => /^refresh$/i.test(attribut(m, 'http-equiv') || ''))) continue;
  const links = kopf.match(/<link\b[^>]*>/gi) || [];
  const canonical = links.filter((l) => /^canonical$/i.test(attribut(l, 'rel') || '')).map((l) => attribut(l, 'href'))[0];
  const loc = canonical || (site ? new URL('/' + rel.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, ''), site).href : null);
  if (!loc) { ohneAdresse.push('/' + rel); continue; }
  eintraege.push({
    loc,
    lastmod: seitenStand(datei),
    sprachen: links.filter((l) => attribut(l, 'hreflang')).map((l) => ({ lang: attribut(l, 'hreflang'), href: attribut(l, 'href') })),
  });
}

if (!eintraege.length) {
  console.log(`sitemap: nichts geschrieben. ${ohneAdresse.length} Seite(n) ohne Canonical, und in astro.config fehlt \`site: 'https://…'\`.`);
  process.exit(0);
}

// Zwei Dateien mit demselben Canonical ergeben einen Eintrag. Feste Reihenfolge, damit sich zwei Builds vergleichen lassen.
const je = new Map();
for (const e of eintraege) {
  const da = je.get(e.loc);
  if (!da) je.set(e.loc, e);
  else da.lastmod = spaetestes([da.lastmod, e.lastmod]);
}
const liste = [...je.values()].sort((a, b) => (a.loc < b.loc ? -1 : 1));

fs.writeFileSync(path.join(DIST, 'sitemap.xml'), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...liste.map((e) => [
    '  <url>',
    `    <loc>${xml(e.loc)}</loc>`,
    ...(e.lastmod ? [`    <lastmod>${e.lastmod}</lastmod>`] : []),
    ...e.sprachen.map((s) => `    <xhtml:link rel="alternate" hreflang="${xml(s.lang)}" href="${xml(s.href)}" />`),
    '  </url>',
  ].join('\n')),
  '</urlset>',
  '',
].join('\n'));

const ohneDatum = liste.filter((e) => !e.lastmod).map((e) => new URL(e.loc).pathname);
console.log(`sitemap: ${liste.length} Seiten in dist/sitemap.xml${ohneDatum.length ? `, ohne Datum: ${ohneDatum.slice(0, 10).join(', ')}${ohneDatum.length > 10 ? ` und ${ohneDatum.length - 10} weitere` : ''}` : ', alle mit Datum'}.`);
if (ohneAdresse.length) console.log(`sitemap: ohne Canonical übersprungen: ${ohneAdresse.join(', ')}`);
