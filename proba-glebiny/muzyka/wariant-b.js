// Muzyka do opowieści „Głębiny” – WARIANT B: miękkie pianino elektryczne i flet.
// Utwór własny (melodia i harmonia napisane od zera), generowany w przeglądarce przez Web Audio – bez plików i bibliotek.
// G-dur, 4/4, ok. 72 uderzeń na minutę (tempo oddycha). Forma: wstęp (2 takty) – temat A (8) – wariacja A1 (8)
// – część środkowa B w e-moll (8) – powrót A2 (8) = 34 takty, ok. 115 s, potem pętla od wstępu.
// Ma brzmieć jak grane ręką, nie przez automat: każdy obieg pętli jest generowany od nowa – inna mapa tempa (zwolnienia
// na końcach fraz), łuk dynamiki we frazie, flet grany legato z oddechami, nuty poza siatką, każda trochę inna.
// UWAGA: w tym pliku nie wolno użyć znaku odwrotnego apostrofu (plik bywa wklejany do szablonu).
(function () {
  'use strict';

  var TEMPO = 72;
  var CW = 60 / TEMPO;          // ćwierćnuta w sekundach (średnio)
  var OKNO = 1.5;               // wyprzedzenie planowania (s)
  var CO_ILE = 200;             // co ile ms budzi się planista

  // ── nuty ─────────────────────────────────────────────────────────────────────────────────────────
  var NAZWY = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(n) {            // 'F#5' -> 78
    var pc = NAZWY[n.charAt(0)], i = 1;
    if (n.charAt(1) === '#') { pc += 1; i = 2; }
    return 12 * (parseInt(n.substring(i), 10) + 1) + pc;
  }
  function hz(m, centy) { return 440 * Math.pow(2, (m - 69 + (centy || 0) / 100) / 12); }
  function los(a, b) { return a + Math.random() * (b - a); }
  function wybierz(L) { return L[Math.floor(Math.random() * L.length)]; }

  // ── akordy: składniki (klasy dźwięków), bas, kwinta basu, układ dla pianina (od dołu) ──────────────
  var AK = {
    'G':     { pc: [7, 11, 2],    bas: 43, bas5: 50, uklad: [55, 62, 67, 71] },
    'G/B':   { pc: [7, 11, 2],    bas: 47, bas5: 50, uklad: [55, 62, 67, 71] },
    'Em':    { pc: [4, 7, 11],    bas: 40, bas5: 47, uklad: [52, 59, 64, 67] },
    'C':     { pc: [0, 4, 7],     bas: 48, bas5: 43, uklad: [55, 60, 64, 67] },
    'D':     { pc: [2, 6, 9],     bas: 50, bas5: 45, uklad: [54, 57, 62, 66] },
    'Dsus4': { pc: [2, 7, 9],     bas: 50, bas5: 45, uklad: [57, 62, 67, 69] },
    'D7':    { pc: [2, 6, 9, 0],  bas: 50, bas5: 45, uklad: [54, 57, 60, 62] },
    'Am':    { pc: [9, 0, 4],     bas: 45, bas5: 52, uklad: [57, 60, 64, 69] },
    'Am7':   { pc: [9, 0, 4, 7],  bas: 45, bas5: 52, uklad: [57, 60, 64, 67] },
    'Bm':    { pc: [11, 2, 6],    bas: 47, bas5: 42, uklad: [54, 59, 62, 66] }
  };

  // ── partytura. Takt: ak = [[od której ćwierci, akord], …], mel = [[początek, długość (w ćwierciach), nuta], …],
  //    inne = odmiany melodii tego taktu, losowane przy kolejnych obiegach pętli ─────────────────────────
  function T(ak, mel, inne) { return { ak: ak, mel: mel || [], inne: inne || [] }; }
  var WSTEP = [
    T([[0, 'G']]),
    T([[0, 'Dsus4']])
  ];
  var TEMAT_A = [
    T([[0, 'G']],               [[0, 1.5, 'D5'], [1.5, 0.5, 'E5'], [2, 1.5, 'G5'], [3.5, 0.5, 'F#5']]),
    T([[0, 'Em']],              [[0, 2.5, 'E5'], [3, 0.5, 'B4'], [3.5, 0.5, 'D5']]),
    T([[0, 'C']],               [[0, 1.5, 'E5'], [1.5, 0.5, 'D5'], [2, 1, 'C5'], [3, 1, 'E5']]),
    T([[0, 'D']],               [[0, 2.5, 'D5']],
                                [[[0, 2, 'D5'], [2, 1, 'F#5']]]),
    T([[0, 'Em']],              [[0, 1.5, 'G5'], [1.5, 0.5, 'A5'], [2, 1.5, 'B5'], [3.5, 0.5, 'A5']]),
    T([[0, 'C']],               [[0, 2, 'G5'], [2, 1, 'E5'], [3, 1, 'G5']],
                                [[[0, 1.5, 'G5'], [1.5, 0.5, 'A5'], [2, 1, 'G5'], [3, 1, 'E5']]]),
    T([[0, 'Am7'], [2, 'D7']],  [[0, 1.5, 'A5'], [1.5, 0.5, 'G5'], [2, 1.5, 'F#5'], [3.5, 0.5, 'E5']]),
    T([[0, 'G']],               [[0, 2.5, 'G5']])
  ];
  var WARIACJA_A1 = [
    T([[0, 'G']],               [[0, 1, 'D5'], [1, 0.5, 'B4'], [1.5, 0.5, 'D5'], [2, 1.5, 'G5'], [3.5, 0.5, 'F#5']]),
    T([[0, 'Em']],              [[0, 1.5, 'E5'], [1.5, 0.5, 'G5'], [2, 1.5, 'B5']],
                                [[[0, 1.5, 'E5'], [1.5, 0.5, 'F#5'], [2, 1.5, 'G5']]]),
    T([[0, 'C']],               [[0, 1.5, 'C6'], [1.5, 0.5, 'B5'], [2, 1, 'G5'], [3, 1, 'E5']]),
    T([[0, 'D']],               [[0, 1, 'F#5'], [1, 2, 'A5']]),
    T([[0, 'Em']],              [[0, 1.5, 'G5'], [1.5, 0.5, 'A5'], [2, 1, 'B5'], [3, 1, 'D6']]),
    T([[0, 'C']],               [[0, 1, 'C6'], [1, 0.5, 'B5'], [1.5, 0.5, 'A5'], [2, 1.5, 'G5'], [3.5, 0.5, 'E5']]),
    T([[0, 'Am7'], [2, 'D7']],  [[0, 1, 'E5'], [1, 1, 'A5'], [2, 1, 'F#5'], [3, 0.5, 'A5'], [3.5, 0.5, 'F#5']]),
    T([[0, 'G']],               [[0, 2.5, 'G5']])
  ];
  var SRODEK_B = [
    T([[0, 'Em']],              [[0, 1.5, 'B4'], [1.5, 0.5, 'E5'], [2, 1.5, 'G5']]),
    T([[0, 'Bm']],              [[0, 1.5, 'F#5'], [1.5, 0.5, 'E5'], [2, 1.5, 'D5']],
                                [[[0, 1, 'F#5'], [1, 0.5, 'E5'], [1.5, 0.5, 'D5'], [2, 1.5, 'B4']]]),
    T([[0, 'C']],               [[0, 1, 'E5'], [1, 1, 'G5'], [2, 1, 'C6'], [3, 1, 'A5']]),
    T([[0, 'G/B']],             [[0, 2.5, 'B5']]),
    T([[0, 'Am']],              [[0, 1.5, 'C6'], [1.5, 0.5, 'B5'], [2, 1, 'A5'], [3, 1, 'E5']]),
    T([[0, 'Em']],              [[0, 1.5, 'G5'], [1.5, 0.5, 'F#5'], [2, 1.5, 'E5']]),
    T([[0, 'C']],               [[0, 1, 'G5'], [1, 0.5, 'E5'], [1.5, 0.5, 'G5'], [2, 1.5, 'C6'], [3.5, 0.5, 'B5']]),
    T([[0, 'Dsus4'], [2, 'D']], [[0, 1.5, 'A5'], [1.5, 0.5, 'G5'], [2, 1.5, 'F#5']])
  ];
  var POWROT_A2 = TEMAT_A.slice(0, 6).concat([
    T([[0, 'Am7'], [2, 'D7']],  [[0, 1.5, 'A5'], [1.5, 0.5, 'B5'], [2, 1, 'A5'], [3, 1, 'F#5']]),
    T([[0, 'G']],               [[0, 3.5, 'G5']])
  ]);
  // sila: głośność fletu w części; pian: głośność pianina (we wstępie gra samo, więc mocniej – żeby poziom był równy);
  // rit: mocne zwolnienie w ostatnim takcie części (przed wejściem albo powrotem tematu)
  var FORMA = [
    { nazwa: 'wstęp',       takty: WSTEP,       sila: 0,    pian: 1.45, rit: 0.6 },
    { nazwa: 'temat A',     takty: TEMAT_A,     sila: 0.86, pian: 1.0,  rit: 0 },
    { nazwa: 'wariacja A1', takty: WARIACJA_A1, sila: 0.93, pian: 1.0,  rit: 0 },
    { nazwa: 'środek B',    takty: SRODEK_B,    sila: 0.84, pian: 1.0,  rit: 1 },
    { nazwa: 'powrót A2',   takty: POWROT_A2,   sila: 0.91, pian: 1.0,  rit: 0.8 }
  ];
  var TAKTY = [];
  FORMA.forEach(function (cz) {
    cz.takty.forEach(function (tk, i) { TAKTY.push({ ak: tk.ak, mel: tk.mel, inne: tk.inne, czesc: cz, nr: i, ostatni: i === cz.takty.length - 1 }); });
  });

  // układy arpeggia w ósemkach (liczby = numer dźwięku w układzie akordu; pierwszą ósemkę zajmuje rozłożony akord)
  var WZORY8 = [[0, 2, 3, 2, 1, 2, 3, 2], [0, 1, 2, 3, 2, 3, 1, 2], [0, 2, 1, 3, 2, 1, 3, 2], [0, 1, 2, 3, 0, 2, 3, 2]];
  var WZORY4 = [[0, 2, 3, 2], [0, 1, 3, 2], [0, 3, 2, 1]];
  var DOPOWIEDZENIA = [[74, 69, 74], [69, 74, 79], [79, 74, 69], [74, 79, 74]];   // drobna odpowiedź pianina we wstępie (Dsus4)
  var SKALA = [0, 2, 4, 6, 7, 9, 11];       // G-dur / e-moll naturalna – do ozdobników
  function sasiadGorny(m) {
    for (var k = 1; k <= 2; k++) { if (SKALA.indexOf((m + k) % 12) >= 0) return m + k; }
    return m + 2;
  }
  // łuk dynamiki we frazie czterotaktowej: narasta do szczytu ok. 3/5 frazy, potem opada (x = 0..1)
  function luk(x) { return Math.sin(Math.PI * Math.pow(Math.max(0, Math.min(1, x)), 1.3)); }

  // ── jeden obieg pętli: mapa tempa + wszystkie zdarzenia z czasem w sekundach od początku obiegu ───────────
  // zdarzenia: { g: 'p' pianino | 'b' bas | 'f' flet (grupa legato) | 'c' znacznik ćwierci | 'k' barwa, t, … }
  function generujObieg(nr) {
    var N = TAKTY.length * 4, tc = [0], dlc = [], k, i, j, Z = [];

    // 1) mapa tempa: zwolnienie na końcu każdej frazy, ritardando przed powrotem tematu, powolne „pływanie”
    var baza = CW * los(0.988, 1.014), plyw = 0, mocFrazy = 1;
    for (k = 0; k < N; k++) {
      var tk = TAKTY[Math.floor(k / 4)], w = k % 4, wstep = tk.czesc.takty.length === 2;
      var p = wstep ? 8 + tk.nr * 4 + w : (tk.nr % 4) * 4 + w;          // miejsce we frazie: 0..15
      if (p === 0 || k === 0) mocFrazy = los(0.6, 1.2);
      var krzywa = 0;
      if (p < 2) krzywa = 0.012 * (2 - p) / 2;
      else if (p < 12) krzywa = -0.017 * Math.sin(Math.PI * (p - 2) / 10);
      else if (p >= 13) krzywa = [0.018, 0.04, 0.068][p - 13] * mocFrazy;
      if (tk.ostatni && tk.czesc.rit > 0) krzywa = Math.max(krzywa, [0.03, 0.06, 0.1, 0.15][w] * tk.czesc.rit * los(0.85, 1.1));
      plyw = 0.9 * plyw + los(-1, 1) * 0.005;
      dlc[k] = baza * (1 + krzywa + plyw);
      tc[k + 1] = tc[k] + dlc[k];
    }
    function czas(b) { var c = Math.min(N - 1, Math.floor(b)); return tc[c] + (b - c) * dlc[c]; }
    for (k = 0; k < N; k++) Z.push({ g: 'c', t: tc[k], nr: k, dl: dlc[k] });

    // 2) pianino i bas
    for (var nt = 0; nt < TAKTY.length; nt++) {
      var takt = TAKTY[nt], cz = takt.czesc, b0 = nt * 4, wst = cz.takty.length === 2;
      var pf = wst ? 8 + takt.nr * 4 : (takt.nr % 4) * 4;
      Z.push({ g: 'k', t: czas(b0), jasnosc: los(2500, 3500) });
      for (i = 0; i < takt.ak.length; i++) {
        var od = takt.ak[i][0], dok = i + 1 < takt.ak.length ? takt.ak[i + 1][0] : 4, a = AK[takt.ak[i][1]];
        var ile = Math.round((dok - od) * 2), wz = wybierz(ile === 8 ? WZORY8 : WZORY4);
        var dyn = 0.9 + 0.16 * luk((pf + od) / 16);
        // lewa ręka: akord rozłożony od dołu (dwa albo trzy dźwięki, jeden po drugim)
        var ileRoz = ile === 8 && Math.random() < 0.55 ? 3 : 2, tR = czas(b0 + od) + los(-0.004, 0.006);
        for (j = 0; j < ileRoz; j++) {
          Z.push({ g: 'p', t: tR, siatka: czas(b0 + od), m: a.uklad[j], dl: (ile === 8 ? los(2.6, 3.3) : los(1.6, 1.9)) * CW,
                   v: [0.96, 0.8, 0.72][j] * dyn * los(0.9, 1.08), gl: cz.pian });
          tR += los(0.016, 0.032);
        }
        var bezOstatniej = ile === 8 && Math.random() < 0.15;
        for (j = 1; j < ile; j++) {
          if (bezOstatniej && j === ile - 1) continue;
          var n = a.uklad[wz[j]];
          var akcent = j === 4 ? 0.84 : (j % 2 === 0 ? 0.74 : 0.6);          // słabe części taktu ciszej
          if (wz[j] === 3 && Math.random() < 0.12) { n += 12; akcent *= 0.72; }  // czasem iskierka oktawę wyżej
          var b = b0 + od + j * 0.5;
          Z.push({ g: 'p', t: czas(b) + (j % 2 === 1 ? los(0.001, 0.013) : los(-0.006, 0.008)), siatka: czas(b), m: n,
                   dl: los(0.95, 1.45) * CW, v: akcent * dyn * los(0.86, 1.1), gl: cz.pian });
        }
        // bas: pryma na początek odcinka; w całotaktowym akordzie na „trzy” pryma albo kwinta
        Z.push({ g: 'b', t: czas(b0 + od) + los(-0.005, 0.007), siatka: czas(b0 + od), m: a.bas, dl: los(1.75, 1.95) * CW,
                 v: (od === 0 ? 0.97 : 0.86) * dyn * los(0.93, 1.05) });
        if (ile === 8) {
          Z.push({ g: 'b', t: czas(b0 + 2) + los(-0.004, 0.011), siatka: czas(b0 + 2), m: Math.random() < 0.35 ? a.bas5 : a.bas,
                   dl: los(1.6, 1.85) * CW, v: 0.8 * dyn * los(0.92, 1.05) });
        }
      }
      // wstęp, drugi takt: ciche dopowiedzenie w górnym rejestrze – za każdym obiegiem inne
      if (wst && takt.nr === 1) {
        var dop = wybierz(DOPOWIEDZENIA), bd = [1, 2, 3];
        for (j = 0; j < 3; j++) {
          if (j === 2 && Math.random() < 0.3) break;
          Z.push({ g: 'p', t: czas(b0 + bd[j]) + los(0.004, 0.02), siatka: czas(b0 + bd[j]), m: dop[j], dl: los(1.2, 1.7) * CW,
                   v: [0.66, 0.6, 0.7][j] * los(0.9, 1.1), gl: cz.pian * 0.8 });
        }
      }
    }

    // 3) flet: nuty całego obiegu, potem łączenie w grupy legato (jeden „dech” = jeden głos)
    var NU = [], przesFrazy = 0, drFrazy = 0;
    for (nt = 0; nt < TAKTY.length; nt++) {
      var tt = TAKTY[nt], mel = tt.mel;
      if (!mel.length) continue;
      if (tt.inne.length && nr > 0 && Math.random() < 0.45) mel = wybierz(tt.inne);   // przy powtórkach bywa odmiana taktu
      if (tt.nr % 4 === 0) {
        // mikroczas wspólny dla całej frazy: flet zwykle odrobinę za akompaniamentem, czasem przed nim
        przesFrazy = los(0.009, 0.022) * (Math.random() < 0.78 ? 1 : -1); drFrazy = 0;
      }
      for (i = 0; i < mel.length; i++) {
        var q = mel[i], m = midi(q[2]), bb = nt * 4 + q[0], mocna = q[0] === 0 || q[0] === 2;
        drFrazy = 0.7 * drFrazy + los(-0.004, 0.004);
        var x = ((tt.nr % 4) * 4 + q[0]) / 16;
        var v = tt.czesc.sila * (0.8 + 0.28 * luk(x)) * (mocna ? 1 : 0.93) * (1 + (m - 76) * 0.006) * los(0.94, 1.06);
        NU.push({ b: bb, kb: bb + q[1], m: m, v: v, mocna: mocna, dlb: q[1], siatka: czas(bb),
                  t: czas(bb) + przesFrazy + drFrazy, tk: czas(bb + q[1]) + przesFrazy + drFrazy });
      }
    }
    var grupa = null;
    for (i = 0; i < NU.length; i++) {
      var u = NU[i], po = i > 0 ? NU[i - 1] : null;
      var przerwa = !po || u.b - po.kb > 0.01;
      var nowa = przerwa || u.m === po.m || po.dlb >= 2.5 || Math.random() < 0.2;     // nowy atak językiem
      var cc = los(-3, 3) + (u.v - 0.85) * 8;                                         // głośniej = odrobinę wyżej
      var nuta = { t: u.t, m: u.m, v: u.v, centy: cc, siatka: u.siatka, dl: u.tk - u.t };
      if (nowa) {
        if (grupa && !przerwa) { var og = grupa.nuty[grupa.nuty.length - 1]; og.dl -= los(0.035, 0.06); }
        grupa = { g: 'f', t: u.t, nuty: [nuta] };
        Z.push(grupa);
      } else {
        // przednutka z góry przed dłuższą nutą na mocnej części – w legato, bez nowego ataku
        if (u.mocna && u.dlb >= 1 && Math.random() < 0.22) {
          var pn = grupa.nuty[grupa.nuty.length - 1], dp = los(0.06, 0.085);
          if (pn.dl > 0.3) {
            pn.dl -= dp;
            grupa.nuty.push({ t: u.t - dp, m: sasiadGorny(u.m), v: u.v * 0.8, centy: cc, dl: dp, ozdobnik: true });
          }
        }
        grupa.nuty.push(nuta);
      }
      // koniec frazy: oddech – ostatnia nuta przed pauzą kończy się trochę wcześniej, za każdym razem inaczej
      var nast = i + 1 < NU.length ? NU[i + 1] : null;
      if (!nast || nast.b - u.kb > 0.01) nuta.dl -= los(0.03, 0.14);
    }
    for (i = 0; i < Z.length; i++) if (Z[i].g === 'f') Z[i].t = Z[i].nuty[0].t;
    Z.sort(function (a1, a2) { return a1.t - a2.t; });
    return { dl: tc[N], zd: Z };
  }

  // ── pogłos: kilka wczesnych odbić + ogon z szumu o wykładniczym zaniku (ok. 2,2 s), z czasem coraz ciemniejszy ──
  function impuls(ctx) {
    var sr = ctx.sampleRate, n = Math.floor(sr * 2.2), buf = ctx.createBuffer(2, n, sr), wstep = Math.floor(sr * 0.022);
    for (var k = 0; k < 2; k++) {
      var d = buf.getChannelData(k), y = 0, suma = 0, i;
      for (i = wstep; i < n; i++) {
        var t = (i - wstep) / sr;
        var a = 0.42 - 0.3 * Math.min(1, t / 1.2);          // współczynnik filtru: coraz mniej góry
        y += a * ((Math.random() * 2 - 1) - y);
        d[i] = y * Math.exp(-t / 0.33) * Math.min(1, t / 0.03);
        suma += d[i];
      }
      var sr0 = suma / (n - wstep);
      for (i = wstep; i < n; i++) d[i] -= sr0;               // bez składowej stałej
      for (i = n - 2000; i < n; i++) d[i] *= (n - i) / 2000;
      // wczesne odbicia: pojedyncze, lekko rozmyte „klaśnięcia” w pierwszych 90 ms, inne w każdym kanale
      var czasy = [0.007, 0.013, 0.021, 0.031, 0.043, 0.058, 0.074, 0.089];
      for (var o = 0; o < czasy.length; o++) {
        var poz = Math.floor((czasy[o] + los(-0.002, 0.002)) * sr), amp = 0.55 * Math.exp(-czasy[o] / 0.05) * (Math.random() < 0.5 ? -1 : 1);
        for (i = 0; i < 6; i++) d[poz + i] += amp * [0.3, 0.7, 1, 0.75, 0.4, 0.15][i] * (i % 2 ? 0.6 : 1) * 0.35;
        d[poz + 7] -= amp * 0.35 * 2.26;                     // wyrównanie do zera sumy (odbicie bez składowej stałej)
      }
    }
    return buf;
  }

  function graj(ctx, wyjscie) {
    var offline = (typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext) ||
                  (typeof webkitOfflineAudioContext !== 'undefined' && ctx instanceof webkitOfflineAudioContext) ||
                  typeof ctx.resume !== 'function' || (typeof ctx.length === 'number' && typeof ctx.startRendering === 'function');
    var zatrzymane = false, zegar = 0, zegarKonca = 0;
    var glosy = [];               // żywe głosy: { koniec, zrodla, sprzataj }
    var stale = [];               // węzły wspólne (do rozłączenia przy stop)
    var dziennik = window.JASIEN_MUZYKA_DZIENNIK || null;   // tylko do pomiarów: tablica, do której trafia każda zagrana nuta
    function W(w) { stale.push(w); return w; }
    function filtr(typ, f, q) { var x = W(ctx.createBiquadFilter()); x.type = typ; x.frequency.value = f; x.Q.value = q; return x; }
    function wzm(v) { var x = W(ctx.createGain()); x.gain.value = v; return x; }

    // ── tor sygnału ────────────────────────────────────────────────────────────────────────────────
    var glowny = wzm(1), gorno = filtr('highpass', 72, 0.7), dolno = filtr('lowpass', 6000, 0.5), suma = wzm(1);
    suma.connect(gorno); gorno.connect(dolno); dolno.connect(glowny); glowny.connect(wyjscie);

    var poglos = W(ctx.createConvolver()); poglos.buffer = impuls(ctx);
    var poglosWe = wzm(1), poglosWy = wzm(0.5);
    poglosWe.connect(poglos); poglos.connect(poglosWy); poglosWy.connect(suma);

    // pianino: filtr (jego jasność powoli się zmienia), tremolo, lekki chorus (dwie linie opóźniające o falującym czasie), pogłos
    var pianFiltr = filtr('lowpass', 3000, 0.5), pianTrem = wzm(0.93), pianPog = wzm(0.22);
    pianFiltr.connect(pianTrem); pianTrem.connect(suma); pianTrem.connect(pianPog); pianPog.connect(poglosWe);
    var trem = W(ctx.createOscillator()), tremGl = wzm(0.06); trem.frequency.value = 4.3;
    trem.connect(tremGl); tremGl.connect(pianTrem.gain);
    var ch1 = W(ctx.createDelay(0.05)), ch2 = W(ctx.createDelay(0.05)), chWy = wzm(0.26);
    ch1.delayTime.value = 0.0135; ch2.delayTime.value = 0.0195;
    var chL1 = W(ctx.createOscillator()), chG1 = wzm(0.0021), chL2 = W(ctx.createOscillator()), chG2 = wzm(0.0028);
    chL1.frequency.value = 0.57; chL2.frequency.value = 0.36;
    chL1.connect(chG1); chG1.connect(ch1.delayTime); chL2.connect(chG2); chG2.connect(ch2.delayTime);
    pianTrem.connect(ch1); pianTrem.connect(ch2); ch1.connect(chWy); ch2.connect(chWy); chWy.connect(suma); chWy.connect(pianPog);

    // flet: wysyłka na pogłos, wspólne vibrato (o zmiennej szybkości), wspólny szum (oddech fletu, stuk młoteczka pianina)
    var fletSuma = wzm(1), fletPog = wzm(0.34);
    fletSuma.connect(suma); fletSuma.connect(fletPog); fletPog.connect(poglosWe);
    var vib = W(ctx.createOscillator()); vib.frequency.value = 5.1;
    var szumBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2.3), ctx.sampleRate), sd = szumBuf.getChannelData(0);
    for (var si = 0; si < sd.length; si++) sd[si] = Math.random() * 2 - 1;
    var szum = W(ctx.createBufferSource()); szum.buffer = szumBuf; szum.loop = true;
    var szumFlet = filtr('bandpass', 2100, 0.9), szumPian = filtr('lowpass', 1400, 0.5);
    szum.connect(szumFlet); szum.connect(szumPian);

    // bas
    var basFiltr = filtr('lowpass', 700, 0.5), basPog = wzm(0.06);
    basFiltr.connect(suma); basFiltr.connect(basPog); basPog.connect(poglosWe);

    // kształty fal: modulator w fazie cosinus (wtedy synteza FM 1:1 nie daje składowej stałej), flet (bogatszy – każdy
    // głos ma własny filtr, którego otwarcie zależy od głośności), bas
    var falaCos = ctx.createPeriodicWave(new Float32Array([0, 1]), new Float32Array([0, 0]));
    var falaFlet = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, 0.26, 0.3, 0.1, 0.07, 0.03]));
    var falaBas = ctx.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, 0.75, 0.22, 0.06]));

    var t0 = ctx.currentTime + 0.1;
    trem.start(t0); vib.start(t0); szum.start(t0); chL1.start(t0); chL2.start(t0);

    // ── głosy ──────────────────────────────────────────────────────────────────────────────────────
    function glos(koniec, zrodla, wezly, dodatkowe) {
      var g = { koniec: koniec, zrodla: zrodla, zrobione: false };
      g.sprzataj = function () {
        if (g.zrobione) return; g.zrobione = true;
        var i;
        if (dodatkowe) { try { dodatkowe(); } catch (e) {} }
        for (i = 0; i < zrodla.length; i++) { try { zrodla[i].onended = null; zrodla[i].disconnect(); } catch (e1) {} }
        for (i = 0; i < wezly.length; i++) { try { wezly[i].disconnect(); } catch (e2) {} }
        var k = glosy.indexOf(g); if (k >= 0) glosy.splice(k, 1);
      };
      zrodla[0].onended = g.sprzataj;        // zrodla[0] kończy się najpóźniej
      glosy.push(g);
    }

    // pianino elektryczne: nośna sinus + modulator 1:1 o szybko gasnącym indeksie (im mocniej uderzone, tym jaśniej)
    // + krótki, lekko nieharmoniczny „dzwonek” i stuk młoteczka przy ataku; każda nuta odstrojona o parę centów
    function pianino(m, t, dl, v, gl) {
      var f = hz(m, los(-4.5, 4.5)), sk = Math.min(1.25, Math.sqrt(262 / f)), vv = Math.min(1.15, v);
      var no = ctx.createOscillator(), mo = ctx.createOscillator(), gi = ctx.createGain(), g = ctx.createGain();
      var dz = ctx.createOscillator(), gd = ctx.createGain(), gs = ctx.createGain();
      gi.gain.value = 0; g.gain.value = 0; gd.gain.value = 0; gs.gain.value = 0;   // przed swoim czasem węzeł ma milczeć (domyślne wzmocnienie to 1)
      var sz = 0.07 * v * gl * Math.min(1.15, Math.pow(262 / f, 0.25)), tk = t + dl, kon = tk + 0.8;
      no.frequency.value = f; mo.setPeriodicWave(falaCos); mo.frequency.value = f;
      gi.gain.setValueAtTime((0.15 + 1.55 * vv * vv) * sk * f, t);
      gi.gain.setTargetAtTime(los(0.12, 0.2) * sk * f, t + 0.004, los(0.1, 0.17));
      mo.connect(gi); gi.connect(no.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sz, t + los(0.004, 0.008));
      g.gain.setTargetAtTime(sz * 0.18, t + 0.008, los(0.6, 0.95));
      g.gain.setTargetAtTime(0, tk, los(0.07, 0.12));
      no.connect(g); g.connect(pianFiltr);
      var fd = f * 6.03; if (fd > 3600) fd = f * 4.02; if (fd > 3600) fd = f * 3.01;
      dz.frequency.value = fd;
      gd.gain.setValueAtTime(0, t); gd.gain.linearRampToValueAtTime(sz * 0.24 * vv, t + 0.003); gd.gain.setTargetAtTime(0, t + 0.003, los(0.03, 0.05));
      dz.connect(gd); gd.connect(pianFiltr);
      gs.gain.setValueAtTime(0, t); gs.gain.linearRampToValueAtTime(sz * 0.9 * vv, t + 0.002); gs.gain.setTargetAtTime(0, t + 0.002, 0.011);
      szumPian.connect(gs); gs.connect(pianFiltr);
      no.start(t); mo.start(t); dz.start(t);
      no.stop(kon); mo.stop(kon); dz.stop(t + 0.4);
      glos(kon, [no, mo, dz], [gi, g, gd, gs], function () { szumPian.disconnect(gs); });
    }

    // flet: jeden głos na jeden „dech” – kolejne nuty legato to płynna zmiana wysokości bez nowego ataku.
    // Atak ok. 60 ms z szumem oddechu, vibrato (wysokości i głośności) tylko na dłuższych nutach, wchodzi z opóźnieniem.
    function flet(nuty) {
      var o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), gs = ctx.createGain();
      var gv = ctx.createGain(), ga = ctx.createGain();
      g.gain.value = 0; gs.gain.value = 0; gv.gain.value = 0; ga.gain.value = 0;
      var n0 = nuty[0], t = n0.t, i, atak = los(0.05, 0.075), ost = nuty[nuty.length - 1], tk = ost.t + ost.dl;
      function sila(n) { return 0.1 * n.v * Math.pow(523 / hz(n.m), 0.35); }
      function otw(n) { return Math.min(5200, hz(n.m) * (1.5 + 2.9 * n.v)); }      // głośniej = jaśniej
      o.setPeriodicWave(falaFlet); fl.type = 'lowpass'; fl.Q.value = 0.6;
      var f0 = hz(n0.m, n0.centy), s0 = sila(n0);
      o.frequency.setValueAtTime(f0 * 0.992, t); o.frequency.setTargetAtTime(f0, t, 0.028);   // leciutkie „dojście” do wysokości
      fl.frequency.setValueAtTime(otw(n0) * 0.6, t); fl.frequency.setTargetAtTime(otw(n0), t, 0.06);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(s0, t + atak);
      gv.gain.setValueAtTime(0, t); ga.gain.setValueAtTime(0, t);
      for (i = 0; i < nuty.length; i++) {
        var n = nuty[i], f = hz(n.m, n.centy), s = sila(n), nast = i + 1 < nuty.length ? nuty[i + 1] : null;
        var granica = nast ? nast.t - 0.04 : tk;
        if (i > 0) {
          o.frequency.setTargetAtTime(f, n.t - 0.008, n.ozdobnik ? 0.008 : los(0.012, 0.02));
          fl.frequency.setTargetAtTime(otw(n), n.t, 0.06);
          g.gain.setTargetAtTime(s, n.t + 0.006, 0.04);                       // po lekkim przygaszeniu wraca
          gv.gain.setTargetAtTime(0, n.t - 0.02, 0.03); ga.gain.setTargetAtTime(0, n.t - 0.02, 0.03);
        }
        var pocz = n.t + (i === 0 ? atak : 0.07);
        if (n.dl > 0.7 && pocz + 0.1 < granica) {
          // dłuższa nuta żyje: lekko nabrzmiewa, potem opada; vibrato wchodzi po chwili i nigdy nie jest takie samo
          g.gain.setTargetAtTime(s * los(1.04, 1.1), pocz, 0.22);
          var sr = n.t + n.dl * los(0.45, 0.62);
          if (sr < granica) g.gain.setTargetAtTime(s * los(0.72, 0.84), sr, n.dl * 0.4);
          var tv = n.t + los(0.2, 0.36);
          if (tv + 0.15 < granica) {
            vib.frequency.setTargetAtTime(los(4.6, 5.7), tv, 0.25);
            gv.gain.setTargetAtTime(f * los(0.0028, 0.0052), tv, los(0.14, 0.26));
            ga.gain.setTargetAtTime(s * los(0.04, 0.09), tv, los(0.14, 0.26));
          }
        } else if (pocz < granica) {
          g.gain.setTargetAtTime(s * 0.9, pocz, 0.2);
        }
        if (nast) g.gain.setTargetAtTime(sila(nast) * 0.7, nast.t - 0.03, 0.018);   // drobne przygaszenie na zmianie nuty
      }
      var zanik = los(0.06, 0.11), kon = tk + 0.8;
      g.gain.setTargetAtTime(0, tk, zanik);
      gv.gain.setTargetAtTime(0, tk, 0.05); ga.gain.setTargetAtTime(0, tk, 0.05);
      // oddech: wyraźniejszy przy ataku, potem cichy szmer przez całą frazę
      gs.gain.setValueAtTime(0, t); gs.gain.linearRampToValueAtTime(s0 * los(0.7, 1.0), t + 0.02);
      gs.gain.setTargetAtTime(s0 * los(0.09, 0.14), t + 0.02, 0.05);
      gs.gain.setTargetAtTime(0, tk, 0.05);
      o.connect(fl); fl.connect(g); g.connect(fletSuma);
      szumFlet.connect(gs); gs.connect(fletSuma);
      vib.connect(gv); gv.connect(o.frequency); vib.connect(ga); ga.connect(g.gain);
      o.start(t); o.stop(kon);
      glos(kon, [o], [fl, g, gs, gv, ga], function () { szumFlet.disconnect(gs); vib.disconnect(gv); vib.disconnect(ga); });
    }

    // bas: miękki, z wyraźną 2. i 3. harmoniczną (to je odda głośnik telefonu)
    function bas(m, t, dl, v) {
      var f = hz(m, los(-2, 2)), o = ctx.createOscillator(), g = ctx.createGain();
      g.gain.value = 0;
      var sz = 0.078 * v * Math.min(1.1, Math.pow(110 / f, 0.3)), tk = t + dl, kon = tk + 0.8;
      o.setPeriodicWave(falaBas); o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sz, t + los(0.022, 0.036));
      g.gain.setTargetAtTime(sz * 0.5, t + 0.036, los(0.45, 0.7));
      g.gain.setTargetAtTime(0, tk, los(0.08, 0.12));
      o.connect(g); g.connect(basFiltr);
      o.start(t); o.stop(kon);
      glos(kon, [o], [g]);
    }

    // ── planista ───────────────────────────────────────────────────────────────────────────────────
    var nrObiegu = 0, obieg = generujObieg(0), start = t0, idx = 0;
    function nastepny() {                    // czas najbliższego niezaplanowanego zdarzenia (w razie potrzeby nowy obieg)
      if (idx >= obieg.zd.length) { start += obieg.dl; nrObiegu++; obieg = generujObieg(nrObiegu); idx = 0; }
      return start + obieg.zd[idx].t;
    }
    function wykonaj(z) {
      var teraz = ctx.currentTime, t = Math.max(start + z.t, teraz + 0.005), i;
      if (z.g === 'p') {
        pianino(z.m, t, z.dl, z.v, z.gl);
        if (dziennik) dziennik.push({ g: 'p', t: t, siatka: start + z.siatka, m: z.m, v: z.v * z.gl });
      } else if (z.g === 'b') {
        bas(z.m, t, z.dl, z.v);
        if (dziennik) dziennik.push({ g: 'b', t: t, siatka: start + z.siatka, m: z.m, v: z.v });
      } else if (z.g === 'f') {
        var przes = t - z.t, kopia = [];
        for (i = 0; i < z.nuty.length; i++) {
          var n = z.nuty[i];
          kopia.push({ t: n.t + przes, m: n.m, v: n.v, centy: n.centy, dl: n.dl, ozdobnik: n.ozdobnik });
          if (dziennik && !n.ozdobnik) dziennik.push({ g: 'f', t: n.t + przes, siatka: start + n.siatka, m: n.m, v: n.v, dl: n.dl, legato: i > 0 });
        }
        flet(kopia);
      } else if (z.g === 'k') {
        pianFiltr.frequency.setTargetAtTime(z.jasnosc, t, 1.2);
      } else if (z.g === 'c') {
        if (dziennik) dziennik.push({ g: 'c', t: start + z.t, nr: z.nr, dl: z.dl, obieg: nrObiegu });
      }
    }
    function tik() {
      if (zatrzymane) return;
      var teraz = ctx.currentTime, i;
      // przeglądarka uśpiła licznik (karta w tle)? – nie nadrabiaj zaległych nut naraz, przesuń utwór
      var tn = nastepny();
      if (tn < teraz - 0.05) start += teraz + 0.12 - tn;
      while (nastepny() < teraz + OKNO) { wykonaj(obieg.zd[idx]); idx++; }
      // siatka bezpieczeństwa: głosy, którym nie przyszło zdarzenie zakończenia
      for (i = glosy.length - 1; i >= 0; i--) if (glosy[i].koniec + 1 < teraz) glosy[i].sprzataj();
    }

    if (offline) {
      var calosc = ctx.length / ctx.sampleRate;
      while (nastepny() < calosc) { wykonaj(obieg.zd[idx]); idx++; }
    } else {
      tik();
      zegar = setInterval(tik, CO_ILE);
    }

    function rozlaczWszystko() {
      zegarKonca = 0;
      var i, kopia = glosy.slice();
      for (i = 0; i < kopia.length; i++) {
        var z = kopia[i].zrodla;
        for (var j = 0; j < z.length; j++) { try { z[j].stop(); } catch (e) {} }
        kopia[i].sprzataj();
      }
      glosy.length = 0;
      var wsp = [trem, vib, szum, chL1, chL2];
      for (i = 0; i < wsp.length; i++) { try { wsp[i].stop(); } catch (e1) {} }
      for (i = 0; i < stale.length; i++) { try { stale[i].disconnect(); } catch (e4) {} }
      stale.length = 0;
    }

    return {
      stop: function (sek) {
        if (zatrzymane) return;
        zatrzymane = true;
        if (zegar) { clearInterval(zegar); zegar = 0; }
        var s = typeof sek === 'number' && sek >= 0 ? sek : 1.5, t = ctx.currentTime;
        s = Math.max(0.03, s);
        try {
          glowny.gain.cancelScheduledValues(t);
          glowny.gain.setValueAtTime(glowny.gain.value, t);
          glowny.gain.linearRampToValueAtTime(0, t + s);
        } catch (e) {}
        if (offline) return;        // przy renderowaniu offline wystarczy wyciszenie – kontekst i tak się kończy
        zegarKonca = setTimeout(rozlaczWszystko, Math.round((s + 0.08) * 1000));
      },
      // do testów: ile głosów żyje i czy chodzą liczniki
      _stan: function () {
        var zr = 0; for (var i = 0; i < glosy.length; i++) zr += glosy[i].zrodla.length;
        return { glosy: glosy.length, zrodla: zr, zegar: !!zegar, zegarKonca: !!zegarKonca, wspolne: stale.length, zatrzymane: zatrzymane };
      }
    };
  }

  window.JASIEN_MUZYKA = window.JASIEN_MUZYKA || {};
  window.JASIEN_MUZYKA.b = {
    nazwa: 'Pianino i flet',
    opis: 'Ciepłe pianino elektryczne gra łagodne rozłożone akordy, a nad nim flet prowadzi śpiewną, trochę nostalgiczną melodię w G-dur.',
    graj: graj,
    // do testów: partytura (tylko do odczytu)
    _partytura: function () {
      function nuty(L) { return L.map(function (q) { return [q[0], q[1], q[2], midi(q[2])]; }); }
      return { tempo: TEMPO, metrum: '4/4', tonacja: 'G-dur (środek: e-moll)', akordy: AK,
               forma: FORMA.map(function (cz) {
                 return { nazwa: cz.nazwa, takty: cz.takty.map(function (tk) {
                   return { ak: tk.ak, mel: nuty(tk.mel), inne: tk.inne.map(nuty) };
                 }) };
               }) };
    }
  };
})();
