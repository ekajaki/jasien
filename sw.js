// R-460 (etap A, A5): praca bez zasięgu dla strony Jeziora Jasień. WZORZEC – plik sw.js w wydaniu składa skrypty/wydanie_www.py,
// wstawiając numer wydania i listy plików w miejsca oznaczone podwójnymi podkreśleniami. Nie edytować w repo wydania.
//
// Trzy pamięci:
//   jasien-rdzen-<wydanie>  rdzeń: strona, mapa, dane, kroje – pobierany przy instalacji; stare wydania kasowane przy aktywacji
//   jasien-bieg             to, co turysta już obejrzał (zdjęcia, kod Głębin) oraz pierwsze zdjęcia przystanków dociągane w tle
//   jasien-paczka           „Pobierz na rejs”: wszystkie zdjęcia i model dna – tylko na żądanie (skrypty/www/pwa.js)
// Zasady:
//   strony (HTML: ./ i glebiny/) najpierw sieć, najwyżej 2,5 s; potem kopia z pamięci (i tak odświeżana w tle)
//   pliki z haszem w nazwie   najpierw pamięć – treść pod daną nazwą nigdy się nie zmienia
//   reszta (ikony, manifest)  najpierw sieć, bez sieci kopia
const WYDANIE = '604bf0806a';
const RDZEN = 'jasien-rdzen-' + WYDANIE, BIEG = 'jasien-bieg', PACZKA = 'jasien-paczka';
const LISTA_RDZENIA = ["./","glebiny/","vendor/leaflet.576bf4234c.js","pwa.4e67f99f82.js","img/podklad.1088.3eec9f75f8.webp","intro/plakat.ea3942d783.webp","intro/plakat.360.e783a18249.webp","intro.ccfe755fd6.js","manifest.webmanifest","ikony/ikona-192.png","dane/czas.541cc0f47c.json","dane/epoki.ca8f88df99.json","dane/jasien.9520c72963.json","dane/przekroje.2b45cc8a82.json","dane/teksty_epok.8fbbf7467c.json","kroje/alegreya-kursywa.0d549916d0.woff2","kroje/alegreya-sans-400-kursywa.2d93b3134a.woff2","kroje/alegreya-sans-400.83c787531a.woff2","kroje/alegreya-sans-500.64bd8a019e.woff2","kroje/alegreya-sans-700.1f260c9d01.woff2","kroje/alegreya.764b417130.woff2"];
const ZNANE = new Set(["dane/czas.541cc0f47c.json","dane/epoki.ca8f88df99.json","dane/jasien.9520c72963.json","dane/przekroje.2b45cc8a82.json","dane/teksty_epok.8fbbf7467c.json","drzewa.6126368862.js","glebiny.9c3360d668.js","ikony/apple-touch-icon.png","ikony/ikona-192.png","ikony/ikona-512.png","ikony/ikona-maska-512.png","img/blokdiagram.1100.2bc253da7c.webp","img/blokdiagram.430951e0be.webp","img/czas/bunkier.1280.ed54e2523d.webp","img/czas/bunkier.480.ed54e2523d.webp","img/czas/bunkier.800.ed54e2523d.webp","img/czas/przystan.1280.c69796fdcf.webp","img/czas/przystan.480.c69796fdcf.webp","img/czas/przystan.800.c69796fdcf.webp","img/czas/widok.1280.54ba547a5a.webp","img/czas/widok.480.54ba547a5a.webp","img/czas/widok.800.54ba547a5a.webp","img/czas/wyspa3.1280.a448a59b5d.webp","img/czas/wyspa3.480.a448a59b5d.webp","img/czas/wyspa3.800.a448a59b5d.webp","img/dron/g-1.1280.2a9b82b72c.webp","img/dron/g-1.480.2a9b82b72c.webp","img/dron/g-1.800.2a9b82b72c.webp","img/dron/g-10.1280.b0c6317f23.webp","img/dron/g-10.480.b0c6317f23.webp","img/dron/g-10.800.b0c6317f23.webp","img/dron/g-11.1280.41086ec03c.webp","img/dron/g-11.480.41086ec03c.webp","img/dron/g-11.800.41086ec03c.webp","img/dron/g-12.1280.642782191e.webp","img/dron/g-12.480.642782191e.webp","img/dron/g-12.800.642782191e.webp","img/dron/g-13.1280.43e9b28faa.webp","img/dron/g-13.480.43e9b28faa.webp","img/dron/g-13.800.43e9b28faa.webp","img/dron/g-14.1280.3b9271a491.webp","img/dron/g-14.480.3b9271a491.webp","img/dron/g-14.800.3b9271a491.webp","img/dron/g-15.1280.963f3d80a6.webp","img/dron/g-15.480.963f3d80a6.webp","img/dron/g-15.800.963f3d80a6.webp","img/dron/g-16.480.4f137cbb6a.webp","img/dron/g-16.800.4f137cbb6a.webp","img/dron/g-16.960.4f137cbb6a.webp","img/dron/g-17.1280.ccbb0295b2.webp","img/dron/g-17.480.ccbb0295b2.webp","img/dron/g-17.800.ccbb0295b2.webp","img/dron/g-18.1280.15c13390b8.webp","img/dron/g-18.480.15c13390b8.webp","img/dron/g-18.800.15c13390b8.webp","img/dron/g-2.480.1b7672864f.webp","img/dron/g-2.800.1b7672864f.webp","img/dron/g-2.960.1b7672864f.webp","img/dron/g-3.1280.9d2e4f10f1.webp","img/dron/g-3.480.9d2e4f10f1.webp","img/dron/g-3.800.9d2e4f10f1.webp","img/dron/g-4.1280.c49f1c265a.webp","img/dron/g-4.480.c49f1c265a.webp","img/dron/g-4.800.c49f1c265a.webp","img/dron/g-5.1280.e64bddb37c.webp","img/dron/g-5.480.e64bddb37c.webp","img/dron/g-5.800.e64bddb37c.webp","img/dron/g-6.1280.073a34fe95.webp","img/dron/g-6.480.073a34fe95.webp","img/dron/g-6.800.073a34fe95.webp","img/dron/g-7.1280.b003b5c09a.webp","img/dron/g-7.480.b003b5c09a.webp","img/dron/g-7.800.b003b5c09a.webp","img/dron/g-8.1280.a8a3011e77.webp","img/dron/g-8.480.a8a3011e77.webp","img/dron/g-8.800.a8a3011e77.webp","img/dron/g-9.1280.e94df603dc.webp","img/dron/g-9.480.e94df603dc.webp","img/dron/g-9.800.e94df603dc.webp","img/dron/otwarcie.1280.a9ebe436ac.webp","img/dron/otwarcie.480.a9ebe436ac.webp","img/dron/otwarcie.800.a9ebe436ac.webp","img/dron/otwarcie.jpg","img/dron/r-bunkier.1280.b9a2f1f231.webp","img/dron/r-bunkier.480.b9a2f1f231.webp","img/dron/r-bunkier.800.b9a2f1f231.webp","img/dron/r-mielizna.1280.2438c48c54.webp","img/dron/r-mielizna.480.2438c48c54.webp","img/dron/r-mielizna.800.2438c48c54.webp","img/dron/r-mielizna2.1280.7d8804528f.webp","img/dron/r-mielizna2.480.7d8804528f.webp","img/dron/r-mielizna2.800.7d8804528f.webp","img/dron/r-most.1280.32bd92a6cc.webp","img/dron/r-most.480.32bd92a6cc.webp","img/dron/r-most.800.32bd92a6cc.webp","img/dron/r-most2.1280.6bf741d250.webp","img/dron/r-most2.480.6bf741d250.webp","img/dron/r-most2.800.6bf741d250.webp","img/dron/r-pierwsza-kajak.1280.9929964544.webp","img/dron/r-pierwsza-kajak.480.9929964544.webp","img/dron/r-pierwsza-kajak.800.9929964544.webp","img/dron/r-pn-wyspy.1280.449bd334db.webp","img/dron/r-pn-wyspy.480.449bd334db.webp","img/dron/r-pn-wyspy.800.449bd334db.webp","img/dron/r-polnoc.1280.bf4eda3c79.webp","img/dron/r-polnoc.480.bf4eda3c79.webp","img/dron/r-polnoc.800.bf4eda3c79.webp","img/dron/r-smazalnia.1280.1b6e848c57.webp","img/dron/r-smazalnia.480.1b6e848c57.webp","img/dron/r-smazalnia.800.1b6e848c57.webp","img/dron/r-start.1280.751d2687b8.webp","img/dron/r-start.480.751d2687b8.webp","img/dron/r-start.800.751d2687b8.webp","img/dron/r-ujscie.1280.a55a4ff1cf.webp","img/dron/r-ujscie.480.a55a4ff1cf.webp","img/dron/r-ujscie.800.a55a4ff1cf.webp","img/dron/r-ujscie2.1280.0128c70ad2.webp","img/dron/r-ujscie2.480.0128c70ad2.webp","img/dron/r-ujscie2.800.0128c70ad2.webp","img/dron/r-widok.1280.e4e99576e2.webp","img/dron/r-widok.480.e4e99576e2.webp","img/dron/r-widok.800.e4e99576e2.webp","img/dron/w1-1.1280.bbf2bcf0e5.webp","img/dron/w1-1.480.bbf2bcf0e5.webp","img/dron/w1-1.800.bbf2bcf0e5.webp","img/dron/w1-2.1280.16e93948f6.webp","img/dron/w1-2.480.16e93948f6.webp","img/dron/w1-2.800.16e93948f6.webp","img/dron/w2-1.1280.ce5dbd521b.webp","img/dron/w2-1.480.ce5dbd521b.webp","img/dron/w2-1.800.ce5dbd521b.webp","img/dron/w2-2.1280.5164098ee9.webp","img/dron/w2-2.480.5164098ee9.webp","img/dron/w2-2.800.5164098ee9.webp","img/dron/w3-1.1280.682959ba31.webp","img/dron/w3-1.480.682959ba31.webp","img/dron/w3-1.800.682959ba31.webp","img/dron/w3-2.1280.d93ccb81bb.webp","img/dron/w3-2.480.d93ccb81bb.webp","img/dron/w3-2.800.d93ccb81bb.webp","img/dron/w3-3.1280.586f4ab7c8.webp","img/dron/w3-3.480.586f4ab7c8.webp","img/dron/w3-3.800.586f4ab7c8.webp","img/dron/w4-1.1280.56787d4ebe.webp","img/dron/w4-1.480.56787d4ebe.webp","img/dron/w4-1.800.56787d4ebe.webp","img/dron/w4-2.1280.a21ccb6957.webp","img/dron/w4-2.480.a21ccb6957.webp","img/dron/w4-2.800.a21ccb6957.webp","img/dron/w4-3.1280.e4c69c2d1e.webp","img/dron/w4-3.480.e4c69c2d1e.webp","img/dron/w4-3.800.e4c69c2d1e.webp","img/dron/w5-1.1280.1eda81c030.webp","img/dron/w5-1.480.1eda81c030.webp","img/dron/w5-1.800.1eda81c030.webp","img/dron/w5-2.1280.161dfb10cb.webp","img/dron/w5-2.480.161dfb10cb.webp","img/dron/w5-2.800.161dfb10cb.webp","img/dron/w6-1.1280.8cee836020.webp","img/dron/w6-1.480.8cee836020.webp","img/dron/w6-1.800.8cee836020.webp","img/dron/w6-2.1280.5593a226cf.webp","img/dron/w6-2.480.5593a226cf.webp","img/dron/w6-2.800.5593a226cf.webp","img/dron/w7-1.1280.4a24c703f5.webp","img/dron/w7-1.480.4a24c703f5.webp","img/dron/w7-1.800.4a24c703f5.webp","img/dron/w7-2.1280.5336968006.webp","img/dron/w7-2.480.5336968006.webp","img/dron/w7-2.800.5336968006.webp","img/dron/w7-3.1280.0aad5672d3.webp","img/dron/w7-3.480.0aad5672d3.webp","img/dron/w7-3.800.0aad5672d3.webp","img/dron/w8-1.1280.32c4107a97.webp","img/dron/w8-1.480.32c4107a97.webp","img/dron/w8-1.800.32c4107a97.webp","img/dron/w8-2.1280.972b2d792f.webp","img/dron/w8-2.480.972b2d792f.webp","img/dron/w8-2.800.972b2d792f.webp","img/epoki.1f2ec48694.webp","img/las.34bf282728.webp","img/model-maly.a647acbbb8.webp","img/model.fe9f8e27ee.webp","img/okolica.3dad90d298.webp","img/podklad.1088.3eec9f75f8.webp","img/podklad.2176.b6ff7e91c3.webp","img/podklad.jpg","img/teren.f4c6dc227e.webp","intro.ccfe755fd6.js","intro/dron-kuter.69f193d55f.webp","intro/dron-wyspy.9eb3feeaa8.webp","intro/film.55dd864477.mp4","intro/plakat.360.e783a18249.webp","intro/plakat.682167026c.jpg","intro/plakat.ea3942d783.webp","intro/ptaki.6c52f90653.mp3","kroje/alegreya-kursywa.0d549916d0.woff2","kroje/alegreya-sans-400-kursywa.2d93b3134a.woff2","kroje/alegreya-sans-400.83c787531a.woff2","kroje/alegreya-sans-500.64bd8a019e.woff2","kroje/alegreya-sans-700.1f260c9d01.woff2","kroje/alegreya.764b417130.woff2","manifest.webmanifest","muzyka/wariant-a3.758d2be3a5.js","pwa.4e67f99f82.js","vendor/leaflet.576bf4234c.js","vendor/three.7a7802bf4f.js"]);      // wszystkie pliki tego wydania – wpisy spoza listy znikają z pamięci „bieg” i „paczka”
const BAZA = self.registration.scope;
const Z_HASZEM = /\.[0-9a-f]{10}\.[a-z0-9]+$/;
const LIMIT_SIECI_MS = 2500;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(RDZEN);
    await Promise.all(LISTA_RDZENIA.map(async u => {
      const adres = new URL(u, BAZA).href;
      // pliki z haszem mogą przyjść z pamięci przeglądarki (przed chwilą pobrała je strona); stronę zawsze potwierdzamy na serwerze
      const r = await fetch(adres, {cache: Z_HASZEM.test(u) ? 'default' : 'no-cache'});
      if (!r.ok) throw new Error('rdzeń: ' + u + ' → ' + r.status);
      await c.put(adres, r);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const n of await caches.keys()) if (n.startsWith('jasien-rdzen-') && n !== RDZEN) await caches.delete(n);
    for (const n of [BIEG, PACZKA]) {
      const c = await caches.open(n);
      for (const q of await c.keys()) { const wzgl = q.url.startsWith(BAZA) ? q.url.slice(BAZA.length) : null; if (wzgl === null || !ZNANE.has(wzgl)) await c.delete(q); }
    }
    await self.clients.claim();
    for (const k of await self.clients.matchAll({type: 'window'})) k.postMessage({typ: 'wydanie', wydanie: WYDANIE});
  })());
});

