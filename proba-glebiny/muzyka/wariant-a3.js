/* Głębiny – muzyka, WARIANT A2: „Pozytywka i smyczki – dopracowana”.
 *
 * To jest ten sam utwór co wariant-a.js (te same nuty, akordy, forma i tempo) – zmienione jest
 * wyłącznie brzmienie i wykonanie (R-460, 05.12.2026, po słowach Andrzeja: „Wersja A najbardziej
 * mi odpowiada, ale możesz ją jeszcze dopracować”). Co zmieniono względem A:
 *  1. smyczki ciszej (ok. 2 dB) i z odchudzonym dołem, pozytywka głośniej (ok. 2 dB) – melodia jest
 *     teraz o ok. 1 dB głośniejsza od smyczków (w wersji A była o ok. 3,5 dB cichsza),
 *  2. pozytywka jaśniejsza i dłużej „dzwoni” (wolniej gasnące składowe, podbicie okolic 2,6 kHz),
 *  3. bas dostał składowe 200–700 Hz (słychać go w głośniku telefonu), a jego podstawa jest cichsza,
 *  4. zwolnienia tempa płytsze i rozłożone na więcej ćwierćnut; powrót do tempa łagodny,
 *  5. wstęp: smyczki wchodzą szybciej, harfa gra też na „dwa” i na „trzy i”, pozytywka odzywa się
 *     cicho już w pierwszym takcie (jedyne dodane nuty – wszystkie z akordu G),
 *  6. każda nuta ma własną ilość pogłosu i własną barwę uderzenia,
 *  7. na wyjściu stoi bezpiecznik szczytów (łagodne zaokrąglenie powyżej ok. −9,5 dBFS, sufit −6,1 dBFS).
 *
 * Utwór oryginalny (kołysanka w G-dur, 3/4, ok. 66 uderzeń na minutę), generowany w całości
 * w przeglądarce (Web Audio), bez plików dźwiękowych i bez bibliotek.
 *
 * Forma: wstęp (2 takty) → pętla 36 taktów: A (temat, 8) – A1 (wariacja, 8) – B (część środkowa
 * w e-moll, 8) – A2 (powrót z drugim głosem, 8) – K (koda / łącznik, 4). Pętla trwa ok. 100 s.
 *
 * Żeby nie brzmiało to „jak automat”:
 *  – tempo oddycha (mapa tempa: lekkie przyspieszenie w środku frazy, zwolnienie na jej końcu,
 *    ritardando przed powrotem tematu i na końcu kody, powolny dryf losowy),
 *  – każda fraza ma łuk dynamiki, a części taktu różną wagę,
 *  – melodia jest odrobinę przesunięta względem akompaniamentu (przesunięcie skorelowane
 *    w obrębie frazy), akordy rozłożone od dołu,
 *  – każda nuta ma własną głośność, jasność (głośniej = jaśniej), odstrojenie i czas wybrzmienia,
 *  – każdy obieg pętli dostaje inne ozdobniki, wypełnienia, nuty przejściowe i układ „harfy”.
 *
 * Uwaga dla edytujących: w tym pliku nie ma znaku odwrotnego apostrofu – i ma tak zostać.
 */
