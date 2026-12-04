/* Głębiny – muzyka, WARIANT C: „Gitara nad wodą”.
 *
 * Instrument szarpany liczony algorytmem Karplusa-Stronga do AudioBuffer (bez AudioWorklet, bez plików),
 * odtwarzany przez AudioBufferSourceNode. Utwór własny, oryginalny: D-dur, 6/8, ćwierćnuta z kropką = ok. 60,
 * forma: wstęp (4 takty) – temat A (8) – wariacja A1 (8) – część środkowa B w h-moll (8) – B1 (8, dojście do dominanty)
 * – powrót A2 (8) – koda (4) = 48 taktów, ok. 97 s, potem pętla (każdy obieg jest zagrany trochę inaczej).
 *
 * „Ludzkie” wykonanie: mapa tempa (oddech frazy, zwolnienia na końcach fraz, ritardando przed powrotem tematu i w kodzie),
 * łuk dynamiki w każdej frazie, akcent metryczny, melodia przesunięta względem akompaniamentu (stałe w obrębie frazy),
 * akordy rozkładane od dołu z różną szybkością, dwa warianty bufora na wysokość (inne miejsce szarpnięcia),
 * siła szarpnięcia zmienia głośność i barwę (filtr na nutę), drobne odstrojenie, tłumienie poprzedniej nuty na tej samej strunie.
 *
 * Interfejs: window.JASIEN_MUZYKA.c.graj(ctx, wyjscie) -> { stop(sek) }.
 * W tym pliku nie ma znaku odwrotnego apostrofu ani dużych stałych dziesiętnych (hak repozytorium).
 */