async function strona(e, sc) {      // sc: './' albo 'glebiny/' (05.12.2026: Głębiny jako osobna strona)
  const adres = new URL(sc, BAZA).href, c = await caches.open(RDZEN), kopia = await c.match(adres);
  const siec = fetch(adres, {cache: 'no-cache'}).then(r => { if (r.ok) { c.put(adres, r.clone()); return r; } if (kopia) return kopia; return r; });
  if (!kopia) return siec;
  e.waitUntil(siec.catch(() => {}));      // po przekroczeniu limitu odpowiedź z sieci i tak trafi do pamięci – na następną wizytę
  return Promise.race([siec.catch(() => kopia), new Promise(ok => setTimeout(() => ok(kopia), LIMIT_SIECI_MS))]);
}

// Żądanie fragmentu pliku (nagłówek Range – tak odtwarzacz prosi o film i dźwięk): z pełnej kopii w pamięci wycinamy odpowiedź 206.
// Bez tego Safari nie odtworzy filmu podanego z pamięci. (Intro pobiera film w całości, więc to droga zapasowa – np. bezpośredni adres pliku.)
async function wycinek(kopia, zakres) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(zakres || ''); if (!m || (m[1] === '' && m[2] === '')) return kopia;
  const b = await kopia.blob(), n = b.size; let od, ko;
  if (m[1] === '') { od = Math.max(0, n - +m[2]); ko = n - 1; } else { od = +m[1]; ko = m[2] === '' ? n - 1 : Math.min(+m[2], n - 1); }
  if (od > ko || od >= n) return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + n}});
  const h = new Headers(kopia.headers); h.set('Content-Range', 'bytes ' + od + '-' + ko + '/' + n); h.set('Content-Length', String(ko - od + 1)); h.set('Accept-Ranges', 'bytes');
  return new Response(b.slice(od, ko + 1, b.type), {status: 206, statusText: 'Partial Content', headers: h});
}

