// Messung mit dem Google Tag Manager, nur nach Einwilligung.
// Die Wahl liegt im Speicher des Browsers (localStorage), nicht in einem Cookie.

const SCHLUESSEL = 'einwilligung';
export type Wahl = 'ja' | 'nein' | null;

const w = window as Window & { dataLayer?: Record<string, unknown>[] };

export function wahl(): Wahl {
  try {
    const v = localStorage.getItem(SCHLUESSEL);
    return v === 'ja' || v === 'nein' ? v : null;
  } catch {
    return null;
  }
}

export function speichere(v: 'ja' | 'nein') {
  try { localStorage.setItem(SCHLUESSEL, v); } catch { /* Speicher gesperrt: Die Leiste kommt auf der nächsten Seite wieder. */ }
}

let geladen = false;

/** Lädt den Tag Manager, einmal je Besuch. Ohne Einwilligung passiert nichts. */
export function ladeGtm(id?: string) {
  if (geladen || !id || wahl() !== 'ja') return;
  geladen = true;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
  document.head.append(s);
}

/** Entfernt die Cookies von Google Analytics (_ga, _ga_…) auf dieser Domain und jeder Domain darüber. */
export function loescheCookies() {
  const teile = location.hostname.split('.');
  const domains = ['', ...teile.slice(0, -1).map((_, i) => teile.slice(i).join('.'))];
  for (const c of document.cookie.split(';')) {
    const name = c.split('=')[0].trim();
    if (!/^_ga(_|$)/.test(name)) continue;
    for (const d of domains) document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`;
  }
}

const bekannt = new Set<string>();

/**
 * Meldet ein Ereignis an den Tag Manager, zum Beispiel melde('anfrage', { formular: 'kontakt' }).
 * Ohne Einwilligung passiert nichts.
 * weiter: läuft, sobald das Ereignis verschickt ist, spätestens nach 1,5 Sekunden, und auch ohne Einwilligung.
 * Gedacht für Weiterleitungen nach dem Absenden eines Formulars.
 */
export function melde(event: string, werte: Record<string, string> = {}, weiter?: () => void) {
  if (!geladen || wahl() !== 'ja') { weiter?.(); return; }
  let fertig = false;
  const los = () => { if (!fertig) { fertig = true; weiter?.(); } };
  // Der Tag Manager merkt sich Werte. Was diesmal fehlt, wird geleert, sonst trägt das Ereignis den Wert vom letzten Mal.
  Object.keys(werte).forEach((k) => bekannt.add(k));
  const leer = Object.fromEntries([...bekannt].map((k) => [k, undefined]));
  w.dataLayer!.push({ ...leer, ...werte, event, ...(weiter ? { eventCallback: los, eventTimeout: 1200 } : {}) });
  if (weiter) setTimeout(los, 1500);
}
