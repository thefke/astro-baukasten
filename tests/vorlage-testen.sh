#!/usr/bin/env bash
# Testet die Vorlage wie ein neues Projekt und läuft bei jeder Änderung am Baukasten
# (.github/workflows/vorlage-testen.yml).
#
# Zuerst ein minimales Astro-Projekt aus tests/projekt/ (wie „npm create astro“ mit Template
# minimal), Vorlage hinein, Schritte aus der README. Danach fünf Teile, jeder auf einer eigenen
# Kopie, alle gleichzeitig:
#
#   sauber        dieselben Befehle wie die Action der Vorlage: check und smoke, beides grün
#   fehler        absichtliche Fehler: Jede Regel aus pruefen.mjs und smoke.mjs muss anschlagen,
#                 astro check muss einen Typfehler finden
#   sitemap       ein Projekt mit Git-Verlauf: stimmt das Änderungsdatum je Seite?
#   deploy        die ignore-Regel aus netlify.toml: Was löst einen Deploy aus, was nicht?
#   einwilligung  der Baustein, im Browser durchgeklickt (tests/einwilligung.mjs)
#
#   bash tests/vorlage-testen.sh [arbeitsordner]            der Ordner muss leer sein oder fehlen
#   TEILE="sitemap deploy" bash tests/vorlage-testen.sh     nur einzelne Teile
#
# Der Test löscht nichts außerhalb seiner Testseiten. Ohne Angabe legt er einen Ordner unter /tmp an.
# Liegt Chromium schon bereit: CHROMIUM_PFAD=/pfad/zu/chromium bash tests/vorlage-testen.sh
# In Cloud-Sessions von Claude Code findet es der Test selbst.

set -euo pipefail

BAUKASTEN="$(cd "$(dirname "$0")/.." && pwd)"
ARBEIT="${1:-$(mktemp -d)}"
TEILE="${TEILE:-sauber fehler sitemap deploy einwilligung}"

if [ -d "$ARBEIT" ] && [ -n "$(ls -A "$ARBEIT")" ]; then
  echo "$ARBEIT ist nicht leer. Bitte einen neuen Ordner angeben."
  exit 2
fi
mkdir -p "$ARBEIT/projekt"
ARBEIT="$(cd "$ARBEIT" && pwd)"

if [ -z "${CHROMIUM_PFAD:-}" ] && [ -x /opt/pw-browsers/chromium ]; then
  export CHROMIUM_PFAD=/opt/pw-browsers/chromium
fi

nein() { echo "TEST FEHLGESCHLAGEN: $*"; exit 1; }

# Erwartet einen Exit-Code ungleich 0 und jede genannte Regel als [regel] in der Ausgabe.
rot() {
  local befehl="$1" code
  shift
  set +e
  LETZTE_AUSGABE="$(bash -c "$befehl" 2>&1)"
  code=$?
  set -e
  tail -n 20 <<<"$LETZTE_AUSGABE"
  [ "$code" -ne 0 ] || nein "'$befehl' hätte rot sein müssen."
  local regel
  for regel in "$@"; do
    grep -qF "[$regel]" <<<"$LETZTE_AUSGABE" || nein "Regel $regel hat nicht angeschlagen."
  done
  echo "-> rot, wie erwartet${*:+: $*}"
}

meldet() { grep -qF "$1" <<<"$LETZTE_AUSGABE" || nein "Es fehlt der Befund: $1"; }

# ---------------------------------------------------------------- sauber
teil_sauber() {
  npm run check
  npm run smoke
}