async function zHaszem(req) {
  const kopia = await caches.match(req.url, {ignoreVary: true});
  if (kopia) return req.headers.has('range') ? wycinek(kopia, req.headers.get('range')) : kopia;
  const r = await fetch(req);
  // zapisujemy to, o co prosi sama strona (obraz, skrypt, krój); pobrania robione przez fetch() zapisuje ten, kto je zlecił (pwa.js) – bez dubli
  if (r.ok && r.status === 200 && req.destination) { const c = await caches.open(BIEG); c.put(req.url, r.clone()).catch(() => {}); }
  return r;
}

async function reszta(req) {
  try { const r = await fetch(req); if (r.ok && r.status === 200) { const c = await caches.open(BIEG); c.put(req.url, r.clone()).catch(() => {}); } return r; }
  catch (blad) { const kopia = await caches.match(req.url, {ignoreVary: true}); if (kopia) return kopia; throw blad; }
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url); if (u.origin !== self.location.origin || !u.href.startsWith(BAZA)) return;
  const wzgl = u.pathname.slice(new URL(BAZA).pathname.length);
  if (wzgl === 'sw.js') return;
  if (req.mode === 'navigate') { const sc = wzgl === '' || wzgl === 'index.html' ? './' : wzgl === 'glebiny/' || wzgl === 'glebiny/index.html' ? 'glebiny/' : null; if (sc) e.respondWith(strona(e, sc)); return; }
  if (Z_HASZEM.test(wzgl)) e.respondWith(zHaszem(req));
  else if (ZNANE.has(wzgl)) e.respondWith(reszta(req));
});
