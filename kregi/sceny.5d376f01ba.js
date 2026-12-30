/* Kręgi: scenariusz. Każda scena ma tekst (lektorka i napisy), kadr, światło i to, co się na wodzie dzieje.
 * Fakty: „Kronika Łupawska”, wersja 2. Czego nie ma w źródłach, to nasze wyobrażenie (zdanie na końcu podróży).
 */
'use strict';
const Sceny = (() => {
  const O = Obraz, los = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, gl = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mies = (a, b, t) => a + (b - a) * t;
  const W3 = [1138, 1456], W4 = [973, 898], W5 = [825, 544], W1 = [1572, 3011], KUTER = [1192, 1524];
  const TOR = [[494, 3142, 18], [473, 2998, 18], [436, 2878, 18], [369, 2742, 18], [273, 2606, 18], [165, 2457, 18], [33, 2318, 16], [-95, 2166, 17], [-223, 2006, 16], [-303, 1894, 12], [-367, 1782, 9], [-407, 1670, 10], [-439, 1542, 10], [-460, 1398, 12], [-468, 1242, 13], [-497, 762, 16], [-517, 474, 16]];
  const dlug = [0]; for (let i = 1; i < TOR.length; i++) dlug.push(dlug[i - 1] + Math.hypot(TOR[i][0] - TOR[i - 1][0], TOR[i][1] - TOR[i - 1][1]));
  const naTorze = s => { s = Math.min(Math.max(s, 0), dlug[dlug.length - 1] - 1); let i = 1; while (dlug[i] < s) i++; const t = (s - dlug[i - 1]) / (dlug[i] - dlug[i - 1]); return [0, 1, 2].map(k => mies(TOR[i - 1][k], TOR[i][k], t)); };
  const z = (u, v) => O.zObrazu(u, v);               // punkt na wodzie z miejsca na obrazie

  // ---- wspólne rysunki ----
  function lodz(W, x, y, rodzaj, t, o = {}) { if (!W.widac(x, y)) return null; const h = Math.sin(t * 1.1 + x) * .25, w = { lodz1: 7, lodz2: 8.5, lodz3: 10 }[rodzaj] * (o.x || 2.3); return O.duszekS(rodzaj, x, y, h + w * .16, w, w * (rodzaj === 'lodz1' ? .6 : rodzaj === 'lodz2' ? .5 : .43), { min: 0, obr: Math.sin(t * .8 + y) * .02, lustro: o.lustro, kol: o.kol || [1, 1, 1], a: o.a }); }
  function siec(W, x, y, r, t, kol, a = 1) { for (let i = 0; i < 22; i++) { const f = i / 22 * 6.283 + t * .02, xx = x + Math.cos(f) * r, yy = y + Math.sin(f) * r * 1.1; if (W.widac(xx, yy)) O.duszekS('iskra', xx, yy, .4 + Math.sin(t * 1.7 + i) * .2, 2.7, 2.7, { min: 2.4 * W.dpr, kol, a }); } }
  function ptaki(W, srodek, t, n, o = {}) { for (let i = 0; i < n; i++) { const r = mies(40, o.r || 150, los(i)), f = t * mies(.22, .42, los(i + 50)) * (los(i + 9) > .5 ? 1 : -1) + los(i + 80) * 6.28, x = srodek[0] + Math.cos(f) * r, y = srodek[1] + Math.sin(f) * r, h = mies(22, o.h || 85, los(i + 20)) + Math.sin(t * .6 + i) * 6; if (!W.widac(x, y)) continue; const m = Math.sin(t * mies(7, 9.5, los(i + 3)) + i * 1.7), k = m > .35 ? 0 : m > -.35 ? 1 : 2; const p = O.rzut(x, y, h), q = O.rzut(x - Math.sin(f), y + Math.cos(f), h); if (!p || !q) continue; const wl = (q[0] - p[0]) * (los(i + 9) > .5 ? 1 : -1); O.duszekS('ptak' + k, x, y, h, 9.5, 7.2, { min: 8.5 * W.dpr, lustro: wl > 0, a: (o.a === undefined ? .92 : o.a) }); } }
  const dymek = (W, x, y, h0, t, i, o) => { const zycie = o.zycie, f = ((t + los(i) * zycie) % zycie) / zycie, a = Math.sin(Math.PI * Math.min(1, f * 1.15)) * o.a; const xx = x + (o.wx * f + (los(i + 7) - .5) * o.roz) * zycie, yy = y + o.wy * f * zycie, h = h0 + o.vh * zycie * Math.pow(f, .75), s = mies(o.s0, o.s1, Math.pow(f, .8)); O.duszekS('dym' + (i & 1), xx, yy, h, s, s, { a, kol: o.kol(f), obr: los(i + 31) * 6 + f * .8, bezFali: true }); };

  const LISTA = [
    { id: 'dzis', tytul: 'Dziś', rok: '', ciemny: true, woda: [.9, .10, .12, 32], isk: [1, .93, .82], cien: 0, kraw: [1, .95, .86], sl: [-.93, -.37, 1.0], przod: 4, kadr: () => [[0, .47, 1]], lektorka: [] },

    { id: 'lod', tytul: 'Lód', rok: 'ok. 16–18 tysięcy lat temu', ekran: 'Rynna przyszłego jeziora leży pod lodem',
      glebiny: [1, 'jak powstała rynna'], kronika: ['r1', 'Zanim była wieś'], skad: 'Geolodzy ustalili, że jezioro leży w rynnie wyżłobionej pod lądolodem, który pokrywał Pomorze ok. 16–18 tysięcy lat temu. Woda przed czołem lodu na obrazie to nasze wyobrażenie roztopów.',
      woda: [.7, .22, .10, 30], isk: [.9, 1, 1], cien: .16, kraw: [.80, .95, 1.1], sl: [.79, -.62, 1.25], przod: 26, kadr: (o, k) => [[1, .45, 1], [k, .40, 1.07]],
      lektorka: [{ t: 'Jeziora jeszcze nie ma.', p: 1.6 }, { t: 'Jest lód.', p: 2.8 }],
      przyczyna: { co: 'kra', gdzie: () => z(.485, .70), h: 46, m: 26, obr: 1.3 },
      rysuj(W, t) { for (let i = 0; i < 70; i++) { const f = (t * mies(.05, .11, los(i)) + los(i + 40)) % 1, e = mies(-.1, 1.1, f), y = los(i + 77) + Math.sin(t * .7 + i) * .012; const s = mies(1.4, 4.2, Math.pow(los(i + 13), 3)) * W.dpr; if (W.moc && W.ekran(e * O.W, y * O.H)) O.duszek('blask', e * O.W, y * O.H, s * 2.6, s * 2.2, { a: .5 * Math.sin(Math.PI * f) * W.moc, kol: [1, 1, 1] }); } } },

    { id: 'jezioro', tytul: 'Pierwsze jezioro', rok: 'ok. 15 tysięcy lat temu', ekran: 'Woda stoi ok. 3 m wyżej niż dziś',
      glebiny: [2, 'jak zmieniał się poziom wody'], kronika: ['r1', 'Zanim była wieś'], skad: 'Bryła martwego lodu wypełniała rynnę, dlatego jej nie zasypało, a dawny poziom wody geolodzy odczytali z iłów i kredy jeziornej pod wsią.',
      woda: [1, .34, .10, 36], isk: [1, 1, .95], cien: .22, kraw: [.75, 1, .96], sl: [.5, -.87, 1.1], przod: 30, kadr: (o, k) => [[1, .55, 1], [k, .62, 1.10]],
      lektorka: [{ t: 'Z lodu została bryła.', p: 1 }, { t: 'Trzyma miejsce dla jeziora.', p: 1.4 }],
      przyczyna: { co: 'kra', gdzie: () => z(.612, .655), h: 24, m: 34, obr: .9 } },

    { id: 'noc', tytul: 'Ogień', rok: 'VII–VIII wiek', ekran: 'Potem ponad 800 lat bez śladu osady w tym miejscu', noc: true,
      kronika: ['r1', 'Zanim była wieś'], skad: 'Spaleniznę znaleziono w ziemi niecały kilometr na południowy zachód od dzisiejszej wsi, a pomiar wskazał lata ok. 671–777. Porę doby wybraliśmy sami.',
      woda: [1, 1.0, .85, 41.5], isk: [.75, .85, 1], cien: 0, kraw: [1.0, .62, .30], sl: [.66, .75, .8], przod: 10, kadr: (o, k) => [[0, .15, 1.02], [o[1] + .3, .16, 1.02], [k + .6, .50, 1]], sw: [[-.02, .72, .62]],
      lektorka: [{ t: 'Ktoś wypala kawałek lasu.', p: 1.2 }, { t: 'Kto to był, nie wiemy.', p: 1.2 }],
      przyczyna: { co: 'galaz', gdzie: () => z(.50, .80), h: 60, m: 16, obr: 3, blask: [1, .55, .2] },
      swiatla: (W, t) => [mies(.78, 1.12, .5 + .5 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1)) * gl(t, 1.4, 3.6)],
      rysuj(W, t) {
        const a = gl(t, 1.6, 4);
        for (let i = 0; i < 44; i++) { const q = los(i + 5), x = mies(-390, -125, q), y = mies(430, 900, q); if (!W.widac(x, y)) continue; dymek(W, x, y, 30, t, i, { zycie: 12, a: .36 * a, wx: 21, wy: 5, roz: 1.5, vh: 13, s0: 46, s1: 175, kol: f => [mies(1.0, .20, gl(f, 0, .42)), mies(.42, .21, gl(f, 0, .42)), mies(.14, .27, gl(f, 0, .42))] }); }
        for (let i = 0; i < 90; i++) { const zy = mies(2.6, 5, los(i)), f = ((t + los(i + 60) * zy) % zy) / zy, q = los(i + 5), x = mies(-345, -100, q) + f * zy * 23 + Math.sin(t * 2 + i) * 5, y = mies(440, 900, q) + f * 14, h = 24 + f * zy * mies(17, 30, los(i + 2)); if (W.widac(x, y)) O.duszekS('iskra', x, y, h, 3.2, 3.2, { min: 1.8 * W.dpr, dod: true, kol: [1, .62, .22], a: a * (1 - f) * (.5 + .5 * Math.sin(t * 17 + i * 3)), bezFali: true }); }
        for (let i = 0; i < 14; i++) { const q = i / 13, x = mies(-150, -104, los(i + 3)) - (1 - q) * 30, y = mies(500, 900, q); if (W.widac(x, y)) O.duszekS('blask', x, y, 16, 90, 62, { dod: true, a: a * (.42 + .30 * Math.sin(t * (6 + i) + i * 2) * Math.sin(t * 3.7 + i)), kol: [1, .46, .13], bezFali: true }); }
      } },

    { id: 'swit', tytul: 'Mała sieć', rok: '1335', ekran: 'Jezioro zapisano jako Lupansko', napis: 'Lupansko', napisGdzie: [.605, .672, .30],
      kronika: ['r2', 'Jezioro Łupawsko'], skad: 'Nazwę „Lupansko” zapisano w grudniu 1310 r. (litera „n” to zapewne błąd odczytu), a zasady połowu w ugodzie z 22 czerwca 1335 r.',
      woda: [.8, .55, .28, 50], isk: [1.1, .86, .52], cien: 0, kraw: [1.1, .86, .55], sl: [.77, .64, .9], przod: 22, kadr: (o, k) => [[0, .60, 1], [o[1], .60, 1.02], [k, .57, 1.06]], mgla: [.80, .66, .50, 0],
      lektorka: [{ t: 'Jezioro ma już nazwę.', p: 1.6 }, { t: 'Pan z Jasienia może łowić małą siecią, na własny stół.', p: .8 }, { t: 'Jego chłopi tylko na haczyk.', p: 1.2 }],
      przyczyna: { co: 'ciezarek', gdzie: () => { const p = z(.58, .725); return [p[0] + 14, p[1] - 8]; }, h: 34, m: 8, obr: .2 },
      napisJasn: (W, t) => gl(t, W.od(0) - .5, W.od(0) + .9) * 1.7 * (1 - gl(t, W.od(1) + 2.4, W.od(1) + 4.2)),
      rysuj(W, t) { const p = z(.58, .725), q = z(.47, .80), r = mies(24, 13, gl(t, W.od(1), W.od(2))), a = gl(t, 2, 3.5); siec(W, p[0] + 16, p[1] - 4, r, t, [.16, .11, .06], a); lodz(W, p[0] - 16 + Math.sin(t * .2) * 2, p[1] + 6, 'lodz2', t, { kol: [.55, .45, .38], a }); lodz(W, q[0], q[1], 'lodz1', t, { kol: [.6, .5, .42], lustro: true, a }); if (W.widac(q[0], q[1]) && Math.floor(t / 3.1) !== Math.floor((t - W.dt) / 3.1)) W.krag(q[0] + 14, q[1] - 10, .35); } },

    { id: 'wies', tytul: 'Sześć świateł', rok: '1658', ekran: 'Sołtys, czterech chłopów i strzelec', noc: true,
      kronika: ['r3', 'Wieś księcia Franciszka'], skad: 'Tak opisali wieś urzędnicy elektora brandenburskiego w 1658 r.; światła w oknach dodaliśmy my.',
      woda: [.9, .10, .35, 20], isk: [.9, .75, .95], cien: 0, kraw: [1.0, .72, .62], sl: [-.67, .74, .6], przod: 1, kadr: (o, k) => [[0, .335, 1.06], [o[1] - .5, .335, 1.06], [o[1] + 1.4, .207, .968], [k - .6, .207, .968], [k + .8, .36, 1.02]],
      sw: [[.2294, .6991, .05], [.2699, .6631, .042], [.2942, .6493, .040], [.3345, .6398, .042], [.3678, .6268, .042], [.0438, .5835, .07]],
      lektorka: [{ t: 'Pięć świateł we wsi.', p: .5 }, { t: 'Szóste w lesie, u strzelca.', p: 1 }, { t: 'Wojna nie zgasiła żadnego.', p: 1.2 }, { t: 'Pięć gospodarstw ma razem cztery krowy.', p: 1.1 }, { t: 'Strzelec sam ma cztery.', p: 1.4 }],
      swiatla: (W, t) => [0, 1, 2, 3, 4].map(i => gl(t, W.od(0) + i * .30 - .1, W.od(0) + i * .30 + .22) * (.92 + .08 * Math.sin(t * 7 + i * 9))).concat([gl(t, W.od(1) + .7, W.od(1) + 1.5) * 1.15 * (.9 + .1 * Math.sin(t * 6))]),
      rysuj(W, t) { [[-188, 830], [-190, 1010], [-150, 1090], [-85, 1170], [-10, 1290]].forEach((p, i) => { if (!W.widac(p[0], p[1])) return; for (let k = 0; k < 7; k++) dymek(W, p[0], p[1], 14, t, i * 9 + k, { zycie: 9, a: .16 * gl(t, W.od(0) + i * .3, W.od(0) + i * .3 + 2), wx: 3.4, wy: 1, roz: .3, vh: 6.5, s0: 7, s1: 34, kol: () => [.62, .60, .74] }); }); },
      przyczyna: { co: 'kropla', gdzie: () => z(.455, .725), h: 90, m: 6, obr: 0 } },

    { id: 'pola', tytul: 'Imiona wysp', rok: '1837', ekran: 'Dookoła pola, lasu mało',
      kronika: ['r5', 'Pruska wieś nad jeziorem'], skad: 'Nazwy to nasz odczyt rękopiśmiennej mapy z 1837 r., a o polach i małej ilości lasu mówią dane z 1843 r. i mapa z 1875 r. Rozmieszczenie lasów na obrazie wzięliśmy z mapy z końca XIX wieku, bo starszej tak dokładnej nie mamy. Kowolke to dziś Pierwsza wyspa, Dombowe to Wyspa kormoranów, a Worsel, dziś Wyspa z ogonem, leży tuż poza zdjęciem. Czwartą, dzisiejszą Wyspę z kutrem, mapa podpisuje chyba Krczenowe, ale ten odczyt jest niepewny.',
      woda: [1, .42, .10, 30], isk: [1, 1, .94], cien: .30, kraw: [1.05, 1.02, .80], sl: [-.67, -.74, 1.1], przod: 14, kadr: (o, k) => [[0, .66, 1], [o[1] - .5, .725, 1], [o[2] - .4, .735, 1], [k, .80, 1.04]],
      lektorka: [{ t: 'Wyspy mają nazwy.', p: .7 }, { t: 'Kowolke, Dombowe, Worsel.', p: .8 }, { t: 'Późniejsze mapy już ich nie podpisują.', p: 1.2 }],
      nazwy: [['Kowolke', .590, .418, 0], ['Dombowe', .855, .572, 1]],
      nazwyJasn: (W, t, i) => gl(t, W.od(1) + i * 1.0 - .1, W.od(1) + i * 1.0 + .45) * (1 - gl(t, W.od(2) + .5 + i * .3, W.od(2) + 2.2 + i * .3)),
      rysuj(W, t) { ptaki(W, [600, 1100], t, 5, { r: 300, h: 120, a: .8 }); },
      przyczyna: { co: 'ciezarek', gdzie: () => z(.70, .80), h: 44, m: 9, obr: .1 } },

    { id: 'siec', tytul: 'Światło w sieci', rok: 'legenda zapisana w 1885 r.', ekran: 'Dno pod światłem jest prawdziwe', noc: true, szukanie: true,
      kronika: ['r11', 'Nazwy, mowa i podania'], skad: 'Podanie zapisał Otto Knoop w 1885 r., a my znamy je z przedruku W. Kellera z 1920 r. Dno pod światłem jest prawdziwe, z planu batymetrycznego.',
      woda: [.9, .06, .30, 30], isk: [.7, .8, 1], cien: 0, kraw: [.62, .80, 1.1], sl: [.3, -.9, .5], przod: 34, kadr: (o, k) => [[0, .60, 1.06], [k, .575, 1.18]], sw: [[.4, .72, .16], [.16, .60, .16]],
      swiatla: (W, t) => [.55, .5],
      lektorka: [{ t: 'Legenda mówi, że rybacy ciągną nocą sieć, a na niej coś świeci.', p: 1 }, { t: 'Ze strachu puszczają wszystko.', p: 1.2 }, { t: 'Potem słyszą, że to mógł być tylko diament.', p: .8 }, { t: 'Szukają go, a jeśli nie jego, to choćby sieci.', p: 1.6 }, { t: 'Nie znaleźli ani jednego, ani drugiego.', p: 2.2, niemy: true }],
      miejsce: () => z(.60, .69),
      rysuj(W, t) {
        const p = this.miejsce(), a = gl(t, 2, 3.4), pusc = W.od(1) + .5, lina = gl(t, W.od(0), W.od(0) + 4.2), r = t < pusc ? mies(46, 17, lina) : mies(17, 30, gl(t, pusc, pusc + 2.6));
        lodz(W, p[0] - 30, p[1] + 20, 'lodz3', t, { kol: [.42, .46, .60], a }); if (t < pusc + 2.4) siec(W, p[0], p[1], r, t, [.50, .58, .74], a * (1 - gl(t, pusc + .4, pusc + 2.4)));
      },
      swiatlo(W, t) {   // diament: wychodzi z siecią, potem opada na dno; dalej prowadzi go palec
        const p = this.miejsce(), pusc = W.od(1) + .5, dno = W.glebia(p[0], p[1]); if (t < pusc) { const w = gl(t, W.od(0) + .8, W.od(0) + 4.6); return [p[0], p[1], mies(dno - 1.2, 1.4, w), gl(t, W.od(0) + .4, W.od(0) + 3) * (.94 + .06 * Math.sin(t * 5))]; }
        const szuk = W.od(3) - .9, s = t - szuk; if (s > 0) { const x = p[0] + 58 * Math.sin(s * .52 + .5), y = p[1] + 34 * Math.sin(s * .83 + .3); return [x, y, Math.max(.6, W.glebia(x, y) - 1.5), .85 * gl(s, 0, 1.4) * (1 - gl(t, W.od(4) - .2, W.od(4) + 1.4))]; }   // „szukają go”: światło z łodzi błądzi po dnie
        const w = gl(t, pusc, pusc + 2.6); return [p[0] + 6 * w, p[1] - 4 * w, mies(1.4, dno - 1.4, w), 1 - gl(t, pusc + 1.1, pusc + 3)];
      },
      przyczyna: { co: 'iskra', gdzie: () => z(.60, .69), h: 30, m: 7, obr: 0, blask: [1, .95, .8] } },

    { id: 'pociag', tytul: 'Pociąg', rok: '1902–1928', ekran: 'Dęby na wyspie pobieliły kormorany',
      kronika: ['r6', 'Kolej, osadnicy i kormorany'], skad: 'Pociąg ruszył w 1902 r., pobielone dęby widział ornitolog w 1922 r., a składany kajak pod żaglem jest na filmie z 1928 r.',
      woda: [.9, .20, .18, 20], isk: [1.05, .90, .70], cien: 0, kraw: [1.1, .88, .60], sl: [-.84, .54, 1.1], przod: 16, kadr: (o, k) => [[0, .21, 1.1], [o[1] - 2.3, .21, 1.1], [o[1] + .2, .80, 1.03], [o[2] - .3, .80, 1.03], [o[2] + 1.8, .75, 1]],
      lektorka: [{ t: 'Pociąg z Bytowa do Lęborka jedzie ponad trzy i pół godziny.', p: 2.4 }, { t: 'Na wyspie pojawiają się kormorany.', p: .8 }, { t: 'Pod żaglem płynie ktoś, kto nie łowi.', p: 1.6 }],
      lata: (W, t) => gl(t, W.od(1) + .2, W.od(1) + 2.2),
      rysuj(W, t) {
        const V = 56, s0 = 1560 - (t - 1.4) * V, wag = 5, sk = 1.9;       // pociąg jedzie z południa na północ
        for (let i = wag; i >= 0; i--) { const s = s0 + i * 13.2 * sk + (i ? 4 : 0), a = naTorze(s), b = naTorze(s - 8); if (s < 40 || s > dlug[dlug.length - 1] - 30 || !W.widac(a[0], a[1])) continue; const p = O.rzut(a[0], a[1], a[2]), q = O.rzut(b[0], b[1], b[2]); if (!p || !q) continue; const w = q[0] > p[0], obr = Math.atan2(q[1] - p[1], Math.abs(q[0] - p[0])) * (w ? 1 : 1); O.duszekS(i ? 'wagon' : 'parowoz', a[0], a[1], a[2] + 4.4, (i ? 12.6 : 15) * sk, (i ? 5 : 5) * sk, { min: 0, lustro: w, obr: Math.max(-.7, Math.min(.7, obr)) * (w ? 1 : -1) }); }
        for (let i = 0; i < 64; i++) { const tk = i * .19, s = s0 + tk * V, a = naTorze(s); if (s > dlug[dlug.length - 1] - 30 || s < 40 || !W.widac(a[0], a[1])) continue; const f = tk / 12.2, w = mies(9, 74, Math.pow(f, .7)); O.duszekS('dym' + (i & 1), a[0] + f * 60 + Math.sin(i * 1.3) * f * 14, a[1] + f * 16, a[2] + 10 + 34 * Math.pow(f, .6), w, w * .9, { a: .60 * Math.pow(1 - f, 1.3), kol: [mies(1, .86, f), mies(.88, .74, f), mies(.74, .70, f)], obr: los(i) * 6, bezFali: true }); }
        const a = gl(t, W.od(1) - 1.2, W.od(1) + .3); if (a > 0) ptaki(W, W4, t, 34, { r: 150, h: 95, a: a * .92 });
        const zt = t - W.od(2) + 1.4; if (zt > 0) { const p = z(.72 + zt * .0052, .80 - zt * .0022); if (W.widac(p[0], p[1])) { O.duszekS('zagiel', p[0], p[1], 7.8, 13, 15.6, { min: 0, a: gl(zt, 0, 1.4), obr: Math.sin(t * .9) * .03 }); if (Math.floor(zt / 1.1) !== Math.floor((zt - W.dt) / 1.1)) W.krag(p[0] - 5, p[1], .22); } }
      },
      przyczyna: { co: 'ptak2', gdzie: () => z(.77, .735), h: 70, m: 9, obr: .9 } },

    { id: 'cisza', tytul: 'Cisza', rok: '1945–1965', ekran: 'Mgła znaczy: nie wiemy',
      kronika: ['r8', 'Marzec 1945 i lata przełomu'], skad: 'Front przeszedł tędy najpewniej 8 lub 9 marca 1945 r.; to wniosek z dat sąsiednich wsi, nie zapis. Gasnące światła to nasz znak na brak wiadomości, nie zapis tego, co stało się we wsi.',
      woda: [1, 0, .10, 20], isk: [.8, .85, .9], cien: 0, kraw: [.74, .80, .86], sl: [-.1, -1, .7], przod: 20, kadr: (o, k) => [[0, .33, 1], [o[1], .30, 1.02], [o[2] - .5, .27, 1.04], [o[2] + 1.6, .20, 1.05], [o[3], .21, 1.05], [k, .40, 1.10]], sw: [[.24, .69, .09], [.34, .64, .09], [.42, .56, .10]],
      swiatla: (W, t) => [1 - gl(t, W.od(1) + .2, W.od(1) + 1.2), 1 - gl(t, W.od(1) + 1.0, W.od(1) + 2.0), 1 - gl(t, W.od(1) + 1.9, W.od(1) + 2.9)],
      lektorka: [{ t: 'Marzec czterdziestego piątego.', p: 1.5 }, { t: 'Ze wsi nie mamy ani jednej relacji.', p: 1.2 }, { t: 'Potem znikają tory.', p: 1.2 }, { t: 'Z następnych dwudziestu lat nie znamy ani jednego nazwiska.', p: 2.8 }],
      lata: (W, t) => gl(t, W.od(2) + .3, W.od(2) + 2.4),
      mgla: [.66, .69, .72, 0], mglaSila: (W, t) => .16 + .20 * gl(t, W.od(1), W.od(2)) + .62 * gl(t, W.od(3) - .3, W.od(3) + 3.6),
      przyczyna: { co: 'kropla', gdzie: () => z(.44, .77), h: 80, m: 6, obr: 0 } },

    { id: 'lampki', tytul: 'Lampki', rok: 'czasy ośrodków wczasowych', ekran: 'Młodzi z całej gminy przyjeżdżają potańczyć', noc: true,
      kronika: ['r9', 'Łupawsko w Polsce'], skad: 'Grzyby są na zdjęciach od gości (rok i ośrodek nieznane), tańce wspomina wójt w gazecie z 2021 r., a kuter to lata 60. lub 70., według różnych relacji. Jedna mówi o pływającej kawiarence, druga o kawiarni planowanej na wyspie. Wrak leży w zatoczce po północno-zachodniej stronie wyspy, z drona zasłaniają go drzewa; zdjęcie zrobiliśmy z kajaka. Kolorowe żarówki to nasze wyobrażenie.',
      woda: [1, .16, .40, 20], isk: [1.05, .78, .66], cien: 0, kraw: [1.1, .74, .60], sl: [-.62, .78, .6], przod: 20, kadr: (o, k) => [[0, .39, 1.12], [o[1] - 2.2, .39, 1.12], [o[1] + .1, .70, 1.08], [k, .66, 1.05]],
      sw: [[.42, .785, .115], [.355, .70, .10], [.25, .69, .11], [.12, .80, .14], [.55, .55, .22], [.85, .55, .24]],
      swiatla: (W, t) => [1.25, 1.1, 1, 1, .9, .9].map((m, i) => m * gl(t, 1.7 + i * .42, 2.3 + i * .42) * (i < 2 ? .93 + .07 * Math.sin(t * 3.1 + i) : 1)),
      lektorka: [{ t: 'Na werandach schną grzyby.', p: 2.3 }, { t: 'Przy wyspie osiada kuter.', p: 2.2 }, { t: 'Jedni mówią, że miał być kawiarnią.', p: 3.2 }],
      // Prawdziwy wrak (409367, 714082 w PL-1992) leży w zatoczce po północno-zachodniej stronie wyspy, z drona zasłaniają go drzewa: kuter opływa wyspę od wschodu i znika za jej prawym skrajem.
      rysuj(W, t) { const f = Math.min(1, Math.max(0, (t - 2) / (W.od(1) + 2.8))), q = 1 - f, x = q * q * q * 1410 + 3 * q * q * f * 1490 + 3 * q * f * f * 1470 + f * f * f * 1230, y = q * q * q * 1230 + 3 * q * q * f * 1400 + 3 * q * f * f * 1640 + f * f * f * 1690, lewo = O.obrazNaEkran(.7625, .52)[0];
        if (t > 2 && f < 1 && W.widac(x, y)) { const j = gl(t, 2, 3.4); O.duszekS('kuter', x, y, 9.5, 48, 32, { min: 0, a: j, kol: [.80, .70, .78], obr: Math.sin(t * .8) * .02, lewo }); O.duszekS('blask', x + 6, y, 13, 54, 38, { dod: true, a: .28 * j, kol: [1, .74, .36], lewo }); if (O.wObrazie(x, y)[0] > .77 && Math.floor(t / .8) !== Math.floor((t - W.dt) / .8)) W.krag(x, y, .3); } },
      foto: { plik: 'obrazy/kuter.webp', opis: 'Kuter dzisiaj: leży za tą wyspą.', alt: 'Wrak drewnianego kutra przy brzegu wyspy, z kadłuba rosną drzewa', od: W => W.od(2) - .5 },
      przyczyna: { co: null, gdzie: () => [1130, 1364] } },

    { id: 'dzis', tytul: 'Dziś', rok: '', ekran: 'Na stałe mieszka tu 38 osób (spis z 2021 r.)', ciemny: true, koniec: true,
      kronika: ['r10', 'Wieś letniskowa'], skad: 'Prasa pisała ok. 2020 r. o 500–700 kormoranach, ale urzędowego liczenia gniazd nie znaleźliśmy. Zdjęcie: nasz dron, październik.',
      woda: [.9, .10, .12, 32], isk: [1, .93, .82], cien: 0, kraw: [1, .95, .86], sl: [-.93, -.37, 1.0], przod: 10, kadr: (o, k) => [[0, .74, 1.02], [o[1] - .5, .72, 1.02], [o[1] + 2.0, .22, 1.05], [k + 1, .22, 1.06]],
      lektorka: [{ t: 'Kormorany wróciły.', p: 1 }, { t: 'Pociąg nie wrócił.', p: 1.8 }],
      rysuj(W, t) { const f = gl(t, 1.6, 12); ptaki(W, [mies(W4[0], 420, f), mies(W4[1] - 40, 760, f)], t, 26, { r: 190, h: 150, a: gl(t, 1.4, 3) * .95 }); } }
  ];
  const FINAL = { lektorka: [{ t: 'Każdy krąg coś tu zaczął.', p: 1.5 }, { t: 'Ten jest twój.', p: 3 }], ekran: 'Dotknij wody' };
  return { LISTA, FINAL, gl, mies, los };
})();
