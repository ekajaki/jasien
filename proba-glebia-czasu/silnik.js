// Głębia czasu — silnik strony (R-491).
// Dane: window.KRONIKA (dane.js), window.RYSUNKI (rysunki.js), window.JEZIORO (jezioro.js).
// Zasada: głębokość = czas, przejrzystość wody = pewność źródeł. Bez bibliotek.
(function () {
  'use strict';

  var K = window.KRONIKA || { wstep: {}, warstwy: [], znaleziska: [], final: {} };
  var R = window.RYSUNKI || {};
  var J = window.JEZIORO || null;
  var DNO_M = 32.2;
  var KLUCZ = 'glebia-czasu-lupawsko-v1';
  var OCENY = ['pewne', 'prawdopodobne', 'podanie', 'nie wiadomo'];
  var NAZWY_OCEN = { 'pewne': 'Pewne', 'prawdopodobne': 'Prawdopodobne', 'podanie': 'Podanie', 'nie wiadomo': 'Nie wiadomo' };
  var KOLORY = { 'pewne': 'var(--pewne)', 'prawdopodobne': 'var(--prawdopodobne)', 'podanie': 'var(--podanie)', 'nie wiadomo': 'var(--niewiadomo)' };
  var BEZ_RUCHU = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PROG_BOKU = 1240; // powyżej tej szerokości znaleziska stoją obok tekstu (ten sam próg w styl.css)

  var stan = { oceny: {} }; // id znaleziska → wybrana ocena

  // ---------- drobne narzędzia ----------
  function $(id) { return document.getElementById(id); }
  function el(tag, klasa, html) { var e = document.createElement(tag); if (klasa) e.className = klasa; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  // twarde spacje po polsku: jednoliterowe spójniki i przyimki, liczby z jednostkami
  function tw(s) {
    var t = esc(s);
    for (var i = 0; i < 2; i++) t = t.replace(/(^|[\s(„\u00a0])([wziouaWZIOUA])\s+(?=\S)/g, '$1$2\u00a0');
    t = t.replace(/(\d)\s+(r\.|w\.|km\b|m\b|ha\b|cm\b|%|tys\.|n\.e\.|p\.n\.e\.)/g, '$1\u00a0$2');
    t = t.replace(/\b(ok\.|nr|s\.|hr\.)\s+(?=\S)/g, '$1\u00a0');
    return t;
  }
  function klasaOceny(o) { return 'p-' + String(o).replace(/\s+/g, '-'); }
  function kropki(n) { var s = ''; for (var i = 1; i <= 5; i++) s += i <= n ? '●' : '○'; return s; }
  function rysunek(klucz) { return R[klucz] || '<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="3.5"><circle cx="100" cy="100" r="60"/></svg>'; }
  function metry(d) { return d.toFixed(1).replace('.', ',') + '\u00a0m'; }
  function przecinek(n) { return String(n).replace('.', ','); }
  function rokNapis(r) {
    if (r >= 1000) return String(Math.round(r));
    if (r >= 0) return 'ok.\u00a0' + (Math.round(r / 10) * 10) + '\u00a0n.e.';
    var a = Math.round(-r / 500) * 500;
    return String(a).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0p.n.e.';
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // ---------- pamięć ----------
  function wczytaj() { try { var s = JSON.parse(localStorage.getItem(KLUCZ) || 'null'); if (s && s.oceny) stan.oceny = s.oceny; } catch (e) { /* brak pamięci: gramy bez zapisu */ } }
  function zapisz() { try { localStorage.setItem(KLUCZ, JSON.stringify(stan)); } catch (e) { /* jw. */ } }

  // ---------- woda: barwa ----------
  var BARWY = [[0, [26, 88, 88]], [3, [22, 80, 84]], [8, [18, 69, 78]], [14, [14, 56, 68]], [20, [10, 42, 54]], [26, [7, 29, 40]], [32.2, [3, 13, 21]]];
  function barwa(d) {
    d = Math.max(0, Math.min(DNO_M, d));
    for (var i = 1; i < BARWY.length; i++) if (d <= BARWY[i][0]) {
      var a = BARWY[i - 1], b = BARWY[i], t = (d - a[0]) / (b[0] - a[0]);
      return [0, 1, 2].map(function (k) { return Math.round(a[1][k] + (b[1][k] - a[1][k]) * t); });
    }
    return BARWY[BARWY.length - 1][1];
  }
  function rgb(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }

  // ---------- budowa strony ----------
  var sekcje = []; // { w, el }
  var przyciski = {}; // id znaleziska → button
  var UKLAD = [[6, 20], [48, 50], [14, 76]]; // rozmieszczenie znalezisk w polu, w procentach

  function zbudujWstep() {
    var w = K.wstep || {};
    if (w.tytul) $('tytul').textContent = w.tytul;
    $('podtytul').innerHTML = tw(w.podtytul || '');
    $('wstep-akapit').innerHTML = tw(w.akapit || '');
    var z = $('zasady'); z.innerHTML = '';
    (w.zasady || []).forEach(function (r) { z.appendChild(el('li', '', '<b>' + tw(r.naglowek) + '</b>' + tw(r.tekst))); });
    // rdzeń czasu: przekrój całego zanurzenia, warstwa po warstwie (prawdziwe głębokości i lata)
    var rdz = $('rdzen'); if (!rdz) return; rdz.innerHTML = '';
    K.warstwy.forEach(function (x) {
      var a = el('a', 'rdzen-w', '<span class="rdzen-m">' + przecinek(x.od_m) + '\u00a0m</span><span class="rdzen-pas"></span><span class="rdzen-o"><b>' + esc(x.lata) + '</b>' + tw(x.tytul) + '</span>');
      a.href = '#' + x.id; a.style.flexGrow = String(x.do_m - x.od_m);
      var pas = a.querySelector('.rdzen-pas');
      pas.style.background = 'linear-gradient(' + rgb(barwa(x.od_m)) + ',' + rgb(barwa(x.do_m)) + ')';
      pas.style.setProperty('--metne', String((5 - x.przejrzystosc) / 4));
      rdz.appendChild(a);
    });
    rdz.appendChild(el('div', 'rdzen-dno', '<span class="rdzen-m">32,2\u00a0m</span><span class="rdzen-pas"></span><span class="rdzen-o"><b>dno</b>lód i diament</span>'));
  }

  function zbudujWarstwy() {
    var main = $('glebia'); main.innerHTML = ''; sekcje = []; przyciski = {};
    K.warstwy.forEach(function (w, nr) {
      var s = el('section', 'warstwa'); s.id = w.id; s.setAttribute('aria-labelledby', w.id + '-t');
      var t = el('div', 'tresc');
      t.appendChild(el('p', 'znacznik', '<span>' + przecinek(w.od_m) + '–' + przecinek(w.do_m) + '\u00a0m</span><span>' + esc(w.lata) + '</span>' +
        '<span>przejrzystość <span class="kropki" role="img" aria-label="' + w.przejrzystosc + ' na 5">' + kropki(w.przejrzystosc) + '</span></span>'));
      var h = el('h2', '', tw(w.tytul)); h.id = w.id + '-t'; t.appendChild(h);
      t.appendChild(el('p', 'zajawka', tw(w.zajawka)));
      (w.akapity || []).forEach(function (a) { t.appendChild(el('p', '', tw(a))); });
      t.appendChild(el('div', 'przejrz', '<span class="etykieta">Dlaczego tak widać</span>' + tw(w.przejrzystosc_opis || '')));
      var pole = el('div', 'pole');
      K.znaleziska.filter(function (z) { return z.warstwa === w.id; }).forEach(function (z, i) {
        var b = el('button', 'znalezisko', rysunek(z.rysunek) + '<span class="podpis"></span>');
        b.type = 'button'; b.dataset.id = z.id;
        var u = UKLAD[i % UKLAD.length];
        b.style.left = (u[0] + (nr % 3) * 5) + '%'; b.style.top = (u[1] + (nr % 2) * 5) + '%';
        b.addEventListener('click', function () { otworzKarte(z, b); });
        przyciski[z.id] = b; pole.appendChild(b);
      });
      t.appendChild(pole);
      if (w.fakty && w.fakty.length) {
        var ul = el('ul', 'fakty');
        w.fakty.forEach(function (f) {
          ul.appendChild(el('li', '', '<span class="rok">' + esc(f.rok) + '</span><span>' + tw(f.tekst) + '<br><span class="pewnosc ' + klasaOceny(f.pewnosc) + '">' + esc(f.pewnosc) + '</span></span>'));
        });
        t.appendChild(ul);
      }
      s.appendChild(t); main.appendChild(s); sekcje.push({ w: w, el: s });
    });
    przestawPola();
  }
  // na szerokim ekranie pole znalezisk stoi obok tekstu; na węższym między akapitami a faktami
  function przestawPola() {
    var szeroko = window.innerWidth > PROG_BOKU;
    sekcje.forEach(function (s) {
      var pole = s.el.querySelector('.pole'), tresc = s.el.querySelector('.tresc');
      if (!pole) return;
      if (szeroko && pole.parentNode !== s.el) s.el.appendChild(pole);
      if (!szeroko && pole.parentNode !== tresc) tresc.insertBefore(pole, tresc.querySelector('.fakty') || null);
    });
  }

  function odswiezZnaleziska() {
    var n = 0, trafne = 0;
    K.znaleziska.forEach(function (z) {
      var o = stan.oceny[z.id], b = przyciski[z.id];
      if (o) { n++; if (o === z.odpowiedz) trafne++; }
      if (!b) return;
      b.classList.toggle('zebrane', !!o);
      b.style.setProperty('--kolor-oceny', o ? KOLORY[z.odpowiedz] : '');
      b.querySelector('.podpis').textContent = o ? z.nazwa : 'podnieś i oceń';
      b.setAttribute('aria-label', (o ? 'Znalezisko ocenione: ' : 'Podnieś znalezisko i oceń: ') + z.nazwa);
    });
    $('o-znal').textContent = n + ' / ' + K.znaleziska.length;
    zbudujDno(n, trafne);
  }

  function zbudujDno(n, trafne) {
    var f = K.final || {};
    $('blysk').innerHTML = rysunek('diament');
    $('dziennik-tytul').innerHTML = tw(f.tytul || 'Dziennik nurka');
    $('dziennik-akapit').innerHTML = tw(f.akapit || '');
    var ranga = { nazwa: '', opis: '' };
    (f.rangi || []).forEach(function (r) { if (trafne >= r.od) ranga = r; });
    $('wynik').innerHTML =
      '<div><span class="liczba">' + n + ' / ' + K.znaleziska.length + '</span><small>znalezisk podniesionych z wody</small></div>' +
      '<div><span class="liczba">' + trafne + '</span><small>razy trafnie oceniono, ile w nich prawdy</small></div>' +
      '<div><span class="ranga">' + tw(ranga.nazwa) + '</span><small>' + tw(ranga.opis) + '</small></div>';
    var g = $('gablota'); g.innerHTML = '';
    K.znaleziska.forEach(function (z) {
      var o = stan.oceny[z.id];
      var b = el('button', (o ? 'jest' : '') + (o && o === z.odpowiedz ? ' trafione' : ''), rysunek(z.rysunek));
      b.type = 'button'; b.title = o ? z.nazwa : 'Jeszcze w wodzie';
      b.setAttribute('aria-label', o ? 'Otwórz kartę: ' + z.nazwa : 'Znalezisko jeszcze w wodzie. Pokaż, gdzie leży');
      if (o) b.style.setProperty('--kolor-oceny', KOLORY[z.odpowiedz]);
      b.addEventListener('click', function () {
        if (stan.oceny[z.id]) { otworzKarte(z, b); return; }
        var cel = przyciski[z.id]; if (!cel) return;
        cel.scrollIntoView({ block: 'center', behavior: BEZ_RUCHU ? 'auto' : 'smooth' });
        try { cel.focus({ preventScroll: true }); } catch (e) { cel.focus(); }
      });
      g.appendChild(b);
    });
    var l = $('luki'); l.innerHTML = '';
    (f.luki || []).forEach(function (t) { l.appendChild(el('li', '', tw(t))); });
  }

  // ---------- karta znaleziska ----------
  var karta, otwarte = null, powrot = null;
  function otworzKarte(z, zrodlo) {
    otwarte = z; powrot = zrodlo || null;
    $('karta-rysunek').innerHTML = rysunek(z.rysunek);
    $('karta-rok').textContent = z.rok || '';
    $('karta-nazwa').innerHTML = tw(z.nazwa);
    $('karta-opis').innerHTML = tw(z.opis);
    var pole = $('karta-odpowiedzi'); pole.innerHTML = '';
    OCENY.forEach(function (o) {
      var b = el('button', '', NAZWY_OCEN[o]); b.type = 'button'; b.dataset.ocena = o;
      b.addEventListener('click', function () { ocen(o); });
      pole.appendChild(b);
    });
    pokazWerdykt(false);
    if (karta.showModal) { if (!karta.open) karta.showModal(); } else karta.setAttribute('open', '');
    karta.scrollTop = 0;
  }
  function ocen(o) {
    if (!otwarte || stan.oceny[otwarte.id]) return;
    stan.oceny[otwarte.id] = o; zapisz(); odswiezZnaleziska(); pokazWerdykt(true);
  }
  function pokazWerdykt(swiezy) {
    var z = otwarte, wybor = stan.oceny[z.id], w = $('karta-werdykt');
    Array.prototype.forEach.call($('karta-odpowiedzi').children, function (b) {
      var o = b.dataset.ocena; b.disabled = !!wybor; b.className = '';
      if (wybor && o === z.odpowiedz) { b.className = 'trafna'; b.style.setProperty('--kolor', KOLORY[o]); }
      else if (wybor && o === wybor) b.className = 'chybiona';
    });
    $('karta-sciaga').hidden = !!wybor;
    if (!wybor) { w.innerHTML = ''; return; }
    var trafnie = wybor === z.odpowiedz;
    // odnośnik do źródła w sieci pokazujemy dopiero po odpowiedzi, żeby nie zdradzał oceny
    var odsylacz = z.link && /^https:\/\//.test(z.link.adres) ? '<p class="odsylacz"><a href="' + esc(z.link.adres) + '" target="_blank" rel="noopener noreferrer">' + tw(z.link.napis) + ' <span aria-hidden="true">↗</span></a>' + (z.link.uwaga ? '<small>' + tw(z.link.uwaga) + '</small>' : '') + '</p>' : '';
    w.innerHTML = '<b>' + (trafnie ? 'Trafnie: ' : 'Źródła mówią: ') + esc(NAZWY_OCEN[z.odpowiedz].toLowerCase()) + '.</b>' + tw(z.wyjasnienie) + odsylacz +
      '<button type="button" class="przycisk" id="karta-dalej">Płyń dalej</button>';
    var dalej = $('karta-dalej');
    dalej.addEventListener('click', zamknijKarte);
    try { dalej.focus({ preventScroll: true }); } catch (e) { dalej.focus(); }
    if (swiezy && w.scrollIntoView) w.scrollIntoView({ block: 'nearest' });
  }
  function zamknijKarte() {
    if (karta.open && karta.close) karta.close(); else karta.removeAttribute('open');
    if (powrot && document.body.contains(powrot)) { try { powrot.focus({ preventScroll: true }); } catch (e) { powrot.focus(); } }
  }

  // ---------- głębokość z przewijania ----------
  var kotwice = []; // [y strony, głębokość]
  var srodekTekstu = 0;
  function przelicz() {
    kotwice = [[0, 0]];
    var sy = window.scrollY || window.pageYOffset || 0;
    function gora(e) { return e.getBoundingClientRect().top + sy; }
    var hero = $('powierzchnia'); kotwice.push([gora(hero) + hero.offsetHeight, 0]);
    sekcje.forEach(function (s) { var g = gora(s.el); kotwice.push([g, s.w.od_m]); kotwice.push([g + s.el.offsetHeight, s.w.do_m]); });
    kotwice.push([document.documentElement.scrollHeight, DNO_M]);
    if (sekcje.length) { var t = sekcje[0].el.querySelector('.tresc').getBoundingClientRect(); srodekTekstu = t.left + t.width / 2; }
  }
  function glebokosc(y) {
    for (var i = 1; i < kotwice.length; i++) {
      if (y <= kotwice[i][0]) {
        var a = kotwice[i - 1], b = kotwice[i], t = b[0] === a[0] ? 0 : (y - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    return DNO_M;
  }
  // odwrotnie: na jakiej wysokości strony leży dana głębokość
  function stronaY(d) {
    for (var i = 1; i < kotwice.length; i++) {
      var a = kotwice[i - 1], b = kotwice[i];
      if (b[1] > a[1] && d >= a[1] && d <= b[1]) return a[0] + (b[0] - a[0]) * (d - a[1]) / (b[1] - a[1]);
    }
    return 0;
  }
  function warstwaNa(d) {
    for (var i = 0; i < sekcje.length; i++) { var w = sekcje[i].w; if (d >= w.od_m && d < w.do_m) return w; }
    return d >= DNO_M - 0.001 && sekcje.length ? sekcje[sekcje.length - 1].w : null;
  }

  // ---------- przyrząd ----------
  var mapkaKropka, mapkaFala;
  function zbudujPrzyrzad() {
    var tor = $('skala-tor'); tor.innerHTML = '';
    for (var m = 0; m <= 30; m += 2) {
      var s = el('span', m % 10 === 0 ? 'gruby' : ''); s.style.top = (m / DNO_M * 100) + '%';
      if (m % 10 === 0 && m < 30) s.innerHTML = '<i>' + m + '</i>';
      tor.appendChild(s);
    }
    var d = el('span', 'gruby', '<i>32,2</i>'); d.style.top = '100%'; tor.appendChild(d);
    document.querySelector('.skala').style.minHeight = '320px';
    var svg = $('mapka');
    if (J) {
      svg.setAttribute('viewBox', J.viewBox);
      svg.innerHTML = '<path d="' + J.d + '" fill-rule="evenodd"/><circle class="fala-m" r="20"/><circle class="kropka" r="15"/>';
      mapkaKropka = svg.querySelector('.kropka'); mapkaFala = svg.querySelector('.fala-m');
    }
  }
  var ostatniaWarstwa = false;
  function odswiezPrzyrzad(d, w) {
    var ulamek = Math.max(0, Math.min(1, d / DNO_M)) * 100 + '%';
    $('skala-znak').style.top = ulamek; $('pion-znak').style.top = ulamek;
    $('o-glebokosc').textContent = metry(Math.max(0, d));
    if (!w) $('o-rok').textContent = '2026';
    else if (w.id === 'w10') $('o-rok').textContent = 'przed 1283';
    else {
      var t = (d - w.od_m) / (w.do_m - w.od_m);
      $('o-rok').textContent = rokNapis(w.rok_od + (w.rok_do - w.rok_od) * Math.max(0, Math.min(1, t)));
    }
    if (w !== ostatniaWarstwa) {
      ostatniaWarstwa = w;
      var p = w ? w.przejrzystosc : 5;
      $('o-przejrz').textContent = kropki(p); $('o-przejrz').setAttribute('aria-label', p + ' na 5');
      var m = J && w && J.miejsca[w.miejsce];
      if (m && mapkaKropka) {
        mapkaKropka.setAttribute('cx', m.x); mapkaKropka.setAttribute('cy', m.y);
        mapkaFala.setAttribute('cx', m.x); mapkaFala.setAttribute('cy', m.y);
        $('o-miejsce').textContent = m.nazwa;
      }
    }
  }

  // ---------- woda: płótno ----------
  var plotno, ctx, W = 0, H = 0, DPR = 1, szerPoprz = -1;
  var zawiesina = [], banki = [], ryby = [], lawica = [], zar = [], iskry = [], mgla = [];
  var wskaznik = { x: 0.7, y: 0.45 };
  var metneTeraz = 0;
  function los(a, b) { return a + Math.random() * (b - a); }
  function zasiej() {
    var n = W < 760 ? 46 : 120, i;
    zawiesina = []; for (i = 0; i < n; i++) zawiesina.push({ x: Math.random() * W, y: Math.random() * H, r: los(0.6, 2.2), par: los(0.25, 1.1), a: los(0.08, 0.34), vx: los(-6, 6) });
    banki = []; ryby = [];
    for (i = 0; i < 9; i++) ryby.push({ x: Math.random() * W, y: los(0.1, 0.9) * H, k: Math.random() < 0.5 ? -1 : 1, v: los(14, 38), s: los(9, 20), f: Math.random() * 6 });
    lawica = []; for (i = 0; i < 120; i++) lawica.push({ dx: los(0, 1), dy: los(-1, 1) * (1 - Math.abs(los(-1, 1))), s: los(6, 11), f: Math.random() * 6 });
    zar = []; for (i = 0; i < 46; i++) zar.push({ x: Math.random() * W, y: Math.random() * H, v: los(12, 34), r: los(1, 2.6), f: Math.random() * 6 });
    iskry = []; for (i = 0; i < 26; i++) iskry.push({ x: Math.random(), y: los(0.55, 1), f: Math.random() * 6, r: los(0.8, 2) });
    mgla = []; for (i = 0; i < 7; i++) mgla.push({ x: Math.random(), y: Math.random(), r: los(0.25, 0.5), vx: los(-0.012, 0.012), vy: los(-0.006, 0.006) });
  }
  function dopasuj() {
    W = window.innerWidth; H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, W < 760 ? 1.25 : 2);
    plotno.width = Math.round(W * DPR); plotno.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (W !== szerPoprz) { szerPoprz = W; zasiej(); przestawPola(); } // sama zmiana wysokości (pasek adresu w telefonie) nie losuje od nowa
    przelicz();
    if (BEZ_RUCHU) requestAnimationFrame(klatka);
  }
  function rybka(x, y, s, k, faza, alfa) {
    var ogon = Math.sin(faza) * s * 0.28;
    ctx.beginPath();
    ctx.ellipse(x, y, s, s * 0.34, 0, 0, Math.PI * 2);
    ctx.moveTo(x - k * s * 0.9, y); ctx.lineTo(x - k * s * 1.6, y - s * 0.42 + ogon); ctx.lineTo(x - k * s * 1.6, y + s * 0.42 + ogon); ctx.closePath();
    ctx.fillStyle = 'rgba(241,232,208,' + alfa + ')'; ctx.fill();
  }
  function podpis(txt, x, y, wyrownanie) {
    ctx.font = '11px "DM Mono", ui-monospace, monospace'; ctx.textAlign = wyrownanie || 'left';
    ctx.fillStyle = 'rgba(255,196,92,.92)'; ctx.fillText(txt, x, y); ctx.textAlign = 'left';
  }

  var czasPoprz = 0, yPoprz = 0, czasOd = 0;
  function klatka(teraz) {
    var dt = czasPoprz ? Math.min(0.05, (teraz - czasPoprz) / 1000) : 0; czasPoprz = teraz; czasOd += dt;
    if (BEZ_RUCHU) dt = 0;
    var y = window.scrollY || window.pageYOffset || 0, dy = y - yPoprz; yPoprz = y;
    var dGora = glebokosc(y), dDol = glebokosc(y + H), dSr = glebokosc(y + H * 0.5);
    var w = warstwaNa(dSr), postep = w ? (dSr - w.od_m) / (w.do_m - w.od_m) : 0;
    var cel = w ? (5 - w.przejrzystosc) / 4 : 0;
    metneTeraz = BEZ_RUCHU || !dt ? cel : metneTeraz + (cel - metneTeraz) * Math.min(1, dt * 2.6);
    var metne = metneTeraz, szeroko = W > PROG_BOKU, i;

    // tło: barwa wody na głębokości górnej i dolnej krawędzi ekranu
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgb(barwa(dGora))); g.addColorStop(1, rgb(barwa(dDol)));
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // smugi światła blisko powierzchni
    if (dSr < 8) {
      var a = (1 - dSr / 8) * 0.05;
      for (i = 0; i < 6; i++) {
        var x0 = (i / 6) * W * 1.2 - W * 0.1 + Math.sin(czasOd * 0.25 + i) * 30, sz = 60 + (i % 3) * 50;
        var gr = ctx.createLinearGradient(0, 0, 0, H * 0.9);
        gr.addColorStop(0, 'rgba(226,246,226,' + a + ')'); gr.addColorStop(1, 'rgba(226,246,226,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + sz, 0); ctx.lineTo(x0 + sz - 190, H * 0.9); ctx.lineTo(x0 - 260, H * 0.9); ctx.closePath(); ctx.fill();
      }
    }

    // w1: dolna krawędź lodu z 15 lutego 2026 r., w skali strony (52 cm)
    if (dGora < 0.6 && dDol > 0.4) {
      var yl = stronaY(0.52) - y;
      if (yl > 0 && yl < H) {
        ctx.strokeStyle = 'rgba(226,244,246,.5)'; ctx.lineWidth = 1; ctx.setLineDash([10, 7]); ctx.beginPath(); ctx.moveTo(0, yl); ctx.lineTo(W, yl); ctx.stroke(); ctx.setLineDash([]);
        if (W > 760) podpis('TU SIĘGAŁ LÓD 15 LUTEGO 2026: 52 CM', W - (szeroko ? 262 : 24), yl - 8, 'right');
      }
    }

    // ryby w tle: im głębiej, tym mniej
    var ileRyb = dSr < 12 ? 9 : dSr < 24 ? 5 : 2;
    for (var r = 0; r < ileRyb && r < ryby.length; r++) {
      var ry = ryby[r]; ry.x += ry.k * ry.v * dt; ry.y -= dy * 0.5; ry.f += dt * 7;
      if (ry.x > W + 60) ry.x = -50; if (ry.x < -60) ry.x = W + 50;
      if (ry.y < -40) ry.y += H + 80; if (ry.y > H + 40) ry.y -= H + 80;
      rybka(ry.x, ry.y, ry.s, ry.k, ry.f, 0.12 * (1 - metne * 0.7));
    }

    // w4: kadłub składaka z 1928 r. widziany od spodu, przepływa nad głową
    if (w && w.id === 'w4' && szeroko) {
      var kx = ((czasOd * 22) % (W + 500)) - 250, ky = 54 + Math.sin(czasOd * 0.8) * 4;
      ctx.fillStyle = 'rgba(3,13,18,.62)'; ctx.beginPath(); ctx.ellipse(kx, ky, 86, 12, 0, 0, Math.PI * 2); ctx.fill();
      var wios = Math.sin(czasOd * 2.2) * 34;
      ctx.strokeStyle = 'rgba(3,13,18,.62)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(kx - 10 - wios, ky - 22); ctx.lineTo(kx + 10 + wios, ky + 22); ctx.stroke();
      podpis('SKŁADAK, 1928', kx + 96, ky + 4);
    }

    // w8: ławica 120 szczupaków, tyle oddawał rocznie strzelec
    if (w && w.id === 'w8') {
      var bieg = ((czasOd * 0.075) % 1.5), lx = W * (1.25 - bieg * 1.4), ly = H * (0.3 + postep * 0.4);
      lawica.forEach(function (p) { p.f += dt * 8; rybka(lx + p.dx * W * 0.42, ly + p.dy * H * 0.13, p.s, -1, p.f, W < 760 ? 0.12 : 0.3); });
      if (szeroko) podpis('120 SZCZUPAKÓW ROCZNIE', lx + W * 0.44, ly + H * 0.13 + 22);
    }

    // w9: niewód z 1335 r. ciągnięty przez toń
    if (w && w.id === 'w9' && szeroko) {
      var nx = W * 0.5 + ((czasOd * 16) % (W * 0.5)), ny = H * 0.2, nsz = 250, nw = H * 0.34;
      ctx.strokeStyle = 'rgba(241,232,208,.2)'; ctx.lineWidth = 1;
      for (i = 0; i <= 12; i++) { var px = nx + (i / 12) * nsz, wyb = Math.sin((i / 12) * Math.PI) * 46; ctx.beginPath(); ctx.moveTo(px, ny); ctx.quadraticCurveTo(px - wyb, ny + nw * 0.5, px, ny + nw); ctx.stroke(); }
      for (i = 1; i < 7; i++) { var py = ny + (i / 7) * nw; ctx.beginPath(); ctx.moveTo(nx, py); ctx.quadraticCurveTo(nx + nsz * 0.5 - 40, py + 8, nx + nsz, py); ctx.stroke(); }
      ctx.fillStyle = 'rgba(241,232,208,.5)'; for (i = 0; i <= 12; i++) { ctx.beginPath(); ctx.arc(nx + (i / 12) * nsz, ny, 3, 0, Math.PI * 2); ctx.fill(); }
      podpis('NIEWÓD „PRSWLOC”, 1335', nx, ny - 12);
    }

    // w5: sonda z 1900 r. opada razem z czytelnikiem
    if (w && w.id === 'w5' && szeroko) {
      var sx = W - 268, sy = H * (0.12 + 0.72 * postep);
      ctx.strokeStyle = 'rgba(241,232,208,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, sy); ctx.stroke();
      for (var k = sy - 60; k > 0; k -= 60) { ctx.beginPath(); ctx.moveTo(sx - 4, k); ctx.lineTo(sx + 4, k); ctx.stroke(); }
      ctx.fillStyle = 'rgba(241,232,208,.8)'; ctx.beginPath(); ctx.moveTo(sx - 7, sy); ctx.lineTo(sx + 7, sy); ctx.lineTo(sx + 9, sy + 26); ctx.lineTo(sx - 9, sy + 26); ctx.closePath(); ctx.fill();
      podpis('SONDA, MAJ 1900', sx - 14, sy + 20, 'right');
    }

    // zawiesina: przesuwa się z przewijaniem, stąd wrażenie opadania
    var gestosc = 1 + metne * 1.6;
    for (var z = 0; z < zawiesina.length; z++) {
      var c = zawiesina[z]; c.y -= dy * c.par; c.y -= 4 * dt * c.par; c.x += c.vx * dt;
      if (c.y < -10) c.y += H + 20; if (c.y > H + 10) c.y -= H + 20; if (c.x < -10) c.x += W + 20; if (c.x > W + 10) c.x -= W + 20;
      ctx.fillStyle = 'rgba(241,232,208,' + Math.min(0.6, c.a * gestosc) + ')';
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r * (1 + metne * 1.1), 0, Math.PI * 2); ctx.fill();
    }

    // bąble
    if (!BEZ_RUCHU && Math.random() < 0.035) banki.push({ x: Math.random() * W, y: H + 10, r: los(2, 6), v: los(40, 90), f: Math.random() * 6 });
    for (var b = banki.length - 1; b >= 0; b--) {
      var bb = banki[b]; bb.y -= bb.v * dt + dy * 0.9; bb.f += dt * 3; bb.x += Math.sin(bb.f) * 0.5;
      if (bb.y < -20 || bb.y > H + 60) { banki.splice(b, 1); continue; }
      ctx.strokeStyle = 'rgba(241,232,208,.38)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2); ctx.stroke();
    }

    // w10: spalenizna z lat 671–777 opada na dno jak żar
    if (w && w.id === 'w10') {
      zar.forEach(function (p) {
        p.y += p.v * dt - dy * 0.6; p.f += dt * 5; p.x += Math.sin(p.f) * 0.4;
        if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; } if (p.y < -20) p.y = H + 5;
        ctx.fillStyle = 'rgba(255,' + Math.round(120 + 70 * Math.sin(p.f)) + ',60,' + (0.35 + 0.3 * Math.sin(p.f * 1.3)) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      });
    }

    // mętna woda = mało źródeł: kłęby zawiesiny i widać tylko wąski krąg wokół tekstu
    if (metne > 0.02) {
      for (i = 0; i < mgla.length; i++) {
        var q = mgla[i]; q.x += q.vx * dt; q.y += q.vy * dt - (dy / H) * 0.3;
        if (q.x < -0.3) q.x = 1.3; if (q.x > 1.3) q.x = -0.3; if (q.y < -0.4) q.y += 1.8; if (q.y > 1.4) q.y -= 1.8;
        var qr = q.r * Math.max(W, H), mg = ctx.createRadialGradient(q.x * W, q.y * H, 0, q.x * W, q.y * H, qr);
        mg.addColorStop(0, 'rgba(120,124,84,' + (0.2 * metne) + ')'); mg.addColorStop(1, 'rgba(120,124,84,0)');
        ctx.fillStyle = mg; ctx.fillRect(q.x * W - qr, q.y * H - qr, qr * 2, qr * 2);
      }
      var cx = W > 760 ? srodekTekstu : W / 2, zasieg = Math.max(W, H) * lerp(1.15, 0.42, metne);
      var tunel = ctx.createRadialGradient(cx, H * 0.5, zasieg * 0.35, cx, H * 0.5, zasieg);
      tunel.addColorStop(0, 'rgba(4,14,14,0)'); tunel.addColorStop(1, 'rgba(4,14,14,' + (0.78 * metne) + ')');
      ctx.fillStyle = tunel; ctx.fillRect(0, 0, W, H);
    }

    // dno: poświata lodu i iskry
    if (dDol > 29.5) {
      var sila = Math.min(1, (dDol - 29.5) / 2.7);
      var lg = ctx.createLinearGradient(0, H, 0, H * 0.35);
      lg.addColorStop(0, 'rgba(160,214,232,' + (0.34 * sila) + ')'); lg.addColorStop(1, 'rgba(160,214,232,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
      iskry.forEach(function (p) { p.f += dt * 2; var al = (0.5 + 0.5 * Math.sin(p.f)) * 0.7 * sila; ctx.fillStyle = 'rgba(230,246,255,' + al + ')'; ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r, 0, Math.PI * 2); ctx.fill(); });
    }

    // lampa nurka: światło tam, gdzie wskaźnik; w mętnej wodzie świeci krócej, ale wyraźniej
    var lx2 = wskaznik.x * W, ly2 = wskaznik.y * H, prom = Math.max(200, Math.min(W, H) * lerp(0.5, 0.26, metne));
    var lampa = ctx.createRadialGradient(lx2, ly2, 0, lx2, ly2, prom);
    var moc = 0.05 + Math.min(1, dSr / 12) * 0.1 + metne * 0.12;
    lampa.addColorStop(0, 'rgba(255,205,120,' + moc + ')'); lampa.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lampa; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';

    odswiezPrzyrzad(dSr, w);
    var podWoda = y > ($('powierzchnia').offsetHeight * 0.55);
    $('przyrzad').classList.toggle('widoczny', podWoda); $('pion').classList.toggle('widoczny', podWoda);
    if (!BEZ_RUCHU) requestAnimationFrame(klatka);
  }

  // ---------- start ----------
  function start(zHot) {
    wczytaj();
    if (zHot && zHot.oceny) stan.oceny = zHot.oceny;
    karta = $('karta');
    karta.querySelector('.karta-zamknij').addEventListener('submit', function (e) { e.preventDefault(); zamknijKarte(); });
    // kliknięcie w tło zamyka kartę; kliknięcie w jej margines już nie
    karta.addEventListener('click', function (e) {
      if (e.target !== karta) return;
      var p = karta.getBoundingClientRect();
      if (e.clientX < p.left || e.clientX > p.right || e.clientY < p.top || e.clientY > p.bottom) zamknijKarte();
    });
    karta.addEventListener('close', function () { if (powrot && document.body.contains(powrot)) { try { powrot.focus({ preventScroll: true }); } catch (e) { /* nic */ } } });
    zbudujWstep(); zbudujWarstwy(); zbudujPrzyrzad(); odswiezZnaleziska();

    // „Zacznij od nowa” pyta drugi raz, zanim skasuje wynik
    var odNowa = $('od-nowa'), napis = odNowa.textContent, licznik = null;
    odNowa.addEventListener('click', function () {
      if (!odNowa.dataset.pewny) {
        odNowa.dataset.pewny = '1'; odNowa.textContent = 'Na pewno? Skasuj mój wynik';
        licznik = setTimeout(function () { delete odNowa.dataset.pewny; odNowa.textContent = napis; }, 5000);
        return;
      }
      clearTimeout(licznik); delete odNowa.dataset.pewny; odNowa.textContent = napis;
      stan.oceny = {}; zapisz(); odswiezZnaleziska(); window.scrollTo(0, 0);
    });

    plotno = $('woda'); ctx = plotno.getContext('2d');
    dopasuj();
    window.addEventListener('resize', dopasuj);
    window.addEventListener('load', przelicz);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(przelicz);
    window.addEventListener('pointermove', function (e) { wskaznik.x = e.clientX / W; wskaznik.y = e.clientY / H; }, { passive: true });
    if (BEZ_RUCHU) { window.addEventListener('scroll', function () { requestAnimationFrame(klatka); }, { passive: true }); }
    requestAnimationFrame(klatka);
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(function () { return stan; });
  }

  if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
  else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
})();