(function () {
  'use strict';

  // ───────────────────────── PARTYTURA ─────────────────────────

  var BPM = 66;
  var CWIERC = 60 / BPM;            // nominalna długość ćwierćnuty [s]
  var GLOSNOSC = 0.98;             // poziom całości (dobrany pomiarem; szczyt ogranicza bezpiecznik)

  var NAZWY = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(nazwa) {
    var m = /^([A-G])(#?)(\d)$/.exec(nazwa);
    return 12 * (parseInt(m[3], 10) + 1) + NAZWY[m[1]] + (m[2] ? 1 : 0);
  }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // Akordy: bas (słyszalny dzięki składowym 100–250 Hz), układ smyczków, dźwięki „harfy”.
  var AKORDY = {
    G:  { bas: 43, pad: [55, 59, 62], harfa: [62, 67, 71], skl: [7, 11, 2] },
    Em: { bas: 52, pad: [55, 59, 64], harfa: [64, 67, 71], skl: [4, 7, 11] },
    C:  { bas: 48, pad: [55, 60, 64], harfa: [64, 67, 72], skl: [0, 4, 7] },
    D:  { bas: 50, pad: [54, 57, 62], harfa: [62, 66, 69], skl: [2, 6, 9] },
    D7: { bas: 50, pad: [54, 60, 62], harfa: [62, 66, 72], skl: [2, 6, 9, 0] },
    Am: { bas: 45, pad: [57, 60, 64], harfa: [64, 69, 72], skl: [9, 0, 4] },
    Bm: { bas: 47, pad: [54, 59, 62], harfa: [62, 66, 71], skl: [11, 2, 6] }
  };

  // Zapis taktu: [akord, 'nuta:długość nuta:długość …'] (długość w ćwierćnutach, takt = 3).
  var SEKCJE = {
    W: [
      ['G', ''],
      ['D', '-:1 D6:2']
    ],
    A: [
      ['G',  'B5:1.5 A5:.5 G5:1'],
      ['Em', 'E5:2 G5:1'],
      ['C',  'C6:1.5 B5:.5 A5:1'],
      ['D',  'A5:2 F#5:1'],
      ['G',  'G5:1.5 A5:.5 B5:1'],
      ['Am', 'C6:2 E6:1'],
      ['D7', 'D6:1.5 C6:.5 A5:1'],
      ['G',  'G5:3']
    ],
    A1: [
      ['G',  'B5:1 D6:.5 B5:.5 A5:.5 G5:.5'],
      ['Em', 'E5:1 G5:1 B5:1'],
      ['C',  'C6:1.5 B5:.5 A5:.5 G5:.5'],
      ['D',  'A5:1 F#5:1 D5:1'],
      ['G',  'G5:1 A5:.5 B5:.5 D6:1'],
      ['Am', 'E6:1.5 D6:.5 C6:1'],
      ['D7', 'D6:1 C6:.5 A5:.5 F#5:1'],
      ['G',  'G5:2 D6:1']
    ],
    B: [
      ['Em', 'E6:2 D6:1'],
      ['Bm', 'B5:1.5 A5:.5 F#5:1'],
      ['C',  'E5:1 G5:1 C6:1'],
      ['G',  'B5:2 G5:1'],
      ['Am', 'A5:1.5 B5:.5 C6:1'],
      ['Em', 'B5:2 G5:1'],
      ['C',  'C6:1.5 B5:.5 G5:1'],
      ['D',  'F#5:1 A5:2']
    ],
    A2: [
      ['G',  'B5:1.5 A5:.5 G5:1'],
      ['Em', 'E5:2 G5:1'],
      ['C',  'C6:1.5 B5:.5 A5:1'],
      ['D',  'A5:2 F#5:1'],
      ['G',  'G5:1.5 A5:.5 B5:1'],
      ['Am', 'C6:2 E6:1'],
      ['D7', 'D6:1.5 C6:.5 A5:1'],
      ['G',  'G5:3']
    ],
    K: [
      ['G',  'D6:3'],
      ['C',  'E6:2 C6:1'],
      ['D',  'A5:3'],
      ['G',  'G5:3']
    ]
  };
  // poziomy instrumentów (dobrane pomiarem balansu: melodia ok. 1,5 dB nad smyczkami)
  var POZ_SZCZYT = 0.20, HARFA_SZCZYT = 0.14, BAS_SZCZYT = 0.10, BAS_PILA = 0.8, PAD_SZCZYT = 0.040;

  var POZIOM_SEKCJI = { W: 0.88, A: 0.92, A1: 1.0, B: 0.90, A2: 1.0, K: 0.86 };

  function zbudujSekcje(nazwa) {
    var zapis = SEKCJE[nazwa], wynik = [];
    for (var i = 0; i < zapis.length; i++) {
      var nuty = [], poz = 0;
      var kawalki = zapis[i][1] ? zapis[i][1].split(' ') : [];
      for (var j = 0; j < kawalki.length; j++) {
        var p = kawalki[j].split(':'), dl = parseFloat(p[1]);
        if (p[0] !== '-') nuty.push({ m: midi(p[0]), poz: poz, dl: dl });
        poz += dl;
      }
      wynik.push({
        sek: nazwa, wSek: i, ak: zapis[i][0], nuty: nuty,
        fraza: i % 4,                                   // miejsce taktu we frazie czterotaktowej
        koniecSekcji: i === zapis.length - 1,
        rit: (nazwa === 'B' || nazwa === 'K') && i === zapis.length - 1,
        przedRit: (nazwa === 'B' || nazwa === 'K') && i === zapis.length - 2
      });
    }
    return wynik;
  }
  var WSTEP = zbudujSekcje('W');
  WSTEP[0].fraza = 2; WSTEP[1].fraza = 3;
  var PETLA = [].concat(zbudujSekcje('A'), zbudujSekcje('A1'), zbudujSekcje('B'),
                        zbudujSekcje('A2'), zbudujSekcje('K'));

  // ───────────────────────── POMOCNICZE ─────────────────────────

  function los(a, b) { return a + Math.random() * (b - a); }
  function szansa(p) { return Math.random() < p; }
  function ogranicz(x, a, b) { return x < a ? a : (x > b ? b : x); }
  var SKALA_G = [0, 2, 4, 6, 7, 9, 11];            // klasy dźwięków G-dur
  function wSkali(m) { return SKALA_G.indexOf(((m % 12) + 12) % 12) >= 0; }
  function sasiad(m, kier) { var x = m + kier; while (!wSkali(x)) x += kier; return x; }

  // Impuls pogłosu: wczesne odbicia + szum z wykładniczym zanikiem (ok. 2,5 s), ciemniejący w czasie.
  function zrobImpuls(ctx) {
    var fs = ctx.sampleRate, n = Math.floor(2.6 * fs);
    var buf = ctx.createBuffer(2, n, fs);
    var odbicia = [0.011, 0.019, 0.027, 0.037, 0.049, 0.063, 0.079];
    for (var k = 0; k < 2; k++) {
      var d = buf.getChannelData(k), y = 0, i;
      for (i = 0; i < n; i++) {
        var t = i / fs;
        var fc = 900 + 5200 * Math.exp(-t / 1.1);            // im później, tym ciemniej
        var alfa = 1 - Math.exp(-2 * Math.PI * fc / fs);
        y += alfa * ((Math.random() * 2 - 1) - y);
        d[i] = y * Math.exp(-t / 0.36) * (1 - Math.exp(-t / 0.03));
      }
      for (var o = 0; o < odbicia.length; o++) {
        var gdzie = Math.floor((odbicia[o] + los(-0.003, 0.003)) * fs);
        var a = 0.55 * Math.pow(0.8, o) * (szansa(0.5) ? 1 : -1);
        d[gdzie - 1] += 0.25 * a; d[gdzie] += 0.5 * a; d[gdzie + 1] += 0.25 * a;
      }
      for (i = n - 2000; i < n; i++) d[i] *= (n - i) / 2000; // domknięcie ogona
    }
    return buf;
  }

  // Krzywa bezpiecznika: prosta do PROG, dalej tanh dochodzący do SUFIT (nieparzysta liczba punktów,
  // żeby zero trafiało dokładnie w zero).
  var PROG = 0.36, SUFIT = 0.53;
  function krzywaBezpiecznika() {
    var n = 4097, k = new Float32Array(n), zapas = SUFIT - PROG;
    for (var i = 0; i < n; i++) {
      var x = (2 * i) / (n - 1) - 1, a = Math.abs(x);
      var y = a <= PROG ? a : PROG + zapas * tanh((a - PROG) / zapas);
      k[i] = x < 0 ? -y : y;
    }
    return k;
  }
  function tanh(x) { var e = Math.exp(2 * x); return (e - 1) / (e + 1); }

  function zrobSzum(ctx) {
    var n = Math.floor(0.4 * ctx.sampleRate);
    var buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // ───────────────────────── GRANIE ─────────────────────────

  function graj(ctx, wyjscie) {
    var offline = (typeof ctx.startRendering === 'function') || (typeof ctx.resume !== 'function');
    var zatrzymany = false, posprzatane = false, licznik = null;
    var zywe = new Set();          // wszystkie źródła, które jeszcze nie skończyły grać
    var stale = [];                // węzły stałe (szyny, filtry, pogłos) – do rozłączenia na końcu
    var slad = (typeof window !== 'undefined' && Array.isArray(window.JASIEN_MUZYKA_SLAD))
      ? window.JASIEN_MUZYKA_SLAD : null;   // opcjonalny dziennik nut – tylko do pomiarów

    function wezel(n) { stale.push(n); return n; }
    function wzm(v) { var g = wezel(ctx.createGain()); g.gain.value = v; return g; }
    function filtr(typ, f, q) {
      var b = wezel(ctx.createBiquadFilter());
      b.type = typ; b.frequency.value = f; if (q) b.Q.value = q;
      return b;
    }

    // ── tor sygnału ──
    var wy = wzm(GLOSNOSC);
    var suma = wzm(1);
    var gorno = filtr('highpass', 70, 0.7);        // bez składowej stałej i bez dudnienia
    var dolno = filtr('lowpass', 8500, 0.6);       // nic ostrego
    // Bezpiecznik szczytów: do progu sygnał przechodzi bez zmian, powyżej jest łagodnie zaokrąglany,
    // więc przypadkowe zbiegnięcie się kilku głośnych nut nie wyskoczy ponad ok. −6 dBFS.
    var bezpiecznik = wezel(ctx.createWaveShaper());
    bezpiecznik.curve = krzywaBezpiecznika();
    suma.connect(gorno); gorno.connect(dolno); dolno.connect(bezpiecznik); bezpiecznik.connect(wy); wy.connect(wyjscie);

    var poglos = wezel(ctx.createConvolver());
    poglos.buffer = zrobImpuls(ctx);
    var przedPoglosem = wezel(ctx.createDelay(0.1)); przedPoglosem.delayTime.value = 0.018;
    var powrot = wzm(0.95);
    przedPoglosem.connect(poglos); poglos.connect(powrot); powrot.connect(suma);

    function szyna(suchy, wysylka) {       // wejście → suma (sucho) + pogłos
      var we = wzm(1), s = wzm(suchy), w = wzm(wysylka);
      we.connect(s); s.connect(suma); we.connect(w); w.connect(przedPoglosem);
      return we;
    }

    // pozytywka
    var szPoz = szyna(0.47, 0.30);     // A3: „mniej pozytywki” (Andrzej 05.12) – ok. 5 dB ciszej niż w A2
    var fPoz = filtr('lowpass', 6800, 0.6);
    var obecnosc = filtr('peaking', 2600, 0.8); obecnosc.gain.value = 1.5;   // pasmo, które oddaje głośnik telefonu
    fPoz.connect(obecnosc); obecnosc.connect(szPoz);
    var fSzum = filtr('bandpass', 3000, 1.1); fSzum.connect(fPoz);
    var szum = zrobSzum(ctx);
    // harfa
    var szHarfa = szyna(0.8, 0.45);
    var fHarfa = filtr('lowpass', 2700, 0.6); fHarfa.connect(szHarfa);
    // smyczki: filtr oddychający dwoma powolnymi oscylatorami + lekki chorus
    var szPad = szyna(0.75, 0.5);
    var fPad = filtr('lowpass', 1150, 0.7);
    var padDol = filtr('lowshelf', 260, 0); padDol.gain.value = -4;        // mniej „buczenia” w dole
    var chorus = wezel(ctx.createDelay(0.05)); chorus.delayTime.value = 0.017;
    var chorusWzm = wzm(0.6);
    fPad.connect(padDol); padDol.connect(szPad); padDol.connect(chorus); chorus.connect(chorusWzm); chorusWzm.connect(szPad);
    // bas
    var szBas = szyna(1, 0.08);
    var fBas = filtr('lowpass', 520, 0.6); fBas.connect(szBas);
    // osobny tor na składowe basu 200–800 Hz (bez podstawy, żeby nie dudniło w słuchawkach)
    var fBasGora = filtr('highpass', 230, 0.7), fBasGora2 = filtr('lowpass', 800, 0.6);
    fBasGora.connect(fBasGora2); fBasGora2.connect(szBas);

    var teraz0 = ctx.currentTime;
    function wolnyOsc(f, glebia, cel) {
      var o = ctx.createOscillator(), g = wezel(ctx.createGain());
      o.frequency.value = f; g.gain.value = glebia;
      o.connect(g); g.connect(cel); o.start(teraz0);
      stale.push(o);
      return o;
    }
    var straznik = wolnyOsc(0.061, 170, fPad.frequency);   // jego koniec = sygnał do sprzątania
    var lfo2 = wolnyOsc(0.097, 110, fPad.frequency);
    var lfo3 = wolnyOsc(0.23, 0.0035, chorus.delayTime);
    var wolne = [straznik, lfo2, lfo3];

    function pilnuj(zrodlo, doRozlaczenia) {
      zywe.add(zrodlo);
      zrodlo.onended = function () {
        zywe.delete(zrodlo);
        try { zrodlo.disconnect(); } catch (e) {}
        if (doRozlaczenia) for (var i = 0; i < doRozlaczenia.length; i++) {
          try { doRozlaczenia[i].disconnect(); } catch (e2) {}
        }
      };
    }

    // ── INSTRUMENTY ──

    // Pozytywka: FM (nośna + modulator ok. 3×, indeks zależny od głośności i szybko gasnący),
    // do tego krótki nieharmoniczny „brzęk” blaszki i szum uderzenia.
    function nutaPozytywki(t, m, v) {
      var f = hz(m) * Math.pow(2, los(-5, 5) / 1200);
      var szczyt = POZ_SZCZYT * Math.pow(v, 1.3) * Math.pow(784 / f, 0.35);
      var T = (2.5 - (m - 74) * 0.045) * los(0.78, 1.22) * (0.75 + 0.3 * v);
      var atak = 0.0045 - 0.002 * ogranicz(v, 0, 1);

      var nosna = ctx.createOscillator(), mod = ctx.createOscillator();
      var modG = ctx.createGain(), amp = ctx.createGain();
      nosna.frequency.value = f;
      var fm = f * (3 + los(-0.004, 0.004));
      mod.frequency.value = fm;
      var indeks = (0.25 + 0.95 * v) * Math.min(1, 740 / f) * los(0.88, 1.12);     // głośniej = jaśniej
      modG.gain.setValueAtTime(indeks * fm, t);
      // składowe gasną wolniej i nie do zera – dźwięk zostaje „dzwonkowy”, nie zamienia się w czysty ton
      modG.gain.exponentialRampToValueAtTime(Math.max(1, los(0.11, 0.15) * indeks * fm), t + los(0.18, 0.32));
      mod.connect(modG); modG.connect(nosna.frequency);
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(szczyt, t + atak);
      amp.gain.exponentialRampToValueAtTime(szczyt * los(0.5, 0.66), t + atak + los(0.11, 0.2));
      amp.gain.exponentialRampToValueAtTime(szczyt * 0.004, t + T);
      amp.gain.linearRampToValueAtTime(0, t + T + 0.04);
      // każda nuta ma trochę inną ilość pogłosu (dłuższe i cichsze – więcej)
      var dalej = ctx.createGain();
      dalej.gain.value = los(0.02, 0.3);
      nosna.connect(amp); amp.connect(fPoz); amp.connect(dalej); dalej.connect(przedPoglosem);
      nosna.start(t); mod.start(t); nosna.stop(t + T + 0.06); mod.stop(t + T + 0.06);
      pilnuj(nosna, [amp, dalej]); pilnuj(mod, [modG]);

      // brzęk: składowa nieharmoniczna jak w drgającej blaszce (ok. 5,4× albo 2,76×)
      var fb = f * (f * 5.4 < 5000 ? 5.4 : 2.76) * los(0.99, 1.01);
      var brzek = ctx.createOscillator(), bG = ctx.createGain();
      brzek.frequency.value = fb;
      var bA = szczyt * 0.2 * v * los(0.65, 1.2);
      bG.gain.setValueAtTime(0, t);
      bG.gain.linearRampToValueAtTime(bA, t + 0.002);
      bG.gain.exponentialRampToValueAtTime(bA * 0.003, t + los(0.12, 0.2));
      bG.gain.linearRampToValueAtTime(0, t + 0.22);
      brzek.connect(bG); bG.connect(fPoz);
      brzek.start(t); brzek.stop(t + 0.24);
      pilnuj(brzek, [bG]);

      // szum uderzenia
      var s = ctx.createBufferSource(), sG = ctx.createGain();
      s.buffer = szum;
      var sA = 0.055 * Math.pow(v, 1.6);
      sG.gain.setValueAtTime(0, t);
      sG.gain.linearRampToValueAtTime(sA, t + 0.0015);
      sG.gain.exponentialRampToValueAtTime(sA * 0.01, t + los(0.02, 0.035));
      s.connect(sG); sG.connect(fSzum);
      s.start(t, los(0, 0.3), 0.05);
      pilnuj(s, [sG]);
    }

    // Harfa: miękkie szarpnięcie (FM z modulatorem 2×), ciemniejsze i krótsze od pozytywki.
    function nutaHarfy(t, m, v) {
      var f = hz(m) * Math.pow(2, los(-4, 4) / 1200);
      var szczyt = HARFA_SZCZYT * Math.pow(v, 1.2);
      var T = los(1.0, 1.5) * (1 + (67 - m) * 0.012);
      var nosna = ctx.createOscillator(), mod = ctx.createOscillator();
      var modG = ctx.createGain(), amp = ctx.createGain();
      nosna.frequency.value = f; mod.frequency.value = f * 2 * (1 + los(-0.002, 0.002));
      var indeks = (0.35 + 0.9 * v) * los(0.85, 1.15);
      modG.gain.setValueAtTime(indeks * f * 2, t);
      modG.gain.exponentialRampToValueAtTime(0.12 * indeks * f * 2, t + los(0.2, 0.35));
      mod.connect(modG); modG.connect(nosna.frequency);
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(szczyt, t + los(0.006, 0.012));
      amp.gain.exponentialRampToValueAtTime(szczyt * 0.006, t + T);
      amp.gain.linearRampToValueAtTime(0, t + T + 0.04);
      nosna.connect(amp); amp.connect(fHarfa);
      nosna.start(t); mod.start(t); nosna.stop(t + T + 0.06); mod.stop(t + T + 0.06);
      pilnuj(nosna, [amp]); pilnuj(mod, [modG]);
    }

    // Bas: trójkąt (podstawa 98–165 Hz) plus cicha piła, która daje składowe 200–700 Hz –
    // to po nich głośnik telefonu „dopowiada” bas, którego sam nie odtworzy.
    function nutaBasu(t, m, v, dlugosc) {
      var f = hz(m) * Math.pow(2, los(-3, 3) / 1200);
      var szczyt = BAS_SZCZYT * v;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      var o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o2.type = 'sawtooth'; o2.frequency.value = f * Math.pow(2, los(-2, 2) / 1200);
      var szczyt2 = szczyt * BAS_PILA * los(0.85, 1.15);
      g2.gain.setValueAtTime(0, t);
      g2.gain.linearRampToValueAtTime(szczyt2, t + los(0.035, 0.06));
      g2.gain.exponentialRampToValueAtTime(szczyt2 * los(0.25, 0.4), t + dlugosc * 0.6);
      g2.gain.linearRampToValueAtTime(0, t + dlugosc);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(szczyt, t + los(0.03, 0.05));
      g.gain.exponentialRampToValueAtTime(szczyt * los(0.4, 0.55), t + dlugosc * 0.6);
      g.gain.linearRampToValueAtTime(0, t + dlugosc);
      o.connect(g); g.connect(fBas); o2.connect(g2); g2.connect(fBasGora);
      o.start(t); o.stop(t + dlugosc + 0.03);
      o2.start(t); o2.stop(t + dlugosc + 0.03);
      pilnuj(o, [g]); pilnuj(o2, [g2]);
    }

    // Smyczki: na każdy głos dwie odstrojone piły; wolny atak, oddech w takcie, miękkie zejście.
    function akordSmyczkow(t, ak, czasTaktu, v, szybko) {
      for (var i = 0; i < ak.pad.length; i++) {
        var t0 = t + i * los(0.02, 0.06);                 // głosy wchodzą od dołu
        var atak = szybko ? los(0.3, 0.45) : los(0.7, 1.0), zejscie = los(1.0, 1.25);
        var P = PAD_SZCZYT * v * los(0.9, 1.1) * (i === 0 ? 0.92 : (i === 2 ? 1.06 : 1));
        var g = ctx.createGain();
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(P, t0 + atak);
        g.gain.linearRampToValueAtTime(P * los(0.8, 0.9), t + czasTaktu);
        g.gain.linearRampToValueAtTime(0, t + czasTaktu + zejscie);
        g.connect(fPad);
        var roz = los(4, 8);
        for (var k = 0; k < 2; k++) {
          var o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = hz(ak.pad[i]) * Math.pow(2, (k ? roz : -roz) / 1200);
          o.connect(g);
          o.start(t0); o.stop(t + czasTaktu + zejscie + 0.03);
          pilnuj(o, k ? [g] : null);
        }
      }
    }

    // ── WYKONANIE: mapa tempa, dynamika, mikroczas, wariacje ──

    var wyk = {
      dryf: 0,              // powolny losowy dryf tempa
      przes: 0.012,         // przesunięcie melodii względem akompaniamentu (stałe w obrębie frazy)
      przesW: 0,            // jego powolne wahanie
      ostatnia: 1,          // jak szeroka była ostatnia ćwierćnuta poprzedniego taktu (1 = w tempie)
      szczytFrazy: 0.6,     // gdzie wypada szczyt łuku dynamiki
      obieg: -1,
      drugiGlos: {},        // w których sekcjach gra drugi głos (losowane co obieg)
      wzorHarfy: {}         // układ harfy w sekcjach (losowany co obieg)
    };

    function nowyObieg(nr) {
      wyk.obieg = nr;
      wyk.drugiGlos = (nr % 2 === 0) ? { A2: 1 } : { B: 1, K: 1 };
      if (szansa(0.35)) wyk.drugiGlos.A1 = 1;
      wyk.wzorHarfy = {};
      for (var s in SEKCJE) wyk.wzorHarfy[s] = szansa(0.5) ? 0 : 1;
    }

    function luk(x) {                  // łuk dynamiki frazy, x w 0..1
      var s = wyk.szczytFrazy;
      var w = x < s ? x / s : (1 - x) / (1 - s);
      return 0.79 + 0.21 * Math.sin(0.5 * Math.PI * ogranicz(w, 0, 1));
    }
    function waga(poz) {               // akcent metryczny
      var c = poz - Math.floor(poz);
      if (c > 0.01) return 0.74;
      return poz < 0.5 ? 1.0 : (poz < 1.5 ? 0.80 : 0.86);
    }

    // Plan jednego taktu: czasy trzech ćwierćnut i lista zdarzeń.
    function planTaktu(nr) {
      var takt, pierwszyObieg = true;
      if (nr < WSTEP.length) {
        takt = WSTEP[nr];
        if (nr === 0) nowyObieg(0);
      } else {
        var i = (nr - WSTEP.length) % PETLA.length;
        var ob = Math.floor((nr - WSTEP.length) / PETLA.length);
        if (ob !== wyk.obieg) nowyObieg(ob);
        pierwszyObieg = ob === 0;
        takt = PETLA[i];
      }
      var ak = AKORDY[takt.ak];

      // — tempo —
      wyk.dryf = ogranicz(0.88 * wyk.dryf + los(-0.007, 0.007), -0.03, 0.03);
      // Zwolnienia mają być oddechem: narastają stopniowo (już od końca taktu poprzedzającego),
      // a powrót do tempa jest rozłożony na dwie pierwsze ćwierćnuty następnego taktu.
      var ksztalt = [1.0, 0.988, 0.994, 1.022][takt.fraza];
      var tr = [1.010 * los(0.995, 1.008), 0.992 * los(0.992, 1.008), 0.998 * los(0.992, 1.01)];
      if (takt.rit) tr = [1.03, 1.075, 1.135 + los(0, 0.03)];
      else if (takt.koniecSekcji) { ksztalt = 1.028; tr[1] *= 1.02; tr[2] *= 1.06; }
      else if (takt.fraza === 3) tr[2] *= 1.035;
      else if (takt.przedRit) tr[2] *= 1.025;
      if (!takt.rit) {
        var nadmiar = ogranicz(wyk.ostatnia - 1, 0, 0.25);
        tr[0] *= 1 + 0.32 * nadmiar; tr[1] *= 1 + 0.09 * nadmiar;
      }
      wyk.ostatnia = ksztalt * tr[2];
      var czasy = [];
      for (var b = 0; b < 3; b++) czasy.push(CWIERC * (1 + wyk.dryf) * ksztalt * tr[b]);

      // — nowa fraza: nowe przesunięcie melodii i nowy szczyt łuku —
      if (takt.fraza === 0 || nr === 0) {
        wyk.przes = (szansa(0.7) ? 1 : -1) * los(0.010, 0.022);
        wyk.szczytFrazy = los(0.5, 0.72);
      }
      var poziom = POZIOM_SEKCJI[takt.sek];
      var zd = [];
      function dodaj(glos, poz, m, v, dt, dod) {
        zd.push({ glos: glos, poz: poz, m: m, v: v, dt: dt, dod: dod || null });
      }
      function dyn(poz) { return poziom * luk((takt.fraza + poz / 3) / 4); }

      // — melodia z wariacjami —
      var nuty = [];
      for (var n = 0; n < takt.nuty.length; n++) {
        var x = takt.nuty[n];
        nuty.push({ m: x.m, poz: x.poz, dl: x.dl });
      }
      var czysto = pierwszyObieg && takt.sek === 'A';      // pierwszy pokaz tematu bez dodatków
      if (!czysto) {
        // nuta przejściowa między dźwiękami odległymi o tercję
        for (n = nuty.length - 2; n >= 0; n--) {
          var roznica = nuty[n + 1].m - nuty[n].m;
          if (nuty[n].dl >= 1 && (Math.abs(roznica) === 3 || Math.abs(roznica) === 4) && szansa(0.22)) {
            nuty[n].dl -= 0.5;
            nuty.splice(n + 1, 0, { m: sasiad(nuty[n].m, roznica > 0 ? 1 : -1),
                                    poz: nuty[n].poz + nuty[n].dl, dl: 0.5, dod: 'przejsciowa' });
          }
        }
      }
      for (n = 0; n < nuty.length; n++) {
        var nu = nuty[n];
        wyk.przesW = 0.6 * wyk.przesW + los(-0.004, 0.004);
        var dt = ogranicz(wyk.przes + wyk.przesW, -0.026, 0.026);
        var v = dyn(nu.poz) * waga(nu.poz) * los(0.9, 1.1);
        if (nu.dod) v *= 0.8;
        dodaj('melodia', nu.poz, nu.m, v, dt, nu.dod);
        if (czysto) continue;
        // przednutka z górnej sekundy
        if (!nu.dod && nu.dl >= 1 && szansa(0.13)) {
          dodaj('melodia', nu.poz, sasiad(nu.m, 1), v * 0.5, dt - los(0.06, 0.085), 'przednutka');
        }
        // drugi głos pod melodią na mocnej części (rozłożony: dolny dźwięk pierwszy)
        if (wyk.drugiGlos[takt.sek] && nu.poz === 0 && nu.dl >= 1) {
          for (var d = nu.m - 3; d >= nu.m - 9; d--) {
            if (ak.skl.indexOf(d % 12) >= 0) {
              if (d >= 69) dodaj('melodia', nu.poz, d, v * 0.5, dt - los(0.02, 0.035), 'drugi');
              break;
            }
          }
        }
        // wypełnienie długiej nuty cichymi dźwiękami akordu w górnym rejestrze
        if (nu.dl >= 2 && szansa(0.42)) {
          var miejsca = nu.dl >= 3 ? [1, 1.5, 2] : [1, 1.5];
          for (var w = 0; w < miejsca.length; w++) {
            if (!szansa(0.7)) continue;
            var hm = ak.harfa[Math.floor(Math.random() * ak.harfa.length)] + 12;
            if (hm === nu.m || hm > 88) continue;
            dodaj('melodia', nu.poz + miejsca[w], hm,
                  dyn(nu.poz + miejsca[w]) * los(0.34, 0.46), dt + los(-0.006, 0.006), 'wypelnienie');
          }
        }
      }

      // — harfa —
      var h = ak.harfa, hv = function (poz) { return dyn(poz) * waga(poz) * los(0.85, 1.1); };
      if (takt.wSek % 4 === 0 || takt.sek === 'W') {
        // początek frazy: akord rozłożony od dołu
        var kiedy = los(-0.012, 0);
        for (var r = 0; r < h.length; r++) {
          dodaj('harfa', 0, h[r], hv(0) * (0.7 + 0.12 * r), kiedy, 'arpeggio');
          kiedy += los(0.032, 0.055);
        }
        dodaj('harfa', 2, h[1], hv(2), los(-0.006, 0.006));
        if (nr === 0) {
          // sam początek: harfa gra też na „dwa”, a pozytywka odzywa się cicho przed swoim wejściem
          dodaj('harfa', 1, h[0], hv(1), los(-0.006, 0.006));
          dodaj('harfa', 2.5, h[2], hv(2.5), los(-0.006, 0.006));
          dodaj('melodia', 2, h[1] + 12, dyn(2) * 0.42, los(-0.004, 0.008), 'wstep');
        }
      } else if (wyk.wzorHarfy[takt.sek] === 0) {
        dodaj('harfa', 1, h[0], hv(1), los(-0.006, 0.006));
        if (szansa(0.35)) dodaj('harfa', 1.5, h[2], hv(1.5), los(-0.006, 0.006));
        dodaj('harfa', 2, h[1], hv(2), los(-0.006, 0.006));
      } else {
        dodaj('harfa', 0.5, h[0], hv(0.5), los(-0.006, 0.006));
        dodaj('harfa', 1, h[1], hv(1), los(-0.006, 0.006));
        dodaj('harfa', 2, h[2], hv(2), los(-0.006, 0.006));
        if (szansa(0.3)) dodaj('harfa', 2.5, h[1], hv(2.5), los(-0.006, 0.006));
      }

      // — bas —
      dodaj('bas', 0, ak.bas, dyn(0) * los(0.9, 1.05), los(-0.008, 0.004));
      if (!takt.rit && szansa(0.25)) {
        var kw = ak.bas + 7 <= 57 ? ak.bas + 7 : ak.bas - 5;
        dodaj('bas', 2, kw, dyn(2) * 0.6, los(-0.006, 0.006), 'kwinta');
      }

      return { nr: nr, takt: takt, ak: ak, czasy: czasy, zd: zd, v: poziom };
    }

    // ── PLANISTA ──
    var poczatek = ctx.currentTime + 0.1;
    var stan = { nr: 0, b: 0, t: poczatek, plan: null, tb: null };

    function zaplanujCwierc() {
      if (stan.b === 0) {
        var p = planTaktu(stan.nr);
        stan.plan = p;
        stan.tb = [stan.t, stan.t + p.czasy[0], stan.t + p.czasy[0] + p.czasy[1]];
        var calyTakt = p.czasy[0] + p.czasy[1] + p.czasy[2];
        akordSmyczkow(stan.t, p.ak, calyTakt, (0.55 + 0.5 * p.v * luk((p.takt.fraza + 0.5) / 4)) * (stan.nr === 0 ? 1.2 : 1), stan.nr === 0);
      }
      var plan = stan.plan, najwczesniej = ctx.currentTime + 0.005;
      for (var i = 0; i < plan.zd.length; i++) {
        var z = plan.zd[i], cw = Math.min(2, Math.floor(z.poz));
        if (cw !== stan.b) continue;
        var siatka = stan.tb[cw] + (z.poz - cw) * plan.czasy[cw];
        var t = Math.max(najwczesniej, poczatek - 0.02, siatka + z.dt);
        if (z.glos === 'melodia') nutaPozytywki(t, z.m, z.v);
        else if (z.glos === 'harfa') nutaHarfy(t, z.m, z.v);
        else nutaBasu(t, z.m, z.v, (z.poz === 0 ? 2.5 : 0.95) * plan.czasy[cw]);
        if (slad) slad.push({ glos: z.glos, dod: z.dod, takt: plan.nr, sek: plan.takt.sek, poz: z.poz,
                              m: z.m, v: z.v, t: t - poczatek, siatka: siatka - poczatek,
                              cwierc: plan.czasy[cw] });
      }
      stan.t += plan.czasy[stan.b];
      stan.b++;
      if (stan.b === 3) { stan.b = 0; stan.nr++; }
    }

    function krok() {
      if (zatrzymany) return;
      // po dłuższym uśpieniu karty nie nadrabiamy zaległości seriami – gramy dalej od teraz
      if (stan.t < ctx.currentTime - 0.05) stan.t = ctx.currentTime + 0.05;
      var horyzont = ctx.currentTime + 1.5;
      while (stan.t < horyzont) zaplanujCwierc();
    }

    if (offline) {
      var koniec = ctx.length / ctx.sampleRate;
      while (stan.t < koniec) zaplanujCwierc();
    } else {
      krok();
      licznik = setInterval(krok, 200);
    }

    function sprzatnij() {
      if (posprzatane) return;
      posprzatane = true;
      zywe.forEach(function (z) { try { z.onended = null; z.stop(); } catch (e) {} try { z.disconnect(); } catch (e2) {} });
      zywe.clear();
      for (var i = 0; i < stale.length; i++) { try { stale[i].disconnect(); } catch (e) {} }
      stale.length = 0;
    }

    function stop(sek) {
      if (zatrzymany) return;
      zatrzymany = true;
      if (licznik !== null) { clearInterval(licznik); licznik = null; }
      if (typeof sek !== 'number' || !(sek >= 0.03)) sek = (sek === 0 || sek < 0.03) ? 0.03 : 1.5;
      var teraz = ctx.currentTime, kon = teraz + sek;
      try {
        wy.gain.cancelScheduledValues(teraz);
        wy.gain.setValueAtTime(wy.gain.value, teraz);
        wy.gain.linearRampToValueAtTime(0, kon);
      } catch (e) {}
      // wszystkie źródła kończą tuż po wyciszeniu; koniec „strażnika” rozłącza resztę (bez liczników)
      zywe.forEach(function (z) { try { z.stop(kon + 0.03); } catch (e) {} });
      straznik.onended = sprzatnij;
      for (var i = 0; i < wolne.length; i++) { try { wolne[i].stop(kon + 0.06); } catch (e) {} }
    }

    return { stop: stop };
  }

  if (typeof window !== 'undefined') {
    window.JASIEN_MUZYKA = window.JASIEN_MUZYKA || {};
    window.JASIEN_MUZYKA.a3 = {
      nazwa: 'Smyczki i cicha pozytywka',
      opis: 'Jak A2, ale pozytywka wyraźnie ciszej – melodia w tle, smyczki i harfa niosą całość.',
      graj: graj,
      // tylko do wglądu i testów: zapis nutowy (nie jest używany przez stronę)
      _partytura: { bpm: BPM, wstep: WSTEP, petla: PETLA, akordy: AKORDY }
    };
  }
})();