# ---------------------------------------------------------------- fehler
teil_fehler() {
  echo "-- pruefen.mjs"
  cat > src/pages/fehler-pruefen.astro <<'ASTRO'
---
if (Astro.url.pathname === '/nie/') return Astro.redirect('/');
---
<html lang="de">
  <head>
    <title>Fehler</title>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter" />
  </head>
  <body>
    <h1>Fehler</h1>
    <p style="color: #123456">Ein Satz — mit Einschub.</p>
  </body>
</html>
ASTRO
  rot "node scripts/pruefen.mjs" farben weiterleitungen google-fonts gedankenstriche
  rm src/pages/fehler-pruefen.astro

  echo
  echo "-- astro check"
  echo "export const zahl: number = 'kein Text';" > src/fehler.ts
  rot "npx astro check"
  rm src/fehler.ts

  echo
  echo "-- Build mit kaputten Seiten: pruefen.mjs (Links, Schema) und smoke.mjs (Browser)"
  cat > src/pages/kaputt-link.astro <<'ASTRO'
<html lang="de"><head><title>Link</title></head><body><h1>Link</h1><a href="/gibt-es-nicht/">Weg</a></body></html>
ASTRO
  cat > src/pages/kaputt-bild.astro <<'ASTRO'
<html lang="de"><head><title>Bild</title></head><body><h1>Bild</h1><img src="/fehlt.png" alt="Fehlt" /></body></html>
ASTRO
  cat > src/pages/kaputt-h1.astro <<'ASTRO'
<html lang="de"><head><title>Zwei Überschriften</title></head><body><h1>Eins</h1><h1>Zwei</h1></body></html>
ASTRO
  cat > src/pages/kaputt-mobil.astro <<'ASTRO'
<html lang="de"><head><meta name="viewport" content="width=device-width" /><title>Breit</title></head><body><h1>Breit</h1><div style="width: 2000px">Zu breit</div></body></html>
ASTRO
  cat > src/pages/kaputt-skript.astro <<'ASTRO'
<html lang="de"><head><title>Skript</title></head><body><h1>Skript</h1><script is:inline>throw new Error('absichtlich');</script></body></html>
ASTRO
  cat > src/pages/kaputt-schema.astro <<'ASTRO'
---
const daten = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebPage', author: { '@id': '#niemand' }, about: { '@id': 'https://www.wikidata.org/entity/Q64' } },
    { '@type': 'FAQPage', mainEntity: [
      { '@type': 'Question', name: 'Steht diese Frage auf der Seite?', acceptedAnswer: { '@type': 'Answer', text: 'Ja.' } },
      { '@type': 'Question', name: 'Fehlt diese Frage auf der Seite?', acceptedAnswer: { '@type': 'Answer', text: 'Ja.' } },
    ] },
  ],
};
---
<html lang="de"><head><title>Schema</title>
<script is:inline type="application/ld+json" set:html={JSON.stringify(daten)} />
<script is:inline type="application/ld+json" set:html={'{"@type": "Organization",}'} />
</head><body><h1>Schema</h1><details><summary>Steht <em>diese Frage</em> auf der Seite?</summary><p>Ja.</p></details></body></html>
ASTRO
  echo "/alt/ /auch-weg/ 301" > public/_redirects
  npm run build
  rot "node scripts/pruefen.mjs" links schema
  meldet "kein gültiges JSON"
  meldet "ohne Knoten auf derselben Seite: #niemand"
  meldet "nicht auf der Seite: Fehlt diese Frage auf der Seite?"
  if grep -qE "wikidata|nicht auf der Seite: Steht diese" <<<"$LETZTE_AUSGABE"; then nein "Falscher Befund der Regel schema."; fi
  rot "node scripts/smoke.mjs" laden inhalt mobil
  meldet "Skriptfehler: absichtlich"
  meldet "Datei fehlt (404): /fehlt.png"
}

# ---------------------------------------------------------------- sitemap
git_anlegen() {
  git init -q -b main .
  git config user.name Test
  git config user.email test@beispiel.test
  git config commit.gpgsign false
}

einchecken() { # datum, nachricht
  git add -A
  GIT_AUTHOR_DATE="$1T12:00:00Z" GIT_COMMITTER_DATE="$1T12:00:00Z" git commit -qm "$2"
}

# Das lastmod der Seite, „ohne“ wenn keins da ist, „fehlt“ wenn die Seite nicht in der Sitemap steht
datum() {
  node -e '
    const t = require("fs").readFileSync("dist/sitemap.xml", "utf8");
    const u = t.split("<url>").find((x) => x.includes("<loc>https://beispiel.test" + process.argv[1] + "</loc>"));
    console.log(u ? (u.match(/<lastmod>(.*?)</) || [0, "ohne"])[1] : "fehlt");' "$1"
}

ist_datum() { # pfad, erwartet, warum
  local ist
  ist="$(datum "$1")"
  [ "$ist" = "$2" ] || nein "$3: $1 hat $ist, erwartet $2"
  echo "ok      $1 $2 ($3)"
}

