// R-460 (etap A, A5–A6): praca bez zasięgu i „Dodaj do ekranu głównego” – część działająca na stronie.
// Plik dokłada do wydania skrypty/wydanie_www.py (podgląd roboczy strona/index.html go nie ładuje). Para: skrypty/www/sw.js.
// Wejście: window.JASIEN_ZASOBY = {wydanie, glebiny: [[adres, bajty], …], intro: [[adres, bajty], …], zdj: {ścieżka: [hasz, [szerokości], [bajty]]}} i window.JASIEN_OBRAZ(ścieżka, szer).
(function () {
  'use strict';
  const Z = window.JASIEN_ZASOBY; if (!Z) return;
  const pam = {      // localStorage bywa wyłączony (tryb prywatny) – wtedy po prostu nie pamiętamy
    daj(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    zapisz(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* trudno */ } }
  };
  const maPamiec = 'serviceWorker' in navigator && 'caches' in window;
  const pol = navigator.connection || {}, oszczedzaj = !!pol.saveData || /(^|-)2g$/.test(pol.effectiveType || '');
  const BIEG = 'jasien-bieg', PACZKA = 'jasien-paczka';
  const poLoad = f => { if (document.readyState === 'complete') f(); else addEventListener('load', f, {once: true}); };
  const wBezczynnosci = (f, ms) => setTimeout(() => (window.requestIdleCallback || (g => setTimeout(g, 1)))(f, {timeout: 4000}), ms);

  const styl = document.createElement('style');
  styl.textContent = '.pwa-pobierz{display:grid;gap:8px;justify-items:start}#pwa-miejsce-tel .pwa-pobierz{padding-top:8px;pointer-events:auto}#pwa-miejsce-tel .pwa-guzik{justify-self:stretch}.pwa-pobierz p{font-size:1rem;color:var(--tekst2);margin:0}'
    + '.pwa-pobierz .graj[disabled]{opacity:.7;cursor:progress}.pwa-pobierz .gotowe{color:var(--atrament);font-weight:500}'
    + '.pwa-dymek{position:absolute;left:max(8px,env(safe-area-inset-left,0px));right:max(8px,env(safe-area-inset-right,0px));top:8px;z-index:950;margin:0 auto;max-width:26rem;display:flex;align-items:center;gap:6px;'
    + 'background:var(--karta);color:var(--atrament);border:1px solid var(--linia);border-radius:12px;box-shadow:0 2px 10px rgba(0,0,0,.22);padding:6px 6px 6px 12px;font-size:.95rem;line-height:1.3}'
    + '.pwa-dymek span{flex:1;min-width:0}.pwa-dymek button{flex:none;min-width:44px;min-height:44px;border-radius:8px;border:0;background:none;color:var(--tekst2);font-size:1.1rem;cursor:pointer;padding:0 10px}'
    + '.pwa-dymek button.tak{background:var(--akcent);color:var(--tlo);font-weight:700;font-size:.95rem}';
  document.head.appendChild(styl);

  function dymek(tekst, przycisk, poKliknieciu, poZamknieciu) {      // dyskretny pasek u góry mapy; zwraca funkcję chowającą
    const ramka = document.querySelector('.mapa-ramka'); if (!ramka) return () => {};
    const d = document.createElement('div'); d.className = 'pwa-dymek'; d.setAttribute('role', 'status');
    const s = document.createElement('span'); s.textContent = tekst; d.appendChild(s);
    if (przycisk) { const b = document.createElement('button'); b.type = 'button'; b.className = 'tak'; b.textContent = przycisk; b.onclick = () => { d.remove(); poKliknieciu(); }; d.appendChild(b); }
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'Zamknij podpowiedź'); x.onclick = () => { d.remove(); if (poZamknieciu) poZamknieciu(); }; d.appendChild(x);
    ramka.appendChild(d); return () => d.remove();
  }

  // --- 1. rejestracja: dopiero po wczytaniu strony, żeby instalacja nie zabierała łącza mapie ---
  let gotowySW = null;
  if (maPamiec && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    gotowySW = new Promise(ok => poLoad(() => setTimeout(() => {
      navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(ok).catch(() => ok(null));
    }, 1200)));
    // nowe wydanie przejęło stronę otwartą jeszcze w starym: proponujemy odświeżenie (stare pliki mogły już zniknąć z serwera)
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data && e.data.typ === 'wydanie' && e.data.wydanie !== Z.wydanie) dymek('Jest nowsza wersja strony.', 'Odśwież', () => location.reload());
    });
  }

  // --- 2. zapis do pamięci: pobierz, czego jeszcze nie ma (w żadnej z pamięci), i zapisz we wskazanej ---
  const jest = adres => caches.match(new URL(adres, location.href).href, {ignoreVary: true}).then(r => !!r).catch(() => false);
  async function zapisz(adres, pamiec) {
    if (await jest(adres)) return true;
    const r = await fetch(adres); if (!r.ok) throw new Error(adres + ' → ' + r.status);
    await (await caches.open(pamiec)).put(new URL(adres, location.href).href, r); return true;
  }

  // --- 3. rejs w tle: pierwsze zdjęcie każdego przystanku i zdjęcie otwarcia (to, co strona i tak by pokazała) ---
  if (gotowySW && !oszczedzaj) gotowySW.then(sw => { if (!sw) return; wBezczynnosci(async () => {
    const adresy = [...document.querySelectorAll('#przystanki .pokaz img:first-child, #otwarcie img')].map(im => im.dataset.src || im.getAttribute('src')).filter(Boolean);
    for (const a of adresy) { try { await zapisz(a, BIEG); } catch (e) { break; } }      // po kolei, bez tłoku na łączu; brak sieci – kończymy po cichu
  }, 2500); });

  // --- 4. „Pobierz na rejs”: wszystkie zdjęcia (w rozmiarze dla tego ekranu) i model dna ---
  function paczka() {
    const lista = new Map(Z.glebiny.map(g => [g[0], g[1]]));
    (Z.intro || []).forEach(g => lista.set(g[0], g[1]));      // intro „O jeziorze”: film, dźwięk, kadry z drona
    (Z.kregi || []).forEach(g => lista.set(g[0], g[1]));      // „Kręgi”: podróż w czasie (R-506)
    Object.keys(Z.zdj).forEach(s => { const z = Z.zdj[s]; [640, 480].forEach(szer => { const a = window.JASIEN_OBRAZ(s, szer), k = z[1].findIndex(w => a.indexOf('.' + w + '.' + z[0] + '.') > 0); if (k >= 0) lista.set(a, z[2][k]); }); });
    return lista;
  }
  const mb = b => 'ok. ' + (b / 1e6).toFixed(b < 950000 ? 1 : 0).replace('.', ',') + ' MB';
  // Dwa miejsca w stronie: #pwa-miejsce (komputer, nad opisem rejsu) i #pwa-miejsce-tel (telefon, głowa rozwiniętego arkusza) – o tym, które widać, decyduje CSS strony.
  const miejsca = ['pwa-miejsce', 'pwa-miejsce-tel'].map(id => document.getElementById(id)).filter(Boolean);
  if (miejsca.length && maPamiec && gotowySW) gotowySW.then(async sw => {
    if (!sw) return;
    const wszystko = paczka(); let brak = [], trwa = false;
    const policz = async () => { brak = []; for (const [a, b] of wszystko) if (!(await jest(a))) brak.push([a, b]); return brak.reduce((s, x) => s + x[1], 0); };
    const widoki = miejsca.map(m => {
      const el = document.createElement('div'); el.className = 'pwa-pobierz';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'graj drugi pwa-guzik';
      const p = document.createElement('p'); p.setAttribute('aria-live', 'polite');
      el.appendChild(b); el.appendChild(p); m.appendChild(el); return {m, b, p, tel: m.id === 'pwa-miejsce-tel'};
    });
    const ustaw = f => widoki.forEach(f);
    const pokaz = async swiezo => {
      const bajty = await policz();
      if (!brak.length) ustaw(w => { w.b.hidden = true; w.p.hidden = false; w.p.className = 'gotowe'; w.p.textContent = '✓ Pobrane na rejs – zdjęcia, model dna i podróż w czasie zadziałają na jeziorze bez zasięgu.'; w.m.hidden = w.tel && !swiezo; });      // na telefonie potwierdzenie tylko tuż po pobraniu – potem nie zajmuje miejsca
      else ustaw(w => { w.b.hidden = false; w.b.disabled = false; w.b.textContent = '⬇ Pobierz na rejs (' + mb(bajty) + ')'; w.p.className = ''; w.p.textContent = 'Zdjęcia, model dna i podróż w czasie zapiszą się na tym urządzeniu – strona zadziała na jeziorze bez zasięgu.'; w.p.hidden = w.tel; w.m.hidden = false; });      // na telefonie sam przycisk – głowa arkusza ma być niska
    };
    const pobierz = async () => {
      if (trwa) return; trwa = true; ustaw(w => { w.b.disabled = true; });
      const razem = brak.reduce((s, x) => s + x[1], 0) || 1; let zrobione = 0, bledy = 0; const kolejka = brak.slice();
      const postep = () => ustaw(w => { w.b.textContent = 'Pobieram… ' + Math.min(99, Math.round(zrobione / razem * 100)) + '%'; }); postep();
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* nieobowiązkowe */ }
      const robotnik = async () => { while (kolejka.length && bledy < 3) { const [a, bajty] = kolejka.shift(); try { await zapisz(a, PACZKA); } catch (e) { bledy++; } zrobione += bajty; postep(); } };
      await Promise.all([robotnik(), robotnik(), robotnik()]);
      await pokaz(true); trwa = false;
      if (brak.length) ustaw(w => { w.p.hidden = false; w.p.textContent = 'Nie udało się pobrać wszystkiego – pewnie zabrakło zasięgu. Spróbuj jeszcze raz; to, co już pobrane, zostaje.'; });
    };
    ustaw(w => { w.b.onclick = pobierz; });
    pokaz(false);
  });

  // --- 5. „Dodaj do ekranu głównego”: dopiero przy drugiej wizycie, najwyżej trzy razy, zamykalne na stałe ---
  const teraz = Date.now(), ost = +pam.daj('jasien-wizyta-t') || 0; let wizyty = +pam.daj('jasien-wizyty') || 0;
  if (teraz - ost > 30 * 60 * 1000) { wizyty++; pam.zapisz('jasien-wizyty', wizyty); }      // odświeżenie strony to nie nowa wizyta
  pam.zapisz('jasien-wizyta-t', teraz);
  let zaproszenie = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); zaproszenie = e; });
  addEventListener('appinstalled', () => pam.zapisz('jasien-ekran', 'jest'));
  const naEkranie = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const telefon = () => window.matchMedia && matchMedia('(pointer: coarse)').matches;
  poLoad(() => setTimeout(() => {
    const pokazy = +pam.daj('jasien-ekran-pokazy') || 0;
    if (wizyty < 2 || naEkranie() || !telefon() || pam.daj('jasien-ekran') || pokazy >= 3) return;
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!zaproszenie && !ios && !maPamiec) return;
    pam.zapisz('jasien-ekran-pokazy', pokazy + 1);
    const nigdy = () => pam.zapisz('jasien-ekran', 'nie');
    const schowaj = zaproszenie
      ? dymek('Jasień jak aplikacja: ikona na ekranie głównym, działa bez zasięgu.', 'Dodaj', () => { zaproszenie.prompt(); nigdy(); }, nigdy)
      : dymek(ios ? 'Dodaj Jasień do ekranu głównego: dotknij „Udostępnij”, potem „Do ekranu początkowego”.' : 'Dodaj Jasień do ekranu głównego: menu przeglądarki ⋮ → „Dodaj do ekranu głównego”.', null, null, nigdy);
    setTimeout(schowaj, 20000);      // nie wisi w nieskończoność; wróci przy następnej wizycie (najwyżej trzy razy)
  }, 4000));

  window.jasienPWA = {paczka, gotowy: gotowySW};      // do testów
})();