(function () {
  'use strict';

  var TEMPO = 60;                       // ćwierćnut z kropką na minutę (takt 6/8 = 2 s)
  var OSEMKA = 60 / TEMPO / 3;          // sekundy na ósemkę przy tempie bazowym
  var W_TAKCIE = 6;
  var OKNO = 1.5;                       // wyprzedzenie planowania (s)
  var CO_ILE_MS = 200;                  // krok planisty (ms)

  // poziomy (dobrane pomiarem renderu offline – patrz raport)
  var GL_GITARA = 0.30;
  var GL_MELODIA = 0.62;
  var GL_BAS = 0.072;
  var GL_PAD = 0.011;
  var GL_POGLOS = 0.34;
  var GL_WYJSCIE = 0.51;

  // ── drobne narzędzia ────────────────────────────────────────────────────────────────────────────────
  function los32(ziarno) {              // mały generator pseudolosowy (powtarzalny – potrzebny do pomiarów)
    var a = ziarno >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / (0xFFFFFFFF + 1);
    };
  }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function ogr(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function teraz() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
  var NAZWY = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };   // B = h (zapis angielski)
  function n(s) {                       // 'F#5' -> numer MIDI
    var pc = NAZWY[s.charAt(0)], i = 1;
    if (s.charAt(1) === '#') { pc += 1; i = 2; }
    return 12 * (parseInt(s.substr(i), 10) + 1) + pc;
  }

  // ── harmonia ────────────────────────────────────────────────────────────────────────────────────────
  // g = cztery „struny” akompaniamentu (od basu w górę), bas = dźwięk basu, pc = klasy wysokości akordu
  var AK = {
    D:    { bas: 50, g: [50, 57, 62, 66], pc: [2, 6, 9] },
    Bm:   { bas: 47, g: [47, 54, 59, 62], pc: [11, 2, 6] },
    G:    { bas: 43, g: [43, 55, 59, 62], pc: [7, 11, 2] },
    A:    { bas: 45, g: [45, 52, 57, 61], pc: [9, 1, 4] },
    A7:   { bas: 45, g: [45, 55, 57, 61], pc: [9, 1, 4, 7] },
    DFis: { bas: 54, g: [54, 57, 62, 66], pc: [2, 6, 9] },
    Em:   { bas: 52, g: [52, 55, 59, 64], pc: [4, 7, 11] },
    Fism: { bas: 54, g: [54, 57, 61, 66], pc: [6, 9, 1] }
  };

  // ── partytura: takt = [akord albo dwa akordy (po pół taktu), nuty melodii [nazwa, długość w ósemkach]] ─────────
  var SEKCJE = [
    { nazwa: 'wstep', dyn: 0.74, takty: [
      ['D',  [['F#5', 6]]],
      ['Bm', [['D5', 6]]],
      ['G',  [['B4', 6]]],
      ['A',  [['E5', 6]]]
    ] },
    { nazwa: 'A', dyn: 0.88, takty: [
      ['D',    [['A4', 2], ['D5', 1], ['F#5', 3]]],
      ['Bm',   [['F#5', 2], ['E5', 1], ['D5', 3]]],
      ['G',    [['B4', 2], ['D5', 1], ['G5', 3]]],
      ['A',    [['E5', 2], ['F#5', 1], ['E5', 3]]],
      ['DFis', [['A4', 2], ['D5', 1], ['F#5', 2], ['A5', 1]]],
      ['G',    [['G5', 2], ['F#5', 1], ['D5', 3]]],
      [['Em', 'A7'], [['B4', 2], ['E5', 1], ['C#5', 2], ['E5', 1]]],
      ['D',    [['D5', 6]]]
    ] },
    { nazwa: 'A1', dyn: 0.94, takty: [
      ['D',    [['A4', 1], ['D5', 1], ['E5', 1], ['F#5', 3]]],
      ['Bm',   [['F#5', 1], ['G5', 1], ['E5', 1], ['D5', 2], ['C#5', 1]]],
      ['G',    [['B4', 1], ['C#5', 1], ['D5', 1], ['G5', 3]]],
      ['A',    [['E5', 2], ['F#5', 1], ['E5', 1], ['C#5', 1], ['A4', 1]]],
      ['DFis', [['A4', 1], ['D5', 1], ['F#5', 1], ['A5', 3]]],
      ['G',    [['G5', 2], ['F#5', 1], ['D5', 3]]],
      [['Em', 'A7'], [['E5', 1], ['G5', 1], ['E5', 1], ['C#5', 2], ['E5', 1]]],
      ['D',    [['D5', 6]]]
    ] },
    { nazwa: 'B', dyn: 0.82, takty: [
      ['Bm',   [['D5', 3], ['F#5', 3]]],
      ['Fism', [['C#5', 3], ['A4', 3]]],
      ['G',    [['B4', 2], ['C#5', 1], ['D5', 3]]],
      ['D',    [['F#5', 3], ['A5', 3]]],
      ['Em',   [['G5', 2], ['F#5', 1], ['E5', 3]]],
      ['Bm',   [['D5', 2], ['E5', 1], ['F#5', 3]]],
      ['G',    [['G5', 3], ['D5', 2], ['B4', 1]]],
      ['A',    [['C#5', 3], ['E5', 3]]]
    ] },
    { nazwa: 'B1', dyn: 0.90, takty: [
      ['Bm',   [['F#5', 2], ['D5', 1], ['B4', 3]]],
      ['Fism', [['C#5', 2], ['D5', 1], ['C#5', 2], ['A4', 1]]],
      ['G',    [['B4', 2], ['D5', 1], ['G5', 3]]],
      ['D',    [['F#5', 2], ['G5', 1], ['A5', 3]]],
      ['Em',   [['G5', 3], ['E5', 2], ['F#5', 1]]],
      ['G',    [['G5', 2], ['D5', 1], ['B4', 3]]],
      ['A',    [['C#5', 2], ['D5', 1], ['E5', 3]]],
      ['A7',   [['G5', 2], ['F#5', 1], ['E5', 3]]]
    ] },
    { nazwa: 'A2', dyn: 0.97, takty: [
      ['D',    [['A4', 2], ['D5', 1], ['F#5', 3]]],
      ['Bm',   [['F#5', 2], ['E5', 1], ['D5', 3]]],
      ['G',    [['B4', 2], ['D5', 1], ['G5', 3]]],
      ['A',    [['E5', 2], ['F#5', 1], ['E5', 3]]],
      ['DFis', [['A4', 1], ['D5', 1], ['F#5', 1], ['A5', 3]]],
      ['G',    [['G5', 2], ['F#5', 1], ['D5', 3]]],
      [['Em', 'A7'], [['E5', 1], ['G5', 1], ['E5', 1], ['C#5', 2], ['E5', 1]]],
      ['D',    [['D5', 6]]]
    ] },
    { nazwa: 'koda', dyn: 0.78, takty: [
      ['G',    [['B4', 3], ['D5', 3]]],
      ['D',    [['F#5', 3], ['D5', 3]]],
      [['Em', 'A7'], [['E5', 3], ['C#5', 3]]],
      ['D',    [['D5', 6]]]
    ] }
  ];

  // spłaszczona lista taktów (raz)
  var TAKTY = (function () {
    var w = [];
    SEKCJE.forEach(function (s, si) {
      s.takty.forEach(function (t, ti) {
        var ak = typeof t[0] === 'string' ? [t[0]] : t[0], poz = 0;
        var mel = t[1].map(function (x) { var o = { poz: poz, midi: n(x[0]), dl: x[1] }; poz += x[1]; return o; });
        w.push({ sekcja: s.nazwa, nrSekcji: si, wSekcji: ti, ostatniWSekcji: ti === s.takty.length - 1, dyn: s.dyn, akordy: ak, mel: mel });
      });
    });
    return w;
  })();
  var TAKTOW = TAKTY.length;            // 48
  var OSEMEK = TAKTOW * W_TAKCIE;       // 288
  var SKALA = [62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81];   // D-dur (do przednutek)

  var WZORY_6 = [[0, 1, 2, 3, 2, 1], [0, 2, 3, 2, 1, 2], [0, 1, 3, 2, 3, 1], [0, 2, 1, 3, 2, 1]];
  var WZORY_3 = [[0, 1, 2], [0, 2, 3], [0, 1, 3]];
  var AKCENT_G = [1.0, 0.60, 0.68, 0.84, 0.58, 0.66];   // akcent metryczny akompaniamentu (6/8: mocno – słabo – słabo)
  var AKCENT_M = [1.0, 0.82, 0.86, 0.93, 0.80, 0.85];

  // ── mapa tempa jednego obiegu: czas[e] = sekunda początku ósemki e (rubato, zwolnienia, ritardando) ─────
  function mapaTempa(rng) {
    var czas = new Float64Array(OSEMEK + 1), dryf = 0, e;
    var skala = [];
    for (e = 0; e < TAKTOW / 4; e++) skala.push(0.6 + 0.8 * rng());
    for (e = 0; e < OSEMEK; e++) {
      var takt = Math.floor(e / 6), poz = e % 6, fraza = Math.floor(takt / 4), wFr = e - fraza * 24, sk = skala[fraza];
      var f = 1 - 0.022 * sk * Math.sin(Math.PI * wFr / 24);            // środek frazy płynie odrobinę szybciej
      var T = TAKTY[takt];
      if ((T.sekcja === 'B1' || T.sekcja === 'koda') && T.ostatniWSekcji) {
        f = 1 + (T.sekcja === 'koda' ? 0.045 : 0.038) * (poz + 1) * (0.85 + 0.3 * sk / 1.4);   // ritardando: przed powrotem tematu i na końcu
      } else {
        if (wFr >= 21) f *= 1 + [0.022, 0.045, 0.08][wFr - 21] * sk;     // koniec frazy – oddech
        if (T.ostatniWSekcji && poz >= 3) f *= 1 + [0.015, 0.035, 0.06][poz - 3];
      }
      dryf = dryf * 0.9 + (rng() * 2 - 1) * 0.004;                      // powolne falowanie tempa (skorelowane)
      f *= 1 + dryf;
      czas[e + 1] = czas[e] + OSEMKA * f;
    }
    return czas;
  }

  // ── jeden obieg pętli: lista zdarzeń (czas względem początku obiegu) ─────────────────────────────────────
  function budujObieg(rng, nr) {
    var czas = mapaTempa(rng), zd = [], b;
    var przednutki = nr === 0 ? 0.05 : 0.13;
    var melOff = [], dynFr = [];
    for (b = 0; b < TAKTOW / 4; b++) {
      melOff.push((rng() < 0.72 ? 1 : -1) * (0.010 + 0.012 * rng()));   // melodia odrobinę za akompaniamentem (rzadziej przed)
      dynFr.push(0.94 + 0.12 * rng());
    }
    var poprzMel = null;
    for (b = 0; b < TAKTOW; b++) {
      var T = TAKTY[b], e0 = b * 6, fraza = Math.floor(b / 4);
      var spokojnie = T.sekcja === 'wstep' || T.sekcja === 'koda';
      var ileAk = T.akordy.length, dlSeg = 6 / ileAk, s, i;
      for (s = 0; s < ileAk; s++) {
        var ak = AK[T.akordy[s]], es = e0 + s * dlSeg, tKon = czas[es + dlSeg];
        var pFr = (es - fraza * 24) / 24;
        var luk = (0.80 + 0.20 * Math.sin(Math.PI * Math.pow(pFr, 1.3))) * dynFr[fraza] * T.dyn;
        zd.push({ typ: 'b', t: czas[es] + 0.004 * rng(), tKon: tKon, midi: ak.bas, glos: luk });
        zd.push({ typ: 'p', t: czas[es], tKon: tKon, nuty: [ak.g[1], ak.g[2], ak.g[3]], glos: luk });
        var wzor = (dlSeg === 6 ? WZORY_6[spokojnie ? 0 : Math.floor(rng() * WZORY_6.length)] : WZORY_3[Math.floor(rng() * WZORY_3.length)]).slice();
        // rozłożenie akordu od dołu: na początku frazy zawsze, poza tym czasem; szybkość za każdym razem inna
        var rozloz = s === 0 && (b % 4 === 0 || rng() < 0.16);
        if (rozloz) {
          var krok = 0.020 + 0.034 * rng();
          for (i = 1; i <= 3; i++) {
            zd.push({ typ: 'g', t: czas[es] + krok * i * (0.9 + 0.2 * rng()), tR: czas[es], e: es, midi: ak.g[i], struna: 'g' + i,
              glos: ogr(luk * (0.50 + 0.07 * i) * (0.9 + 0.2 * rng()), 0.05, 1), tlum: tKon + 0.02 + 0.06 * rng(), rozl: true });
          }
          wzor[1] = -1;                                                  // po rozłożeniu chwila oddechu
        }
        if (!spokojnie && nr > 0 && rng() < 0.09) wzor[dlSeg === 6 ? 4 : 2] = -1;   // w powtórkach czasem jedna nuta mniej
        for (i = 0; i < dlSeg; i++) {
          if (wzor[i] < 0) continue;
          var e = es + i, poz = e % 6;
          var pN = (e - fraza * 24) / 24;
          var lukN = (0.80 + 0.20 * Math.sin(Math.PI * Math.pow(pN, 1.3))) * dynFr[fraza] * T.dyn;
          zd.push({ typ: 'g', t: czas[e] + (rng() * 2 - 1) * 0.006 + (poz % 3 ? 0.003 : 0), tR: czas[e], e: e, midi: ak.g[wzor[i]], struna: 'g' + wzor[i],
            glos: ogr(lukN * AKCENT_G[poz] * (0.88 + 0.24 * rng()), 0.05, 1), tlum: tKon + 0.02 + 0.07 * rng() });
        }
      }
      // melodia
      for (i = 0; i < T.mel.length; i++) {
        var m = T.mel[i], em = e0 + m.poz, pM = (em - fraza * 24) / 24;
        var lukM = (0.78 + 0.22 * Math.sin(Math.PI * Math.pow(pM, 1.3))) * dynFr[fraza] * T.dyn;
        var przes = melOff[fraza] * (0.75 + 0.5 * rng()) + (rng() * 2 - 1) * 0.003;
        var tm = czas[em] + przes;
        var gl = ogr(lukM * AKCENT_M[m.poz % 6] * (0.93 + 0.14 * rng()), 0.05, 1);
        if (poprzMel !== null && (m.poz === 0 || m.poz === 3) && m.dl >= 2 && em % 24 !== 0 && rng() < przednutki) {
          var k = SKALA.indexOf(m.midi), pn = poprzMel > m.midi ? SKALA[k + 1] : SKALA[k - 1];
          if (pn >= 67 && pn <= 81) zd.push({ typ: 'm', t: tm - (0.075 + 0.03 * rng()), midi: pn, struna: 'mel', glos: gl * 0.5, tlum: tm + 0.05, ozdobnik: true });
        }
        zd.push({ typ: 'm', t: tm, tR: czas[em], e: em, midi: m.midi, struna: 'mel', glos: gl,
          tlum: czas[Math.min(OSEMEK, em + m.dl + 2)] + 0.3 * rng() });
        poprzMel = m.midi;
      }
    }
    for (i = 0; i < zd.length; i++) if (zd[i].t < 0) zd[i].t = 0;
    zd.sort(function (a, c) { return a.t - c.t; });
    return { zd: zd, dl: czas[OSEMEK], czas: czas };
  }

  // ── struna Karplusa-Stronga ─────────────────────────────────────────────────────────────────────────
  // typ 'g' = gitara (akompaniament), 'm' = harfa/flażolet (melodia: szarpnięcie przy środku struny – czystszy ton)
  // war 0/1 = dwa „palce”: inne miejsce szarpnięcia (inny grzebień widma), inny szum, trochę inne wybrzmienie
  function wyliczStrune(typ, midi, war, fs) {
    var mel = typ === 'm', f0 = hz(midi), w = 2 * Math.PI * f0 / fs;
    var rng = los32((0x9E3779B1 ^ Math.imul(midi * 4 + war * 2 + (mel ? 1 : 0), 0x45D9F3B)) >>> 0);
    var u = ogr((midi - 43) / 38, 0, 1);
    var t60 = (4 - 2 * u) * (war ? 0.88 : 1.05);                        // czas wybrzmienia: 4 s na dole, 2 s na górze
    var dlSek = mel ? ogr(t60 * 0.95, 2.2, 3.4) : 2.5;                  // akompaniament i tak jest tłumiony przy zmianie akordu
    var ile = Math.floor(dlSek * fs), out = new Float32Array(ile);

    // filtr pętli: trzy współczynniki [a, 1-2a, a] – opóźnienie dokładnie 1 próbka, tłumi wysokie składowe
    var a = war ? 0.22 : 0.25, g = Math.pow(10, -3 / (f0 * t60)), rho;
    for (;;) {
      var sn = Math.sin(w / 2);
      rho = g / (1 - 4 * a * sn * sn);
      if (rho <= 0.99995 || a <= 0.02) break;
      a -= 0.01;
    }
    if (rho > 0.99995) rho = 0.99995;

    // długość linii: całkowita N + filtr wszechprzepustowy o opóźnieniu d (strojenie ułamkowe)
    var P = fs / f0, N = Math.floor(P - 1 - 0.15), d = P - 1 - N;
    var C = Math.sin((1 - d) * w / 2) / Math.sin((1 + d) * w / 2);

    // pobudzenie: szum, przyciemniony (dwa przejścia filtra, kołowo), grzebień miejsca szarpnięcia, bez składowej stałej
    // (z czterech losowań szumu wybierany jest przebieg o najmniejszym współczynniku szczytu – równiejsze ataki)
    var linia = new Float64Array(N), i, k, proba, najl = null, najlWsp = 1e9;
    var fc = mel ? 1500 + 4 * f0 : 1300 + 5 * f0, al = 1 - Math.exp(-2 * Math.PI * fc / fs), z;
    var beta = mel ? (war ? 0.43 : 0.5) : (war ? 0.31 : 0.21), prz = Math.max(1, Math.round(beta * N));
    for (proba = 0; proba < 4; proba++) {
      var kand = new Float64Array(N);
      for (i = 0; i < N; i++) kand[i] = rng() * 2 - 1;
      for (k = 0; k < 2; k++) { z = 0; for (i = 0; i < 2 * N; i++) { z += al * (kand[i % N] - z); if (i >= N) kand[i - N] = z; } }
      var kopia = new Float64Array(kand);
      for (i = 0; i < N; i++) kand[i] = kopia[i] - kopia[(i - prz + N) % N];
      var sr = 0, en0 = 0, mx0 = 0;
      for (i = 0; i < N; i++) sr += kand[i];
      sr /= N;
      for (i = 0; i < N; i++) { kand[i] -= sr; en0 += kand[i] * kand[i]; if (Math.abs(kand[i]) > mx0) mx0 = Math.abs(kand[i]); }
      var wsp = mx0 / Math.sqrt(en0 / N + 1e-20);
      if (wsp < najlWsp) { najlWsp = wsp; najl = kand; }
    }
    linia.set(najl);

    // pętla
    var p = 0, x1 = 0, x2 = 0, lp1 = 0, ap1 = 0, x, lp, ap;
    for (i = 0; i < ile; i++) {
      x = linia[p];
      out[i] = x;
      lp = a * x + (1 - 2 * a) * x1 + a * x2; x2 = x1; x1 = x;
      ap = C * lp + lp1 - C * ap1; lp1 = lp; ap1 = ap;
      linia[p] = rho * ap;
      if (++p >= N) p = 0;
    }

    // szum palca przy ataku (krótki, pasmowy), miękki początek, usunięcie składowej stałej, wygaszenie końca
    var szczyt = 0; for (i = 0; i < Math.min(ile, fs * 0.05); i++) if (Math.abs(out[i]) > szczyt) szczyt = Math.abs(out[i]);
    var ilePalca = Math.floor(fs * 0.03), a1 = 1 - Math.exp(-2 * Math.PI * 2400 / fs), a2 = 1 - Math.exp(-2 * Math.PI * 600 / fs), z1 = 0, z2 = 0;
    var poziomPalca = szczyt * (mel ? 0.05 : 0.10) * (war ? 1.3 : 0.8), tauPalca = fs * (mel ? 0.004 : 0.006);
    for (i = 0; i < ilePalca; i++) { var sz = rng() * 2 - 1; z1 += a1 * (sz - z1); z2 += a2 * (sz - z2); out[i] += (z1 - z2) * poziomPalca * Math.exp(-i / tauPalca); }
    var ileAtaku = Math.floor(fs * (mel ? 0.004 : 0.002));
    for (i = 0; i < ileAtaku; i++) out[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / ileAtaku);
    var R = 1 - 2 * Math.PI * 25 / fs, px = 0, py = 0, y;
    for (i = 0; i < ile; i++) { y = out[i] - px + R * py; px = out[i]; py = y; out[i] = y; }
    var ileKonca = Math.floor(fs * 0.25);
    for (i = 0; i < ileKonca; i++) out[ile - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / ileKonca);

    // wyrównanie głośności między wysokościami: wartość skuteczna pierwszych 0,4 s
    var ileRms = Math.min(ile, Math.floor(fs * 0.4)), en = 0, mx = 0;
    for (i = 0; i < ileRms; i++) en += out[i] * out[i];
    var skala = 0.2 / Math.sqrt(en / ileRms + 1e-12);
    for (i = 0; i < ile; i++) { var v = Math.abs(out[i]) * skala; if (v > mx) mx = v; }
    if (mx > 0.98) skala *= 0.98 / mx;
    for (i = 0; i < ile; i++) out[i] *= skala;
    return out;
  }

  // ── impuls pogłosu: wczesne odbicia + rozproszony ogon ok. 2,5 s, ciemniejący z czasem ─────────────────
  var ODBICIA = [
    [[0.0113, 0.50], [0.0191, -0.40], [0.0277, 0.34], [0.0359, -0.27], [0.0463, 0.21], [0.0587, -0.16], [0.0719, 0.12]],
    [[0.0137, -0.48], [0.0211, 0.41], [0.0251, -0.31], [0.0389, 0.26], [0.0491, -0.2], [0.0613, 0.15], [0.0761, -0.11]]
  ];
  function wyliczPoglos(fs, kanal) {
    var dl = 2.5, ile = Math.floor(dl * fs), out = new Float32Array(ile), rng = los32(0xC0FFEE + kanal * 0x1F123);
    var tau = dl / 6.91, sigma = Math.sqrt(2 / (fs * tau)) * 1.732 * 0.9, z = 0, i;
    var obw = 1, krokObw = Math.exp(-1 / (fs * tau)), al = 1, wzm = 0, pocz = Math.floor(0.02 * fs), ileNar = Math.floor(0.05 * fs);
    for (i = pocz; i < ile; i++) {
      if ((i & 127) === 0 || i === pocz) {                              // barwa ogona zmienia się wolno – przeliczaj co 128 próbek
        var fc = 1100 + 4200 * Math.exp(-(i / fs) / 0.9);
        al = 1 - Math.exp(-2 * Math.PI * fc / fs); wzm = sigma * 0.6 / Math.sqrt(al);
        obw = Math.exp(-(i / fs) / tau);
      }
      var narost = i - pocz < ileNar ? (i - pocz) / ileNar : 1;
      z += al * ((rng() * 2 - 1) * wzm * obw * narost - z);
      obw *= krokObw;
      out[i] = z;
    }
    ODBICIA[kanal].forEach(function (o) {
      var k = Math.floor(o[0] * fs);
      out[k - 1] += o[1] * 0.25; out[k] += o[1] * 0.5; out[k + 1] += o[1] * 0.25;
    });
    var R = 1 - 2 * Math.PI * 60 / fs, px = 0, py = 0, y;
    for (i = 0; i < ile; i++) { y = out[i] - px + R * py; px = out[i]; py = y; out[i] = y; }
    var ileKonca = Math.floor(fs * 0.2);
    for (i = 0; i < ileKonca; i++) out[ile - 1 - i] *= i / ileKonca;
    return out;
  }

  // ── pamięć podręczna buforów (wspólna dla kolejnych graj; 31 wysokości × 2 warianty, mono, 2,2–3,4 s) ───
  var PAMIEC = {};                      // PAMIEC[fs]['g62.0'] = AudioBuffer
  var POGLOS = {};                      // POGLOS[fs] = AudioBuffer (stereo)
  var diag = { ziarno: null, dziennik: null, ostatni: null };

  function listaBuforow() {             // w kolejności pierwszego użycia w utworze; najpierw wariant 0, potem 1
    var widziane = {}, w0 = [], w1 = [], pierwsze = 0;
    function dodaj(typ, midi) { var k = typ + midi; if (!widziane[k]) { widziane[k] = 1; w0.push([typ, midi, 0]); w1.push([typ, midi, 1]); } }
    TAKTY.forEach(function (T, b) {
      T.akordy.forEach(function (a) { AK[a].g.forEach(function (m) { dodaj('g', m); }); });
      T.mel.forEach(function (m) { dodaj('m', m.midi); });
      if (b === 1) pierwsze = w0.length;                              // tyle wystarczy na pierwsze dwa takty
    });
    SKALA.forEach(function (m) { if (m >= 67) dodaj('m', m); });       // przednutki
    return { lista: w0.concat(w1), pierwsze: pierwsze };
  }

  // ── granie ──────────────────────────────────────────────────────────────────────────────────────────
  function graj(ctx, wyjscie) {
    var fs = ctx.sampleRate;
    var offline = typeof ctx.startRendering === 'function' || typeof ctx.resume !== 'function';
    var pam = PAMIEC[fs] || (PAMIEC[fs] = {});
    var rng = los32(diag.ziarno !== null ? diag.ziarno : (offline ? 0x1A2B3C : Math.floor(Math.random() * 0x7FFFFFFF)));
    var stat = { najdluzszyBlokMs: 0, blokow: 0, przygotowanieMs: 0, doliczoneWBiegu: 0, zPamieci: 0, blokiMs: [] };
    diag.ostatni = stat;

    var zywe = [];                      // grające źródła (z węzłami do rozłączenia)
    var stale = [];                     // węzły stałe toru
    var zegar = 0, licznikPrzygot = 0, licznikKonca = 0, zatrzymany = false, sprzatniety = false;
    function wezel(x) { stale.push(x); return x; }

    // tor: struny → pudło (3 szerokie rezonanse) → suma; wysyłka do pogłosu; pad i bas osobno
    var szStruny = wezel(ctx.createGain());
    var pudlo = [[105, 1.3, 2.5], [205, 1.5, 3.0], [410, 1.2, 2.5]].map(function (r) {
      var f = wezel(ctx.createBiquadFilter()); f.type = 'peaking'; f.frequency.value = r[0]; f.Q.value = r[1]; f.gain.value = r[2]; return f;
    });
    var suma = wezel(ctx.createGain());
    szStruny.connect(pudlo[0]); pudlo[0].connect(pudlo[1]); pudlo[1].connect(pudlo[2]); pudlo[2].connect(suma);
    var padFiltr = wezel(ctx.createBiquadFilter()); padFiltr.type = 'lowpass'; padFiltr.frequency.value = 520; padFiltr.Q.value = 0;
    var szPad = wezel(ctx.createGain()); szPad.gain.value = 1; padFiltr.connect(szPad); szPad.connect(suma);
    var szBas = wezel(ctx.createGain()); szBas.gain.value = 1; szBas.connect(suma);
    var wysylka = wezel(ctx.createGain()); wysylka.gain.value = 1;
    var wysPad = wezel(ctx.createGain()); wysPad.gain.value = 0.5;
    var przedOp = wezel(ctx.createDelay(0.1)); przedOp.delayTime.value = 0.012;
    var splot = wezel(ctx.createConvolver());
    var mokry = wezel(ctx.createGain()); mokry.gain.value = GL_POGLOS;
    pudlo[2].connect(wysylka); szPad.connect(wysPad); wysPad.connect(wysylka);
    wysylka.connect(przedOp); przedOp.connect(splot); splot.connect(mokry); mokry.connect(suma);
    var gorno = wezel(ctx.createBiquadFilter()); gorno.type = 'highpass'; gorno.frequency.value = 72; gorno.Q.value = 0;
    var dolno = wezel(ctx.createBiquadFilter()); dolno.type = 'lowpass'; dolno.frequency.value = 5000; dolno.Q.value = -3;
    var kompr = wezel(ctx.createDynamicsCompressor());
    kompr.threshold.value = -22; kompr.knee.value = 12; kompr.ratio.value = 3; kompr.attack.value = 0.015; kompr.release.value = 0.35;
    var wyrown = wezel(ctx.createGain()); wyrown.gain.value = GL_WYJSCIE;
    var glowny = wezel(ctx.createGain()); glowny.gain.value = 1;
    suma.connect(gorno); gorno.connect(dolno); dolno.connect(kompr); kompr.connect(wyrown); wyrown.connect(glowny); glowny.connect(wyjscie);

    function ustawPoglos() {
      if (!POGLOS[fs]) {
        var b = ctx.createBuffer(2, Math.floor(2.5 * fs), fs);
        b.getChannelData(0).set(wyliczPoglos(fs, 0)); b.getChannelData(1).set(wyliczPoglos(fs, 1));
        POGLOS[fs] = b;
      }
      splot.buffer = POGLOS[fs];
    }
    function zrobBufor(typ, midi, war) {
      var k = typ + midi + '.' + war;
      if (pam[k]) return pam[k];
      var dane = wyliczStrune(typ, midi, war, fs), b = ctx.createBuffer(1, dane.length, fs);
      b.getChannelData(0).set(dane);
      pam[k] = b;
      return b;
    }
    function wezBufor(typ, midi, war) {  // wybrany wariant, a gdy jeszcze niegotowy – drugi; w ostateczności dolicz od ręki
      var b = pam[typ + midi + '.' + war] || pam[typ + midi + '.' + (1 - war)];
      if (!b) { b = zrobBufor(typ, midi, war); stat.doliczoneWBiegu++; }
      return b;
    }

    function sledz(src, wezly, koniec) {
      var wpis = { src: src, wezly: wezly };
      zywe.push(wpis);
      src.onended = function () {
        var i = zywe.indexOf(wpis);
        if (i >= 0) zywe.splice(i, 1);
        try { src.disconnect(); } catch (e) {}
        for (var j = 0; j < wezly.length; j++) { try { wezly[j].disconnect(); } catch (e2) {} }
      };
      src.stop(koniec);
    }

    var struny = {};                    // ostatnia nuta na każdej „strunie” (do tłumienia przy następnym szarpnięciu)
    var stroj = {};                     // stałe drobne odstrojenie każdej wysokości (jak na prawdziwym instrumencie)
    function centy(klucz) { if (stroj[klucz] === undefined) stroj[klucz] = (rng() * 2 - 1) * 2.5; return stroj[klucz] + (rng() * 2 - 1) * 2.2; }

    function zagrajStrune(z, t) {
      var mel = z.typ === 'm', war = rng() < 0.5 ? 0 : 1, buf = wezBufor(z.typ, z.midi, war);
      var odstr = centy(z.typ + z.midi), tempoOdtw = Math.pow(2, odstr / 1200);
      var src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = tempoOdtw;
      // siła szarpnięcia: głośność i barwa razem (mocniej = jaśniej)
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0;
      var jasnosc = mel ? 1100 + 3600 * Math.pow(z.glos, 1.3) + 2 * hz(z.midi) : 650 + 3000 * Math.pow(z.glos, 1.4) + 2 * hz(z.midi);
      jasnosc = Math.min(5200, jasnosc * (0.9 + 0.2 * rng()));
      f.frequency.value = jasnosc;
      var g = ctx.createGain(), amp = (mel ? GL_MELODIA : GL_GITARA) * Math.pow(z.glos, 1.25);
      g.gain.setValueAtTime(amp, t);
      var tlum = Math.max(obiegStart + z.tlum, t + 0.05), tau = mel ? 0.30 + 0.2 * rng() : 0.10 + 0.08 * rng();
      g.gain.setTargetAtTime(0, tlum, tau);
      src.connect(f); f.connect(g); g.connect(szStruny);
      var koniec = Math.min(t + buf.duration / tempoOdtw, tlum + 8 * tau) + 0.03;
      // poprzednia nuta na tej samej strunie: palec ją tłumi (gitara – krótko przed szarpnięciem; harfa – łagodnie po)
      var pop = struny[z.struna];
      if (pop && pop.koniec > t) {
        if (mel) pop.g.gain.setTargetAtTime(0, t + (pop.ozdobnik ? 0 : 0.03), pop.ozdobnik ? 0.03 : 0.16 + 0.1 * rng());
        else pop.g.gain.setTargetAtTime(0, Math.max(t - 0.014, pop.t + 0.02), 0.012 + 0.012 * rng());
      }
      struny[z.struna] = { g: g, koniec: koniec, t: t, ozdobnik: !!z.ozdobnik };
      src.start(t);
      sledz(src, [f, g], koniec);
      if (diag.dziennik) diag.dziennik.push({ typ: z.typ, t: t, tR: z.tR, e: z.e, obiegStart: obiegStart, nr: nrObiegu, midi: z.midi, amp: amp, jasnosc: jasnosc, centy: odstr, war: war, rozl: !!z.rozl, ozdobnik: !!z.ozdobnik });
    }

    function zagrajBas(z, t) {          // miękki bas: sinus + druga i trzecia składowa (słyszalny na głośniku telefonu)
      var f0 = hz(z.midi), g = ctx.createGain(), poziom = GL_BAS * (0.75 + 0.25 * z.glos), tk = Math.max(obiegStart + z.tKon, t + 0.2);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(poziom, t + 0.045);
      g.gain.setTargetAtTime(poziom * 0.62, t + 0.05, 0.5);
      g.gain.setTargetAtTime(0, tk - 0.06, 0.12);
      g.connect(szBas);
      var skl = [[1, 1], [2, 0.5], [3, 0.2]], wezly = [g], pierwszy = null;
      for (var i = 0; i < skl.length; i++) {
        var o = ctx.createOscillator(), og = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f0 * skl[i][0]; og.gain.value = skl[i][1];
        o.connect(og); og.connect(g); o.start(t);
        if (i === 0) pierwszy = o; else { o.stop(tk + 1.1); wezly.push(o, og); }
        if (i === 0) wezly.push(og);
      }
      sledz(pierwszy, wezly, tk + 1.1);
    }

    function zagrajPad(z, t) {          // bardzo cichy, ciepły podkład: odstrojone piły przez filtr dolnoprzepustowy
      var g = ctx.createGain(), poziom = GL_PAD * (0.8 + 0.2 * z.glos), tk = Math.max(obiegStart + z.tKon, t + 0.3);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(poziom, t + Math.min(0.8, (tk - t) * 0.6));
      g.gain.setTargetAtTime(0, tk, 0.45);
      g.connect(padFiltr);
      var wezly = [g], pierwszy = null;
      for (var i = 0; i < z.nuty.length; i++) {
        for (var j = 0; j < 2; j++) {
          var o = ctx.createOscillator(); o.type = 'sawtooth';
          o.frequency.value = hz(z.nuty[i]) * Math.pow(2, (j ? 6 : -6) * (0.8 + 0.4 * rng()) / 1200);
          o.connect(g); o.start(t);
          if (!pierwszy) pierwszy = o; else { o.stop(tk + 3.2); wezly.push(o); }
        }
      }
      sledz(pierwszy, wezly, tk + 3.2);
    }

    // planista
    var obieg = null, obiegStart = 0, nrObiegu = 0, wsk = 0;
    function planuj(doKiedy) {
      var teraz0 = ctx.currentTime;
      for (;;) {
        if (!obieg) { obieg = budujObieg(rng, nrObiegu); wsk = 0; }
        if (wsk >= obieg.zd.length) { obiegStart += obieg.dl; nrObiegu++; obieg = null; continue; }
        var z = obieg.zd[wsk], t = obiegStart + z.t;
        if (t > doKiedy) break;
        wsk++;
        if (t < teraz0 - 0.03) continue;                                 // spóźnione (np. karta była uśpiona) – pomiń, nie graj hurtem
        if (t < teraz0 + 0.004) t = teraz0 + 0.004;
        if (z.typ === 'b') zagrajBas(z, t); else if (z.typ === 'p') zagrajPad(z, t); else zagrajStrune(z, t);
      }
    }

    function sprzataj() {
      if (sprzatniety) return;
      sprzatniety = true;
      if (zegar) { clearInterval(zegar); zegar = 0; }
      if (licznikPrzygot) { clearTimeout(licznikPrzygot); licznikPrzygot = 0; }
      licznikKonca = 0;
      var kopia = zywe.slice(), i, j;
      zywe.length = 0;
      for (i = 0; i < kopia.length; i++) {
        kopia[i].src.onended = null;
        try { kopia[i].src.stop(); } catch (e) {}
        try { kopia[i].src.disconnect(); } catch (e1) {}
        for (j = 0; j < kopia[i].wezly.length; j++) {
          try { if (kopia[i].wezly[j].stop) kopia[i].wezly[j].stop(); } catch (e2) {}
          try { kopia[i].wezly[j].disconnect(); } catch (e3) {}
        }
      }
      for (i = 0; i < stale.length; i++) { try { stale[i].disconnect(); } catch (e4) {} }
      struny = {};
    }

    if (offline) {
      // render: wszystko od ręki i cały plan naraz
      ustawPoglos();
      listaBuforow().lista.forEach(function (x) { zrobBufor(x[0], x[1], x[2]); });
      obiegStart = ctx.currentTime + 0.1;
      planuj(ctx.length / fs);
    } else {
      // na żywo: bufory liczone partiami – jeden bufor na jeden blok pracy, start po małym zestawie (pierwsze dwa takty)
      var tPocz = teraz(), spis = listaBuforow(), kolejka = [], ruszyl = false;
      var rusz = function () {
        ruszyl = true;
        stat.przygotowanieMs = teraz() - tPocz;
        obiegStart = ctx.currentTime + 0.1;
        planuj(ctx.currentTime + OKNO);
        zegar = setInterval(function () { if (!zatrzymany) planuj(ctx.currentTime + OKNO); }, CO_ILE_MS);
      };
      if (!POGLOS[fs]) {
        var kan = [null, null];
        kolejka.push(function () { kan[0] = wyliczPoglos(fs, 0); });
        kolejka.push(function () { kan[1] = wyliczPoglos(fs, 1); });
        kolejka.push(function () { var b = ctx.createBuffer(2, kan[0].length, fs); b.getChannelData(0).set(kan[0]); b.getChannelData(1).set(kan[1]); POGLOS[fs] = b; splot.buffer = b; });
      } else {
        kolejka.push(function () { splot.buffer = POGLOS[fs]; });
      }
      var reszta = [];
      spis.lista.forEach(function (x, i) {
        if (pam[x[0] + x[1] + '.' + x[2]]) { stat.zPamieci++; return; }
        (i < spis.pierwsze ? kolejka : reszta).push(function () { zrobBufor(x[0], x[1], x[2]); });
      });
      kolejka.push(rusz);
      kolejka = kolejka.concat(reszta);
      var krok = function () {
        licznikPrzygot = 0;
        if (zatrzymany) return;
        var t0 = teraz();
        kolejka.shift()();
        var ms = teraz() - t0;
        stat.blokow++; stat.blokiMs.push(Math.round(ms * 10) / 10); if (ms > stat.najdluzszyBlokMs) stat.najdluzszyBlokMs = ms;
        if (kolejka.length) licznikPrzygot = setTimeout(krok, ruszyl ? 40 : 0);
      };
      licznikPrzygot = setTimeout(krok, 0);
    }

    return {
      stop: function (sek) {
        if (zatrzymany) return;
        zatrzymany = true;
        if (typeof sek !== 'number' || !(sek >= 0)) sek = 1.5;
        sek = Math.max(0.03, sek);
        if (zegar) { clearInterval(zegar); zegar = 0; }
        if (licznikPrzygot) { clearTimeout(licznikPrzygot); licznikPrzygot = 0; }
        var t = ctx.currentTime;
        try {
          glowny.gain.cancelScheduledValues(t);
          glowny.gain.setValueAtTime(glowny.gain.value, t);
          glowny.gain.linearRampToValueAtTime(0, t + sek);
        } catch (e) {}
        if (offline) {
          // w renderze nie ma liczników: źródła kończą się same tuż po wyciszeniu
          zywe.slice().forEach(function (w) {
            try { w.src.stop(t + sek + 0.05); } catch (e) {}
            w.wezly.forEach(function (x) { try { if (x.stop) x.stop(t + sek + 0.05); } catch (e2) {} });
          });
        } else {
          licznikKonca = setTimeout(sprzataj, Math.ceil((sek + 0.12) * 1000));
        }
      }
    };
  }

  // partytura do sprawdzeń (nuty tematu, akordy)
  function partytura() {
    return TAKTY.map(function (T, i) {
      return { takt: i + 1, sekcja: T.sekcja, akordy: T.akordy.map(function (a) { return { nazwa: a, bas: AK[a].bas, pc: AK[a].pc.slice(), g: AK[a].g.slice() }; }),
        mel: T.mel.map(function (m) { return { poz: m.poz, midi: m.midi, dl: m.dl }; }) };
    });
  }
  diag.partytura = partytura;
  diag.struna = wyliczStrune;
  diag.poglos = wyliczPoglos;
  diag.obieg = function (ziarno, nr) { return budujObieg(los32(ziarno), nr || 0); };
  diag.tempoBazowe = TEMPO;

  window.JASIEN_MUZYKA = window.JASIEN_MUZYKA || {};
  window.JASIEN_MUZYKA.c = {
    nazwa: 'Gitara nad wodą',
    opis: 'Spokojna kołysanka w D-dur na 6/8: śpiewna melodia harfy nad arpeggiem gitary (struny Karplusa-Stronga), z cichym ciepłym podkładem, miękkim basem i pogłosem.',
    graj: graj,
    _diag: diag
  };
})();