teil_sitemap() {
  git_anlegen
  cat > astro.config.mjs <<'JS'
import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://beispiel.test',
});
JS
  mkdir -p src/content/blog src/data src/layouts src/pages/blog
  cat > src/content.config.ts <<'TS'
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
export const collections = { blog: defineCollection({ loader: glob({ pattern: '**/*.md', base: './src/content/blog' }) }) };
TS
  echo '{"start": "Start"}' > src/data/navigation.json
  echo '{"preis": 1}' > src/data/preise.json
  cat > src/layouts/Seite.astro <<'ASTRO'
---
import navigation from '../data/navigation.json';
const { titel, noindex = false } = Astro.props;
---
<html lang="de"><head><title>{titel}</title>
<link rel="canonical" href={new URL(Astro.url.pathname, Astro.site)} />
{noindex && <meta name="robots" content="noindex, follow" />}
</head><body><a href="/">{navigation.start}</a><h1>{titel}</h1><slot /></body></html>
ASTRO
  cat > src/pages/preise.astro <<'ASTRO'
---
import Seite from '../layouts/Seite.astro';
import preise from '../data/preise.json';
import navigation from '../data/navigation.json';
---
<Seite titel="Preise">{preise.preis} {navigation.start}</Seite>
ASTRO
  cat > src/pages/danke.astro <<'ASTRO'
---
import Seite from '../layouts/Seite.astro';
---
<Seite titel="Danke" noindex>Danke</Seite>
ASTRO
  cat > src/pages/blog/index.astro <<'ASTRO'
---
import { getCollection } from 'astro:content';
import Seite from '../../layouts/Seite.astro';
const posts = await getCollection('blog');
---
<Seite titel="Blog">{posts.map((p) => <a href={`/blog/${p.id}/`}>{p.id}</a>)}</Seite>
ASTRO
  cat > 'src/pages/blog/[slug].astro' <<'ASTRO'
---
import { getCollection, render } from 'astro:content';
import Seite from '../../layouts/Seite.astro';
export async function getStaticPaths() {
  return (await getCollection('blog')).map((post) => ({ params: { slug: post.id }, props: { post } }));
}
const { Content } = await render(Astro.props.post);
---
<Seite titel={Astro.params.slug}><Content /></Seite>
ASTRO
  echo "Text eins" > src/content/blog/eins.md
  einchecken 2026-01-10 "Start"
  echo "Text zwei" > src/content/blog/zwei.md
  einchecken 2026-02-01 "Neuer Artikel"
  echo "Text eins, neu" > src/content/blog/eins.md
  einchecken 2026-03-01 "Artikel eins geändert"
  echo '{"preis": 2}' > src/data/preise.json
  einchecken 2026-04-01 "Preis geändert"

  # Zwei Branches ändern dieselbe Zeile, der Merge löst den Konflikt mit einem dritten Text.
  git checkout -q -b seite
  echo "Text zwei vom Branch" > src/content/blog/zwei.md
  einchecken 2026-04-10 "Artikel zwei auf dem Branch"
  git checkout -q main
  echo "Text zwei von main" > src/content/blog/zwei.md
  einchecken 2026-04-11 "Artikel zwei auf main"
  git merge -q seite >/dev/null 2>&1 || true
  echo "Text zwei, zusammengeführt" > src/content/blog/zwei.md
  einchecken 2026-04-20 "Merge"

  sed 's/<h1>/<h1 class="gross">/' src/layouts/Seite.astro > ../seite.neu && cp ../seite.neu src/layouts/Seite.astro
  echo '{"start": "Zur Startseite"}' > src/data/navigation.json
  einchecken 2026-05-01 "Layout und Navigation"

  npm run build
  echo
  ist_datum / 2026-01-10 "Layout und Navigation zählen nicht"
  ist_datum /ueber/ 2026-01-10 "feste Seite"
  ist_datum /preise/ 2026-04-01 "Daten der Seite"
  ist_datum /blog/ 2026-02-01 "Liste: letzter neuer Eintrag"
  ist_datum /blog/eins/ 2026-03-01 "Artikel aus der Sammlung"
  ist_datum /blog/zwei/ 2026-04-20 "Änderung erst im Merge"
  ist_datum /danke/ fehlt "noindex"
  node scripts/pruefen.mjs

  echo
  echo "-- flacher Klon wie bei Netlify"
  local quelle="$PWD"
  git clone -q --depth 1 "file://$quelle" ../sitemap-flach
  cp -R dist ../sitemap-flach/dist
  cd ../sitemap-flach
  git remote set-url origin file:///gibt/es/nicht
  node scripts/sitemap.mjs
  ist_datum /blog/eins/ ohne "Verlauf nicht erreichbar, lieber kein Datum"
  git remote set-url origin "file://$quelle"
  node scripts/sitemap.mjs
  ist_datum /blog/eins/ 2026-03-01 "Verlauf nachgeladen"
  cd "$quelle"

  echo
  echo "-- kaputte Sitemap: Die Regel sitemap muss anschlagen"
  node -e '
    const fs = require("fs");
    let t = fs.readFileSync("dist/sitemap.xml", "utf8");
    t = t.replace(/ *<url>\s*<loc>https:\/\/beispiel\.test\/preise\/<[\s\S]*?<\/url>\n/, "");
    t = t.replace("2026-02-01", "2099-01-01");
    t = t.replace("</urlset>", "<url><loc>https://beispiel.test/danke/</loc></url></urlset>");
    fs.writeFileSync("dist/sitemap.xml", t);'
  rot "node scripts/pruefen.mjs" sitemap
  meldet "Seite fehlt in der Sitemap: https://beispiel.test/preise/"
  meldet "Seite steht auf noindex: https://beispiel.test/danke/"
  meldet "Datum liegt in der Zukunft: 2099-01-01"
}

