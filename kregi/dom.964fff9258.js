/* Jedno okno na jezioro: zdjęcie z drona jest całą stroną, a każdy krąg na wodzie otwiera co innego.
 * Widoki: dom (start), dno (woda opada), wyspy, rejs, nocleg (zmierzch). Podróż w czasie prowadzi kregi.js.
 */
'use strict';
const Dom = (() => {
  const O = Obraz, u = O.u, { gl: gladko, mies, los } = Sceny, el = s => document.querySelector(s), body = document.body;
  let K, S, kam, dane = null, glabJest = null, przed = '';
  const D = { widok: 'dom', na: null, t: 0, fala: null, okno: null, czeka: null, L: 0, cel: 0, reka: false, mokro: 0, wyspa: 0, wys: [0, 0, 0], km: 0, stop: 0, jedzie: true, patrz: null, pierwszy: true };
  const moje = { foto: null, glab: null, maska: null, gl: null, taf: null };
  // gdzie patrzymy: środek w obrazie i przybliżenie
  const KADR = { dom: [.525, 1], dno: [.665, 1], wyspy: [.80, 1.04], rejs: [.52, 1], nocleg: [.40, 1.08] };
  const ZNAKI = [['kiedys', 'Kiedyś', .533, .432], ['wyspy', 'Wyspy', .625, .560, .800, .548], ['dno', 'Bez wody', .560, .655, .615, .640], ['rejs', 'Rejs', .605, .775, .770, .735], ['nocleg', 'Nocleg', .462, .800]];      // na szerokim ekranie dwa ostatnie pola
  const TLO = { dom: 'dom', dno: 'dno', wyspy: 'dom', rejs: 'rejs', nocleg: 'nocleg' };
  const DZIS = Sceny.LISTA[0], ZMIERZCH = [.30, .37, .56, .62], DZIEN = [1, 1, 1, 1];
  // powierzchnia wody przy obniżeniu o tyle metrów (policzone z planu batymetrycznego), hektary
  const POWIERZCHNIA = [[0, 575], [.5, 556], [1, 537], [2, 501], [3, 465], [4, 425], [5, 390], [6, 354], [7, 307], [8, 272], [9, 236], [10, 189], [12, 114], [14, 66], [16, 40], [18, 29], [20, 22], [21, 18], [24, 11.5], [28, 3.6], [30, 1.2], [32, 0]];
  const FAKTY = [[0, 'Przesuń w dół, woda opadnie.'], [.45, 'Przesmyk pod mostem jest suchy. Są dwa jeziora.'], [1.2, 'Wyspa z kutrem łączy się z lądem.'], [3, 'Trzy następne wyspy też są już lądem.'], [5, 'Ubyła jedna trzecia tafli i ponad połowa całej wody.'], [6.8, 'Wszystkie osiem wysp to już ląd.'], [9.5, 'Zamiast jednego jeziora jest kilka małych.'], [16, 'Zostało kilka głębokich dołów.'], [22.4, 'Tu jest już sucho. Reszty wody stąd nie widać.'], [31.6, 'Najgłębiej: 32 metry.']];
  const hektary = l => { let i = 1; while (i < POWIERZCHNIA.length - 1 && POWIERZCHNIA[i][0] < l) i++; const a = POWIERZCHNIA[i - 1], b = POWIERZCHNIA[i]; return mies(a[1], b[1], Math.min(1, Math.max(0, (l - a[0]) / (b[0] - a[0])))); };
  const liczba = (x, m = 0) => x.toFixed(m).replace('.', ',');

  // ---------- wczytanie ----------
  async function start(narz) {
    K = narz; S = K.S; kam = K.kam; dane = await (await fetch(K.plik('obrazy/dom.json'))).json(); buduj(); odtworz(); S.tryb = 'dom'; K.interfejs(); zmien('dom', true);
    const w = wpis(); if (w === 'kiedys' || !TLO[w]) zapiszWpis(null); else D.wznow = w;      // powrót z innej strony: ten sam widok, w którym ktoś był
  }
  async function wczytajDno() {                        // bez dna strona działa dalej, tylko nie ma kręgu „Pod wodą”
    glabJest = Promise.all([K.bitmapa(`obrazy/glab${K.duze ? '' : '-m'}.webp`), K.bitmapa('obrazy/glab-g.png'), K.bitmapa('obrazy/wyspy.png'), K.bitmapa('obrazy/tafla.webp')]).then(([img, g, w, taf]) => {
      const n = g.width, m = g.height, c = K.mala(n, m), q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(g, 0, 0); const a = q.getImageData(0, 0, n, m).data; q.clearRect(0, 0, n, m); q.drawImage(w, 0, 0, n, m); const b = q.getImageData(0, 0, n, m).data;
      const f = new Float32Array(n * m * 4); for (let i = 0; i < f.length; i += 4) { f[i] = (a[i] * 256 + a[i + 1]) / 200; f[i + 1] = a[i + 2] / 255; f[i + 2] = b[i] / 255; f[i + 3] = 1; } D.surowe = { img, taf, n, m, f }; wgrajGlab();
    });
    try { await glabJest; } catch (_) { D.bezDna = true; D.czeka = null; }
  }
  function wgrajGlab() { const s = D.surowe; if (!s) return; moje.glab = O.tekstura(s.img, { mip: true }); O.tex.Gl = moje.gl = O.pomiary(s.n, s.m, s.f); O.tex.Taf = moje.taf = O.tekstura(s.taf); }
  function odtworz() {                                 // własne tekstury (także po utracie kontekstu na telefonie)
    const z = K.zasob.dzis; moje.foto = O.tekstura(z.img, { mip: true }); moje.maska = O.tekstura(z.mas); wgrajGlab(); if (S.tryb !== 'podroz' && S.tryb !== 'koniec') { gniazdo('A', D.widok); if (D.na) gniazdo('B', D.na); else if (D.widok === 'dno') O.tex.B = moje.foto; }
  }
  const swoja = t => t === O.tex.zero || Object.values(moje).includes(t);
  function gniazdo(s, w) { const T = O.tex; for (const k of [s, 'M' + s, 'L' + s]) if (!swoja(T[k])) O.usun(T[k]); T[s] = w === 'dno' ? moje.glab : moje.foto; T['M' + s] = moje.maska; T['L' + s] = T.zero; }

  // ---------- przejścia ----------
  const gdzie = z => K.Vw > .62 && z.length > 4 ? [z[4], z[5]] : [z[2], z[3]];
  // przycisk „wstecz” w telefonie zamyka widok, zamiast wychodzić ze strony: każdy otwarty krąg to jeden wpis w historii
  const wpis = () => (history.state && history.state.okno) || null, zapiszWpis = (id, nowy) => { try { history[nowy ? 'pushState' : 'replaceState'](id ? { okno: id } : null, ''); } catch (_) {} };
  const cofnij = () => { Dzwiek.start(); if (wpis()) history.back(); else wroc(); };
  addEventListener('popstate', () => { if (!K) return; const w = wpis(); if (!w) { D.czeka = D.wznow = null; if (S.tryb !== 'dom' || (D.na || D.widok) !== 'dom') wroc(); } else if (S.tryb === 'dom' && !D.fala && D.widok === 'dom') idz(w, null, true); });
  const srodek = id => { const z = ZNAKI.find(q => q[0] === id); return z ? O.zObrazu(...gdzie(z)) : O.zObrazu(.575, .70); };
  function idz(id, p, bezWpisu) {
    if (D.fala || (D.widok === id && !D.okno)) return; p = p || srodek(id); if (id === 'dno' && !moje.glab) { D.czeka = { id, p, bezWpisu }; K.krag(p[0], p[1], .8); glabJest.catch(() => {}).then(() => { const c = moje.glab && S.tryb === 'dom' && D.czeka; D.czeka = null; if (c) idz(c.id, c.p, c.bezWpisu); }); return; }
    D.czeka = null; if (id !== 'dom') { if (!bezWpisu) zapiszWpis(id, !wpis()); D.skad = id; if (D.klaw) setTimeout(() => el('#wroc').focus({ preventScroll: true }), 60); }
    D.okno = null; K.krag(p[0], p[1], 1); K.rozprysk(p); Dzwiek.plusk(1); Dzwiek.fala(id === 'dno' ? 'cisza' : id === 'nocleg' ? 'siec' : 'dzis2');
    if (id === 'kiedys') { podroz(p); return; }
    D.na = id; D.fala = { x: p[0], y: p[1], t: 0 }; gniazdo('B', id); if (id === 'dno') { D.L = D.cel = 0; D.reka = false; D.mokro = 0; D.t0 = 0; } if (id === 'wyspy') { D.wyspa = 0; D.wys = [0, 0, 0]; } if (id === 'rejs') { D.skok = null; D.km = 0; D.jedzie = true; D.stop = 0; } zmien(id);
  }
  function podroz(p) {                                 // „Kiedyś”: ten sam krąg otwiera podróż w czasie
    const T = O.tex; for (const k of ['B', 'MB', 'LB']) T[k] = T.zero; T.A = moje.foto; T.MA = moje.maska; T.LA = T.zero; moje.foto = moje.maska = null; u.Poz = [0, 0, 0, 0]; u.Wy = [0, 0]; u.GrA = DZIEN.slice(); u.GrB = DZIEN.slice(); D.widok = 'dom'; D.na = null; D.fala = null;
    K.zdejmij(); S.a = 0; S.ta = 0; S.tryb = 'podroz'; S.pierwszy = p; S.patrz = 0; zmien('kiedys'); K.interfejs(); K.rzuc(p, 1); K.wczytaj(1).catch(() => {}); K.wczytaj(2).catch(() => {});
  }
  function wroc() { D.czeka = null;                                    // powrót nad dzisiejsze jezioro, skądkolwiek
    Dzwiek.start(); if (S.tryb === 'dom') { if (D.fala) { if (D.na !== 'dom') { D.potem = true; el('#wroc').classList.add('czeka'); } return; } idz('dom'); return; }
    const T = O.tex; for (const k of ['B', 'MB', 'LB']) if (!swoja(T[k])) O.usun(T[k]); O.usun(T.Lat); T.Lat = T.zero; K.zdejmij(); const z = K.zasob.dzis; moje.foto = O.tekstura(z.img, { mip: true }); moje.maska = O.tekstura(z.mas);
    for (const s of ['#tytul', '#napis']) el(s).classList.remove('jest'); S.tryb = 'dom'; D.widok = 'epoka'; D.na = null; D.fala = null; K.interfejs(); Dzwiek.milcz(); idz('dom', O.zObrazu(.56, .72));
  }
  function koniecFali() { D.fala = null; D.widok = D.na; D.na = null; gniazdo('A', D.widok); O.tex.B = D.widok === 'dno' ? moje.foto : O.tex.zero; O.tex.MB = O.tex.zero; if (D.potem) { D.potem = false; el('#wroc').classList.remove('czeka'); idz('dom'); return; }
    if (D.widok === 'dom') { const w = wpis(); if (w && w !== 'kiedys' && TLO[w]) { idz(w, null, true); return; } if (D.klaw && znak[D.skad]) setTimeout(() => znak[D.skad].focus({ preventScroll: true }), 120); }      // „dalej” w trakcie fali; klawiatura wraca na krąg, z którego wyszła
    if (D.widok === 'wyspy' && !D.wyspa && history.state && history.state.wyspa) wybierz(history.state.wyspa); }

  // ---------- jedna klatka ----------
  function klatka(dt) {
    D.t += dt; if (D.wznow && D.t > .3) { const q = D.wznow; D.wznow = null; D.pierwszy = false; idz(q, null, true); } const w = D.na || D.widok, f = D.fala; Dzwiek.tlo(TLO[w] || 'dom'); u.W = [0, 700, 0, 0]; u.W2 = [100, 0, 0, .1]; u.Dia[3] = u.Napis[3] = 0; u.LataSila = 0; u.IleSw = [0, 0];
    u.WodaA = u.WodaB = DZIS.woda; u.IskA = u.IskB = DZIS.isk; u.Cien = [0, 0]; u.MglaA = u.MglaB = [.8, .8, .8, 0]; u.GrA = D.widok === 'nocleg' ? ZMIERZCH : DZIEN; u.GrB = D.na === 'nocleg' ? ZMIERZCH : DZIEN;
    if (f) {
      f.t += dt * (D.potem ? 3 : 1); const R = K.SPOKOJ ? 1e5 : K.promien(f.t), am = mies(1.5, 24, gladko(R, 10, 420)) * (1 + R / 9000); u.W = [f.x, f.y, R, am]; u.W2 = [58 + .17 * R, 1, gladko(f.t, .02, .3), .16]; u.Kraw = DZIS.kraw; u.Sl = DZIS.sl;
      if (K.SPOKOJ) { u.W[3] = 0; u.W2 = [700, 2 + gladko(f.t, 0, 1.6), 0, 0]; } if (K.SPOKOJ ? f.t > 1.65 : R > O.HOR + 62 * O.STOPIEN) koniecFali();
    }
    if (D.widok === 'dno' || D.na === 'dno') poziom(dt); else if (D.okno) okno(dt); else u.Poz = [0, 0, 0, 0];
    { const a = D.widok === 'wyspy' ? 1 : 0, b = D.na === 'wyspy' ? 1 : 0; u.Wy = [a * .92, b * .92]; const c = D.wyspa ? dane.wyspy[D.wyspa - 1] : null; if (c) { const r = c.dl * .72 + 40; if (D.wys[2] < 2) D.wys = [c.x, c.y, r * 2.2]; const m = 1 - Math.exp(-dt * 4); D.wys = [mies(D.wys[0], c.x, m), mies(D.wys[1], c.y, m), mies(D.wys[2], r, m)]; } u.WyS = c ? D.wys : [0, 0, 0]; }
    kadr(dt, w); K.drobiazgi(dt); if (w === 'rejs') rejs(dt); if (w === 'nocleg') swiatla(); if (w === 'dom' || w === 'rejs') zycie();
    if (w === 'dom' && !f && D.pierwszy && moje.glab && D.t > 3.2) { D.pierwszy = false; if (!K.SPOKOJ) otworzOkno(O.zObrazu(.500, .722), true); }
    O.rysuj(); znaki(w); panel(w);
  }
  function kadr(dt, w) {
    const k = KADR[w] || KADR.dom; let cu = k[0], z = k[1]; if (w === 'wyspy' && D.wyspa && D.patrz) { cu = D.patrz; z = 1.12; } if (w === 'rejs' && D.patrz) cu = D.patrz; const m = D.nowy ? 1 : 1 - Math.exp(-dt * (w === 'rejs' ? 1.1 : 1.7)); D.nowy = false; kam.u += (cu - kam.u) * m; kam.zoom += (z - kam.zoom) * m;
    if (!S.ciagnie && S.wroc > 0) S.wroc -= dt; else if (!S.ciagnie && w === 'rejs') S.patrz *= Math.exp(-dt * .8);
    const vw = K.Vw / kam.zoom, vh = K.Vh / kam.zoom, lo = vw / 2 + .012, hi = 1 - lo, wsp = (x, a, b) => a > b ? .5 : Math.min(b, Math.max(a, x)), c0 = wsp(kam.u, lo, hi); if (lo <= hi) S.patrz = Math.min(hi - c0, Math.max(lo - c0, S.patrz)); else S.patrz = 0;
    u.K = [wsp(c0 + S.patrz, lo, hi), wsp(.60, vh / 2, 1 - vh / 2 - .010), vw, vh]; const r = K.SPOKOJ ? 0 : 1; u.O = [O.PG[0] * Math.sin(S.t * .13) * 5 * r, O.PG[1] * Math.sin(S.t * .13) * 5 * r, (1 + Math.sin(S.t * .17 + 1)) * 2 * r];
  }
  // ---------- woda opada ----------
  function poziom(dt) {
    const b = D.na === 'dno', f = D.fala; if (b || D.widok === 'dno') { D.t0 = (D.t0 || 0) + dt; if (!D.reka && !D.na || (b && !D.reka)) D.cel = K.SPOKOJ ? 13 : 13 * gladko(D.t0, .9, 11.5); }
    const przed_ = D.L; D.L += (D.cel - D.L) * (1 - Math.exp(-dt * (D.reka ? 9 : 5))); const v = Math.abs(D.L - przed_) / Math.max(dt, .001); D.mokro += ((v > .06 ? 1 : 0) - D.mokro) * (1 - Math.exp(-dt * (v > .06 ? 4 : .5))); u.Poz = [D.L, b ? 2 : 1, gladko(D.L, 1.5, 6) * .9, D.mokro];
  }
  // okno w wodzie: krąg na chwilę pokazuje dno w dotkniętym miejscu
  function otworzOkno(p, samo) { if (!moje.glab) return; const g = K.glebia(p[0], p[1]); if (D.okno && !samo) { D.okno.dalej = p; D.okno.t = Math.max(D.okno.t, 3.6); return; } gniazdo('B', 'dno'); const o = Math.hypot(p[0], p[1]); D.okno = { x: p[0], y: p[1], t: 0, r: o * .128, g, samo }; K.krag(p[0], p[1], .9); if (!samo) { K.rozprysk(p); Dzwiek.plusk(.8); } }
  function okno() {
    const o = D.okno; o.t += S.dt; const t = o.t; let R = 0; if (t < 1.1) R = o.r * (1 - Math.pow(1 - t / 1.1, 2.6)); else if (t < 3.6) R = o.r + Math.sin((t - 1.1) * 2) * 4; else if (t < 4.7) R = o.r * (1 - gladko(t, 3.6, 4.7)); else { D.okno = null; O.tex.B = O.tex.zero; u.Poz = [0, 0, 0, 0]; if (o.dalej) otworzOkno(o.dalej, true); return; }
    u.W = [o.x, o.y, Math.max(R, .5), K.SPOKOJ ? 0 : 5 * gladko(R, 5, 60)]; u.W2 = [44, 1, gladko(R, 2, 30) * .9, .10]; u.Kraw = DZIS.kraw; u.Sl = DZIS.sl; u.Poz = [30, 2, .9, 0];
  }
  // ---------- rejs: kajak płynie po pętli z przystani ----------
  const POZA = 'Dalej, poza zdjęciem: Wyspa owcza, ujście Łupawy i dwie małe wyspy.';
  function wKadrze(p) { const q = O.wObrazie(p[0], p[1]); return q[0] > .02 && q[0] < .985 && q[1] > 0 && q[1] < .985; }
  function rejs(dt) {
    const P = dane.petla, n = P.length, mk = dane.km / (n - 1);
    if (D.jedzie && !D.fala) {
      if (D.skok) { const s = D.skok; s.t += dt; D.km = mies(s.od, s.do, gladko(s.t, .4, 4.2)); if (s.t > 4.6) { D.km = s.do; D.skok = null; } }
      else { D.km += dt * .26; const i = Math.min(n - 1, D.km / mk | 0); if (!wKadrze(P[i])) { let j = i; while (j < n - 1 && !wKadrze(P[j])) j++; if (j - i > 10) D.skok = { t: 0, od: D.km, do: j * mk + .01 }; } if (D.km >= dane.km) { D.km = dane.km; D.jedzie = false; } }
    }
    const gd = D.km / mk; for (let i = 0; i < n; i++) { const p = P[i], q = O.rzut(p[0], p[1], .3); if (!q || q[0] < -20 || q[0] > O.W + 20 || q[1] > O.H + 20) continue; const krok = q[2] * 12, pop = i <= gd; if (!pop && (i % (krok < 3 * K.dpr ? 5 : krok < 6 * K.dpr ? 3 : 2))) continue; if (pop && krok < 1.6 * K.dpr && i % 3) continue; if (!K.woda(0, p[0], p[1])) continue; const s = Math.max(2.6, Math.min(6.5, q[2] * 5)) * K.dpr; O.duszek('iskra', q[0], q[1], s, s * .8, { a: pop ? .8 : .42, kol: pop ? [1, .93, .78] : [1, 1, 1], dod: pop }); }
    const gdzie_ = g => { const i = Math.min(n - 2, Math.max(0, g | 0)), f = Math.min(1, Math.max(0, g - i)); return [mies(P[i][0], P[i + 1][0], f), mies(P[i][1], P[i + 1][1], f)]; }, [x, y] = gdzie_(gd), uv = O.wObrazie(x, y);
    if (D.skok) D.patrz = D.skok.t > 1.6 ? .90 : D.patrz; else if (wKadrze([x, y])) D.patrz = Math.min(.96, Math.max(.05, uv[0]));
    const q = O.rzut(x, y, .4);
    if (!D.skok && q && wKadrze([x, y]) && K.woda(0, x, y)) {
      const a = gdzie_(Math.max(0, gd - 2.5)), b = gdzie_(Math.min(n - 1, gd + 2.5)), qa = O.rzut(a[0], a[1], .4), qb = O.rzut(b[0], b[1], .4), kier = qa && qb ? Math.atan2(qb[1] - qa[1], qb[0] - qa[0]) : 0; if (D.kier === undefined || D.km < .02) D.kier = kier; D.kier += Math.atan2(Math.sin(kier - D.kier), Math.cos(kier - D.kier)) * (1 - Math.exp(-dt * 3));
      const lewo = Math.cos(D.kier) < 0, obr = lewo ? D.kier - Math.PI : D.kier, s = Math.min(74, Math.max(40, q[2] * 34)) * K.dpr, sk = 1 - .32 * Math.abs(Math.sin(D.kier)), c = Math.cos(D.kier), d = Math.sin(D.kier);
      for (let i = 1; i < 6; i++) O.duszek('blask', q[0] - c * s * (.30 + i * .19), q[1] - d * s * sk * (.30 + i * .19), s * (.34 + i * .06), s * (.13 + i * .025), { dod: true, a: .30 * (1 - i / 7), kol: [1, .97, .9], obr });
      O.duszek('kajak' + (Math.sin(S.t * 3.4) > 0 ? 0 : 1), q[0], q[1] + Math.sin(S.t * 1.3) * .6 * K.dpr, s * sk, s * .40, { obr, lustro: lewo }); if (D.jedzie && Math.floor(S.t / 1.3) !== Math.floor((S.t - dt) / 1.3)) K.krag(x, y, .3);
    }
    let st = -1; dane.przystanki.forEach((z, j) => { if (gd >= z.i - 16 && gd <= z.i + 26 && wKadrze(P[z.i])) st = j; }); D.stop = st;
  }
  // ---------- nocleg: zmierzch, światła w oknach ----------
  const OKNA = [[.119, .686], [.150, .692], [.106, .645], [.181, .642], [.164, .619], [.223, .748], [.263, .709], [.286, .685], [.228, .771], [.216, .778], [.178, .688], [.313, .642], [.350, .621], [.369, .640], [.047, .833], [.024, .835], [.088, .934], [.094, .708], [.294, .662], [.247, .658], [.300, .640]];
  function swiatla() {
    const j = D.fala ? gladko(D.fala.t, 1.2, 2.6) : 1, nieb = D.fala ? gladko(D.fala.t, 3.9, 5) : 1, hz = O.obrazNaEkran(.5, .350)[1]; O.duszek('blask', O.W * .62, hz, O.W * 2.3, O.H * .20, { dod: true, a: .20 * nieb, kol: [1, .46, .30] });
    for (let i = 0; i < 26; i++) { const g = Math.pow(los(i + 9), .8) * .25, q = O.obrazNaEkran(los(i + 3), .015 + g), s = mies(2.2, 4.2, Math.pow(los(i + 60), 3)) * K.dpr; O.duszek('iskra', q[0], q[1], s, s, { a: nieb * mies(.75, .15, g / .25) * (.75 + .25 * Math.sin(S.t * 1.9 + i * 5)), kol: [.92, .95, 1] }); }
 OKNA.forEach((o, i) => { const q = O.obrazNaEkran(o[0], o[1]), a = j * gladko(D.t2 || 9, .2 * i, .2 * i + .5) * (.86 + .14 * Math.sin(S.t * 1.3 + i * 2)), s = mies(11, 19, los(i)) * K.dpr; O.duszek('blask', q[0], q[1], s * 1.9, s * 1.5, { dod: true, a: .5 * a, kol: [1, .66, .30] }); O.duszek('iskra', q[0], q[1], s * .42, s * .36, { a, kol: [1, .86, .58] }); });
    // ognisko na polanie i latarnia na pomoście; bosmanka zostaje ciemna, bo się w niej nie nocuje
    const p = O.obrazNaEkran(.3560, .7850), m = .86 + .14 * Math.sin(S.t * 9.1) * Math.sin(S.t * 5.3 + 1), s = 40 * K.dpr; O.duszek('blask', p[0], p[1], s * 3.1, s * 2.3, { dod: true, a: .52 * j * m, kol: [1, .52, .18] }); O.duszek('blask', p[0], p[1] + s * .1, s * .62, s * .46, { dod: true, a: .95 * j * m, kol: [1, .84, .50] }); const l = O.obrazNaEkran(.4487, .8030); O.duszek('blask', l[0], l[1], s * 1.5, s * 1.2, { dod: true, a: .55 * j, kol: [1, .74, .40] }); O.duszek('iskra', l[0], l[1], s * .26, s * .26, { a: j, kol: [1, .93, .74] });
    for (let i = 0; i < 9; i++) { const q = O.obrazNaEkran(.4500 + (los(i) - .5) * .008 + Math.sin(S.t * 1.7 + i) * .0012, .8235 + i * .0088); O.duszek('smuga', q[0], q[1], (26 - i * 1.6) * K.dpr, 3.2 * K.dpr, { dod: true, a: .40 * j * (1 - i / 11) * (.7 + .3 * Math.sin(S.t * 2.3 + i * 1.9)), kol: [1, .70, .36] }); }
  }
  // kilka kormoranów krąży nad wyspą: strona ma żyć także wtedy, gdy nikt niczego nie dotyka
  function zycie() { if (K.SPOKOJ) return; const c = dane.wyspy[3]; for (let i = 0; i < 9; i++) { const r = mies(120, 420, los(i)), f = S.t * mies(.10, .19, los(i + 50)) * (los(i + 9) > .5 ? 1 : -1) + los(i + 80) * 6.28, x = c.x - 180 + Math.cos(f) * r, y = c.y + 60 + Math.sin(f) * r, h = mies(28, 95, los(i + 20)), m = Math.sin(S.t * mies(7, 9.5, los(i + 3)) + i * 1.7), p = O.rzut(x, y, h), q = O.rzut(x - Math.sin(f), y + Math.cos(f), h); if (!p || !q) continue; const wl = (q[0] - p[0]) * (los(i + 9) > .5 ? 1 : -1); O.duszekS('ptak' + (m > .35 ? 0 : m > -.35 ? 1 : 2), x, y, h, 9.5, 7.2, { min: 7.5 * K.dpr, lustro: wl > 0, a: .85 }); } }

  // ---------- dotyk ----------
  function dotyk(p) {
    if (!p || Math.hypot(p[0], p[1]) > 6000) return; const w = K.woda(0, p[0], p[1]);
    if (D.widok === 'wyspy' && !D.fala) { const b = dane.wyspy.map(q => [Math.hypot(q.x - p[0], q.y - p[1]) - q.dl * .5, q.nr]).sort((a, c) => a[0] - c[0])[0]; if (b[0] < 110) { wybierz(b[1]); return; } }
    if (D.widok === 'dom' && !D.fala && w) { otworzOkno(p); return; } if (w) { K.krag(p[0], p[1], .8); Dzwiek.plusk(.4); }
  }
  function ciagnij(d, p, prog) {                       // w widoku dna ruch w pionie spuszcza wodę, w poziomie rozgląda się
    if (D.widok !== 'dno' && D.na !== 'dno') return false; const dx = p[0] - d.x, dy = p[1] - d.y; if (!d.kier) { if (Math.hypot(dx, dy) < prog) return true; d.kier = Math.abs(dy) > Math.abs(dx) ? 'pion' : 'poziom'; d.L = D.cel = D.L; } if (d.kier === 'poziom') return false;
    ustaw(d.L + (dy / O.H) * 40); return true;
  }
  function klawisz(e) { const w = D.na || D.widok; if (w === 'dno' && /^Arrow(Up|Down)$/.test(e.key)) { ustaw(D.cel + (e.key === 'ArrowDown' ? 1 : -1)); e.preventDefault(); } else if (/^Arrow(Left|Right)$/.test(e.key)) S.patrz += e.key === 'ArrowRight' ? .03 : -.03; else if (e.key === 'Escape' && w !== 'dom') { D.klaw = true; cofnij(); } }
  function ustaw(l) { D.reka = true; D.cel = Math.min(32, Math.max(0, l)); }
  function wybierz(nr) { const c = dane.wyspy[nr - 1]; D.wyspa = nr; const q = O.wObrazie(c.x, c.y), jest = q[0] < .99 && q[1] < .97; D.patrz = jest ? q[0] : null; if (!jest) D.wys = [c.x, c.y, 3]; S.patrz = 0; if (wpis() === 'wyspy') try { history.replaceState({ okno: 'wyspy', wyspa: nr }, ''); } catch (_) {} if (jest) K.krag(c.x, c.y, .7); Dzwiek.plusk(.35); karta(); }

  // ---------- napisy i przyciski ----------
  const znak = {}, wysp = {}; let ostFakt = '', ostM = '';
  const przycisk = (kl, t, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = kl; const s = document.createElement('span'); s.textContent = t; b.append(document.createElement('i'), document.createElement('i'), s); b.addEventListener('click', f); return b; };
  function buduj() {
    const n = el('#znaki'); ZNAKI.forEach(z => { const b = znak[z[0]] = przycisk('znak z-' + z[0], z[1], e => { D.klaw = e.detail === 0; Dzwiek.start(); idz(z[0]); }); n.append(b); });
    const w = el('#nazwy-wysp'); dane.wyspy.forEach(q => { const uv = O.wObrazie(q.x, q.y); if (uv[0] > .995 || uv[1] > .97) return; if (q.nr === 2) return; const b = wysp[q.nr] = przycisk('wyspa', q.nr === 1 ? '1, 2 Pierwsza i Druga' : q.nr + ' ' + q.n.replace(' wyspa', ''), () => { Dzwiek.start(); wybierz(q.nr); }); w.append(b); });
    // mapka całego jeziora: numery w miejscach wysp (1 i 2 oraz 6 i 8 lekko rozsunięte, żeby się nie zakrywały), dotyk wybiera najbliższą
    const PRZES = { 1: [-90, -60], 2: [70, 90], 4: [30, 50], 5: [-50, -20], 6: [20, -50], 8: [50, 40] }, svg = el('#mapka svg'), num = el('#numery'), NS = 'http://www.w3.org/2000/svg', gdzie = q => [q.x + (PRZES[q.nr] || [0, 0])[0], -(q.y + (PRZES[q.nr] || [0, 0])[1])];
    dane.wyspy.forEach(q => { const g = document.createElementNS(NS, 'g'), k = document.createElementNS(NS, 'circle'), t = document.createElementNS(NS, 'text'), [x, y] = gdzie(q); g.dataset.nr = q.nr; k.setAttribute('cx', x); k.setAttribute('cy', y); k.setAttribute('r', 195); t.setAttribute('x', x); t.setAttribute('y', y + 80); t.textContent = q.nr; g.append(k, t); num.append(g); });
    svg.addEventListener('click', e => { const m = svg.getScreenCTM().inverse(), x = e.clientX * m.a + m.e, y = e.clientY * m.d + m.f, b = dane.wyspy.map(q => { const p = gdzie(q); return [Math.hypot(p[0] - x, p[1] - y), q.nr]; }).sort((a, c) => a[0] - c[0])[0]; if (b[0] < 900) { Dzwiek.start(); wybierz(b[1]); } });
    const poza = el('#poza'); dane.wyspy.forEach(q => { const b = document.createElement('button'); b.type = 'button'; b.textContent = q.nr + ' ' + q.n.replace(' wyspa', '').replace('Wyspa ', '').replace(/^./, c => c.toUpperCase()); b.dataset.nr = q.nr; b.addEventListener('click', () => { Dzwiek.start(); wybierz(q.nr); }); poza.append(b); });
    el('#wroc').addEventListener('click', cofnij); el('#do-jeziora').addEventListener('click', cofnij);
    const p = el('#poziom'), zp = e => { const r = p.getBoundingClientRect(); ustaw((e.clientY - r.top - 14) / (r.height - 28) * 32); }; p.addEventListener('pointerdown', e => { p.setPointerCapture(e.pointerId); zp(e); }); p.addEventListener('pointermove', e => { if (p.hasPointerCapture(e.pointerId)) zp(e); }); p.addEventListener('click', () => Dzwiek.start());
    p.addEventListener('keydown', e => { const k = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[e.key]; if (k) { ustaw(D.cel + k); e.preventDefault(); e.stopPropagation(); } });
    el('#plyn').addEventListener('click', () => { Dzwiek.start(); if (D.km >= dane.km) D.km = 0; D.jedzie = !D.jedzie; });
  }
  function zmien(id, od) {                             // co widać na ekranie w danym widoku
    body.dataset.widok = id; D.patrz = null; S.patrz = 0; D.t2 = 0; D.nowy = !!od; if (id === 'wyspy') karta(); ostFakt = ostM = '';
  }
  // okienka: skąd to wiemy (dla każdego widoku co innego) i odnośniki do obecnych części strony
  const SKAD = {
    dom: ['Zdjęcie zrobił nasz dron w październiku. Niebo ponad zdjęciem jest dorysowane, żeby obraz wypełnił ekran telefonu.', 'Krąg po dotknięciu wody pokazuje dno w tym miejscu, a liczba to głębokość z dawnych planów poprawionych echosondą, z dokładnością do 1–2 m. Nie służy do nawigacji.'],
    dno: ['Dno to dawne plany batymetryczne poprawione pomiarem echosondą, dokładność rzędu 1–2 m. Głębokość jest na obrazie powiększona pięć razy, inaczej nie byłoby widać kształtu dna.', 'Kolor dna, rośliny, kamienie i pnie dorysowaliśmy. Hektary przy każdym poziomie policzył komputer z tego samego modelu. Linie są co 5 m.', 'Pod mostem jest tylko ok. 30–40 cm wody (nasz pomiar), dlatego przesmyk wysycha pierwszy.'],
    wyspy: ['Zdjęcia wysp zrobił nasz dron. Mapa z 1837 roku podpisuje sześć wysp, a nazwy to nasz odczyt pisma. Późniejsze mapy już wysp nie podpisują.', 'Prosimy: nie wysiadamy na wyspy.'],
    rejs: ['To pętla z rejsu po mapie: z przystani w Łupawsku obok wszystkich ośmiu wysp i z powrotem, ok. 12 km. Odcinek poza zdjęciem kajak przeskakuje.'],
    nocleg: ['To samo zdjęcie z drona. Zmierzch, gwiazdy i światła dorysował komputer.']
  };
  const skad = (c, akapit) => { (SKAD[D.widok] || SKAD.dom).forEach(t => akapit(c, t)); akapit(c, 'Zdjęcia, plan dna i pomiary: ekajaki.pl. Wodę i ptaki nagraliśmy sami.', 'male'); };
  const wiecej = c => { const l = el('#lista-wiecej').cloneNode(true); l.removeAttribute('id'); l.hidden = false; c.append(l); };      // lista stoi w stronie, żeby widziały ją też wyszukiwarki
  function karta() { const c = D.wyspa ? dane.wyspy[D.wyspa - 1] : null, k = el('#karta'); k.classList.toggle('jest', !!c); el('#zacheta').hidden = !!c; for (const g of document.querySelectorAll('#numery g')) { const ta = +g.dataset.nr === D.wyspa; g.classList.toggle('ta', ta); if (ta && g.nextSibling) { g.parentNode.append(g); } } for (const b of document.querySelectorAll('#poza button')) { const ta = +b.dataset.nr === D.wyspa; b.setAttribute('aria-pressed', ta); if (ta) { const r = b.parentElement; r.scrollTo({ left: b.offsetLeft - r.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: K.SPOKOJ ? 'auto' : 'smooth' }); } } if (!c) return; const i = el('#karta img'); i.src = K.plik(`zdjecia/w${c.nr}.webp`); i.alt = `${c.n} z drona`; el('#karta h3').textContent = c.n; const wi = el('#karta a'); wi.href = wi.href.replace(/#.*$/, '#wyspy/' + c.nr); el('#karta .opis').textContent = c.t; el('#karta .dawna').textContent = c.dawna ? `Na mapie z 1837 roku: ${c.dawna}` : ''; }
  function ustawZnak(b, uu, vv, jest) { const p = O.obrazNaEkran(uu, vv), d = K.dpr, w = K.W / d, pw = b.offsetWidth / 2 + 6, x0 = p[0] / d, x = Math.min(w - pw, Math.max(pw, x0)); b.style.transform = `translate(-50%,-22px) translate(${x.toFixed(1)}px,${(p[1] / d).toFixed(1)}px)`; const w2 = jest && x0 > -30 && x0 < w + 30; b.classList.toggle('jest', w2); b.tabIndex = w2 ? 0 : -1; }
  function znaki(w) {
    const dom = w === 'dom' && !D.fala; ZNAKI.forEach(z => { const q = gdzie(z); ustawZnak(znak[z[0]], q[0], q[1], dom && !(D.bezDna && z[0] === 'dno')); }); for (const nr in wysp) { const q = dane.wyspy[nr - 1], uv = O.wObrazie(q.x, q.y); ustawZnak(wysp[nr], uv[0], uv[1] - ({ 1: .012, 3: .030, 4: .046, 5: .040 }[nr] || .03), w === 'wyspy' && (!D.fala || D.fala.t > 1.6)); wysp[nr].setAttribute('aria-pressed', +nr === D.wyspa || (+nr === 1 && D.wyspa === 2)); }
    const g = el('#glebokosc'), o = D.okno; if (o && o.t > .5 && o.t < 3.8 && w === 'dom') { const p = O.rzut(o.x, o.y, 0); if (p) { g.textContent = o.g > .8 ? `${Math.round(o.g)} m do dna` : 'płytko'; g.style.opacity = 1; g.style.transform = `translate(-50%,-50%) translate(${Math.min(K.W / K.dpr - 70, Math.max(70, p[0] / K.dpr))}px,${p[1] / K.dpr}px)`; } } else g.style.opacity = 0;
  }
  function panel(w) {
    D.t2 = (D.t2 || 0) + S.dt;
    if (w === 'dno') {
      const l = D.L, m = (l < .05 ? '0' : '−' + (l < .95 ? liczba(l, 1) : liczba(l))) + ' m', ha = hektary(l < .95 ? l : Math.round(l)); if (m !== ostM) { ostM = m; el('#metry').textContent = m; el('#hektary').textContent = l < .05 ? '575 ha tafli' : `tafla: ${ha < 10 ? liczba(ha, 1) : liczba(ha)} z 575 ha`; const p = el('#poziom'); p.setAttribute('aria-valuenow', Math.round(l)); p.setAttribute('aria-valuetext', `woda niżej o ${Math.round(l)} m`); }
      el('#poziom').style.setProperty('--l', (l / 32).toFixed(4)); let f = FAKTY[0][1]; for (const q of FAKTY) if (l >= q[0]) f = q[1]; if (!D.reka && !D.na && l > 12.6) f = 'Teraz ty. Przesuń w górę albo w dół.'; if (f !== ostFakt) { ostFakt = f; const n = el('#fakt'); n.classList.remove('jest'); n.textContent = f; void n.offsetWidth; n.classList.add('jest'); }
    }
    if (w === 'rejs') { const t = D.skok ? POZA : D.stop < 0 ? '' : dane.przystanki[D.stop].t, m = `${liczba(D.km, 1)} km z ${liczba(dane.km, 1)}`; if (m !== ostM) { ostM = m; el('#km').textContent = m; } if (t !== ostFakt) { ostFakt = t; const n = el('#przystanek'); n.classList.remove('jest'); n.textContent = t; void n.offsetWidth; n.classList.add('jest'); } el('#plyn').textContent = D.jedzie ? 'Zatrzymaj' : D.km >= dane.km ? 'Jeszcze raz' : 'Płyń dalej'; }
  }
  return { start, wczytajDno, skad, wiecej, cofnij, klatka, dotyk, ciagnij, klawisz, odtworz, idz, wroc, wybierz, ustaw, D, moje };
})();