# ---------------------------------------------------------------- deploy
# Führt die ignore-Regel aus wie Netlify: Exit 0 heißt überspringen.
erwarte() { # überspringen oder deployen, alter Stand, neuer Stand, was
  local ist=deployen
  if CACHED_COMMIT_REF="$2" COMMIT_REF="$3" bash ../ignore.sh 2>/dev/null; then ist=überspringen; fi
  [ "$ist" = "$1" ] || nein "$4: Netlify würde $ist, erwartet $1"
  echo "ok      $4: $1"
}

teil_deploy() {
  python3 -c 'import tomllib; print(tomllib.load(open("netlify.toml", "rb"))["build"]["ignore"])' > ../ignore.sh
  git_anlegen
  einchecken 2026-01-01 "Start"
  local a b c
  a="$(git rev-parse HEAD)"
  erwarte deployen "$a" "$a" "derselbe Stand noch einmal (Deploy von Hand, Cache geleert)"
  erwarte deployen "" "$a" "erster Deploy"

  echo "Regel" >> CLAUDE.md
  echo "Stand" >> stand.md
  echo "// Kommentar" >> scripts/pruefen.mjs
  einchecken 2026-01-02 "Doku und Skripte"
  b="$(git rev-parse HEAD)"
  erwarte überspringen "$a" "$b" "nur Doku und Skripte"

  git checkout -q -b doku
  echo "Lesson" >> lessons.md
  einchecken 2026-01-03 "Lesson"
  git checkout -q main
  git merge -q --no-ff -m "Merge pull request #1" doku
  c="$(git rev-parse HEAD)"
  erwarte überspringen "$b" "$c" "Merge mit reiner Doku, ohne Zusatz in der Nachricht"

  mkdir -p src/content/blog
  echo "Neuer Artikel" > src/content/blog/neu.md
  einchecken 2026-01-04 "Artikel"
  erwarte deployen "$c" "$(git rev-parse HEAD)" "neuer Artikel als Markdown in src/content"
  c="$(git rev-parse HEAD)"
  echo "Datei" > public/liste.md
  einchecken 2026-01-05 "Download"
  erwarte deployen "$c" "$(git rev-parse HEAD)" "Markdown zum Herunterladen in public"
}

# ---------------------------------------------------------------- einwilligung
testseite() { # datei, titel, link, router ja oder nein
  local import="" tag=""
  if [ "$4" = ja ]; then
    import="import { ClientRouter } from 'astro:transitions';"
    tag="<ClientRouter />"
  fi
  cat > "src/pages/$1.astro" <<ASTRO
---
import Einwilligung from '../components/Einwilligung.astro';
$import
---
<html lang="de"><head><title>$2</title><meta name="viewport" content="width=device-width" />$tag</head><body><h1>$2</h1>
<a href="/$3/">Weiter</a>
<footer><button type="button" data-einwilligung-oeffnen>Einwilligung ändern</button></footer>
<Einwilligung gtm="GTM-TEST123" datenschutz="/ueber/" />
<script>
  import { melde } from '../scripts/messung';
  Object.assign(window, { melde });
</script>
</body></html>
ASTRO
}

teil_einwilligung() {
  cp -R "$BAUKASTEN/bausteine/einwilligung/src/." src/
  testseite mess "Messung" mess-zwei nein
  testseite mess-zwei "Messung zwei" mess nein
  testseite router "Router" router-zwei ja
  testseite router-zwei "Router zwei" router ja
  npm run check
  npm run smoke
  node "$BAUKASTEN/tests/einwilligung.mjs" .
}

# ================================================================ Ablauf

# Drei Stellen nennen die Version, alle müssen dieselbe nennen.
v_log="$(grep -m1 -oE '^## [0-9]+\.[0-9]+\.[0-9]+' "$BAUKASTEN/CHANGELOG.md" | cut -d' ' -f2)"
v_vorlage="$(grep -m1 -oE 'Astro-Baukasten [0-9]+\.[0-9]+\.[0-9]+' "$BAUKASTEN/vorlage/CLAUDE.md" | cut -d' ' -f2)"
v_readme="$(grep -m1 -oE '^## Neu in [0-9]+\.[0-9]+\.[0-9]+' "$BAUKASTEN/README.md" | cut -d' ' -f4)"
if [ -z "$v_log" ] || [ "$v_log" != "$v_vorlage" ] || [ "$v_log" != "$v_readme" ]; then
  nein "Version uneinheitlich: CHANGELOG '$v_log', vorlage/CLAUDE.md '$v_vorlage', README '$v_readme'"
fi
echo "== Astro-Baukasten $v_log"

cp -R "$BAUKASTEN/tests/projekt/." "$ARBEIT/projekt/"
cp -R "$BAUKASTEN/vorlage/." "$ARBEIT/projekt/"
printf 'node_modules\ndist\n.astro\n' > "$ARBEIT/projekt/.gitignore"
cd "$ARBEIT/projekt"

echo "== Projekt in $ARBEIT/projekt"
# README, „So startest du“, Schritt 3
npm pkg set scripts.postbuild="node scripts/sitemap.mjs" scripts.check="astro check && npm run build && node scripts/pruefen.mjs" scripts.smoke="node scripts/smoke.mjs"
npm install --save-dev --no-audit --no-fund @astrojs/check typescript playwright
if [ -z "${CHROMIUM_PFAD:-}" ]; then
  npx playwright install --with-deps chromium
fi

# Eine Kopie je Teil. Die Pakete als harte Links, wo das System sie kann, das spart Zeit und Platz.
# Vor dem ersten Build, damit kein Teil den Zwischenspeicher eines anderen sieht.
kopie="-RP"
touch "$ARBEIT/probe"
if cp -RPl "$ARBEIT/probe" "$ARBEIT/probe-link" 2>/dev/null; then kopie="-RPl"; fi
for teil in $TEILE; do
  mkdir "$ARBEIT/$teil"
  for eintrag in .[!.]* *; do
    [ "$eintrag" = node_modules ] || cp -R "$eintrag" "$ARBEIT/$teil/"
  done
  cp "$kopie" node_modules "$ARBEIT/$teil/node_modules"
done

namen=()
pids=()
for teil in $TEILE; do
  ( cd "$ARBEIT/$teil"; "teil_$teil" ) > "$ARBEIT/$teil.log" 2>&1 &
  namen+=("$teil")
  pids+=("$!")
done

schlecht=""
for i in "${!pids[@]}"; do
  code=0
  wait "${pids[$i]}" || code=$?
  echo
  if [ "$code" -eq 0 ]; then
    echo "================ ${namen[$i]}: grün"
  else
    echo "================ ${namen[$i]}: FEHLGESCHLAGEN (Exit $code)"
    schlecht="$schlecht ${namen[$i]}"
  fi
  cat "$ARBEIT/${namen[$i]}.log"
done

echo
if [ -n "$schlecht" ]; then
  echo "TEST FEHLGESCHLAGEN in:$schlecht"
  exit 1
fi
echo "Alles gut in: $TEILE"
