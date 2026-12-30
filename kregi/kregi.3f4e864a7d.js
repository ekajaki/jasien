/* Kręgi: przebieg podróży. Kamień wpada do wody, krąg idzie przez jezioro i las, a za nim jest inny czas. */
'use strict';
const Kregi = (() => {
  const O = Obraz, u = O.u, L = Sceny.LISTA, { gl: gladko, mies, los } = Sceny, el = s => document.querySelector(s);
  const PYT = new URLSearchParams(location.search), TEST = PYT.has('test'), SPOKOJ = matchMedia('(prefers-reduced-motion: reduce)').matches && !PYT.has('ruch');
  const WEJSCIE = 3.3, N = L.length, ILE_SLOI = N - 2;
  const S = { zlec: 0, skok: false, tryb: 'laduje', a: 0, b: -1, ta: 0, tb: 0, pauza: false, glos: true, t: 0, dt: 0, zdanie: -1, patrz: 0, fala: null, spada: null, lot: null, kregi: [], krople: [], pierwszy: null, podglad: null, fin: null, dno: null, przes: null, diament: null, czekaKamien: false };
  const kam = { u: .47, zoom: 1, przod: 0, bok: 0, gora: 0, v: 0 }; let dpr = 1, skala = 1, W = 1, H = 1, Vw = .33, Vh = .96, plotno, duze = true, slojW = 1024, czasyGlosu = {};
  const zasob = {};                                   // id -> { obietnica, img, maska, sw, lata }

  // ---------- wczytywanie ----------
  const PLIKI = window.KREGI_PLIKI || {}, plik = n => PLIKI[n] || n, STRONA = window.KREGI_STRONA || '';      // w wydaniu: nazwy z haszem i adres strony jeziora
  const bitmapa = async sc => { let r = await fetch(plik(sc)).catch(() => null); if (!(r && r.ok) && /^obrazy\/[a-z]+\.webp$/.test(sc)) r = await fetch(plik(sc.replace('.webp', '-m.webp'))).catch(() => null);      /* bez zasięgu: mniejszy obraz z pamięci */ if (!(r && r.ok)) throw new Error(sc + ' ' + (r && r.status)); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
  const mala = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  let info = {};
  function wczytaj(i) {
    const e = L[i], k = e.id; if (zasob[k]) return zasob[k].obietnica; const z = zasob[k] = {};
    z.obietnica = (async () => {
      const inf = info[k] || {}, [img, mas, sw, lata] = await Promise.all([bitmapa(`obrazy/${k}${duze ? '' : '-m'}.webp`), bitmapa(`obrazy/${k}-woda.png`), inf.sw ? bitmapa(`obrazy/${k}-swiatla.webp`) : null, inf.lata_okno ? bitmapa(`obrazy/${k}-lata.webp`) : null]);
      Object.assign(z, { img, mas, sw, lata, okno: inf.lata_okno });
      const c = mala(mas.width, mas.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(mas, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; z.maska = new Uint8Array(c.width * c.height); for (let j = 0; j < z.maska.length; j++) z.maska[j] = d[j * 4]; z.mw = c.width; z.mh = c.height;
      const nr = L.findIndex(q => q.id === k) - 1; if (nr >= 0) { const m = mala(slojW, slojW * .75), mg = m.getContext('2d'); mg.imageSmoothingQuality = 'high'; mg.drawImage(img, 0, 0, m.width, m.height); if (sw) { mg.globalCompositeOperation = 'lighter'; mg.drawImage(sw, 0, 0, m.width, m.height); } z.maly = m; O.sloj(nr, m); }
      return z;
    })();
    z.obietnica.catch(() => { delete zasob[k]; }); return z.obietnica;
  }
  function naKarte(k, strona) {                       // tekstury epoki do gniazda A albo B
    const z = zasob[k], T = O.tex, s = strona; if (!z || !z.img) return false;
    O.usun(T[s]); O.usun(T['M' + s]); O.usun(T['L' + s]); T[s] = O.tekstura(z.img, { mip: true }); T['M' + s] = O.tekstura(z.mas); T['L' + s] = z.sw ? O.tekstura(z.sw) : T.zero; return true;
  }
  function przepnij() { const T = O.tex; O.usun(T.A); O.usun(T.MA); O.usun(T.LA); O.usun(T.Lat); T.Lat = T.zero; T.A = T.B; T.MA = T.MB; T.LA = T.LB; T.B = T.MB = T.LB = T.zero; const z = zasob[L[S.a].id]; if (z.lata) { T.Lat = O.tekstura(z.lata); u.Lata = z.okno.slice(); } }

  // ---------- pomocnicze ----------
  const woda = (i, x, y) => { const z = zasob[L[i].id]; if (!z || !z.maska) return false; const q = O.wObrazie(x, y), a = Math.floor(q[0] * z.mw), b = Math.floor(q[1] * z.mh); return a >= 0 && b >= 0 && a < z.mw && b < z.mh && z.maska[b * z.mw + a] > 150; };
  function doWody(p) { if (!p || Math.hypot(p[0], p[1]) > 3600) p = O.zObrazu(.66, .60); if (woda(S.a, p[0], p[1])) return p; const c = O.zObrazu(.58, .74); for (let i = 1; i <= 40; i++) { const x = mies(p[0], c[0], i / 40), y = mies(p[1], c[1], i / 40); if (woda(S.a, x, y)) { const m = Math.min(1, i / 40 + .05); return [mies(p[0], c[0], m), mies(p[1], c[1], m)]; } } return c; }
  function glebia(x, y) { if (!S.dno) return 8; const a = Math.floor((x - 24.7) / 5), b = 511 - Math.floor((y - 42.5) / 5); return a < 0 || b < 0 || a > 511 || b > 511 ? 0 : S.dno[b * 512 + a] / 10; }
  const krag = (x, y, sila) => { S.kregi.push({ x, y, t: 0, sila }); if (S.kregi.length > 5) S.kregi.shift(); };
  const dlugosc = (id, j, t) => (czasyGlosu[id] && czasyGlosu[id][j]) || Math.max(1.1, t.split(/\s+/).length / 2.25);
  function plan(e, wej = WEJSCIE) { let t = wej; const od = [], dl = []; e.lektorka.forEach((z, j) => { od.push(t); dl.push(dlugosc(e.klucz || e.id, j, z.t)); t += dl[j] + z.p; }); return { od, dl, koniec: t }; }
  const plany = L.map((e, i) => { e.klucz = i === N - 1 ? 'dzis2' : e.id; return null; });
  const planuj = i => plany[i] || (plany[i] = plan(L[i]));
  function kontekst(i) { const p = planuj(i), b = S.fala && S.b >= 0; return { dt: S.dt, dpr, moc: S.podglad ? 0 : 1, od: j => p.od[Math.min(j, p.od.length - 1)] ?? 99, krag, glebia, ekran: (px, py) => { if (!b) return true; const n = i === S.b, q = O.naTafle(px, py), za = q ? Math.hypot(q[0] - S.fala.x, q[1] - S.fala.y) < u.W[2] : u.W[2] > O.HOR + 20 * O.STOPIEN; return n ? za : !za; }, widac: b ? (i === S.b && S.fala.nowa ? (x, y) => Math.hypot(x - S.fala.x, y - S.fala.y) < u.W[2] : (x, y) => Math.hypot(x - S.fala.x, y - S.fala.y) >= u.W[2]) : () => true }; }

  // ---------- fala ----------
  const promien = t => 40 * t + 120 * t * t + 46 * Math.pow(t, 4);          // horyzont po 4 s, potem niebo
  function uderz(p, nastepna, co) {
    krag(p[0], p[1], 1); rozprysk(p); Dzwiek.plusk(1, co);
    if (nastepna < 0) return; S.b = nastepna; S.tb = 0; S.fala = { x: p[0], y: p[1], t: 0, nowa: true, czeka: false };
    if (!naKarte(L[nastepna].id, 'B')) {               // słaby zasięg: trzy próby, potem fala gaśnie i podróż próbuje dalej sama
      const f = S.fala; f.czeka = true; f.ile = 0;
      const proba = nr => wczytaj(nastepna).then(() => { if (S.fala !== f) return; blad(false); naKarte(L[nastepna].id, 'B'); f.czeka = false; f.t = 0; }).catch(() => { if (S.fala !== f) return; blad(); if (nr < 3) setTimeout(() => { if (S.fala === f) proba(nr + 1); }, 2500); else { S.b = -1; S.fala = null; S.ponow = S.t + 3; } }); proba(1);
    }
    Dzwiek.fala(L[nastepna].klucz); Dzwiek.glosy(L[nastepna].klucz, L[nastepna].lektorka.filter(q => !q.niemy).length); planuj(nastepna);
  }
  function koniecFali() {
    S.a = S.b; S.ta = S.tb; S.b = -1; S.fala = null; przepnij(); for (let i = 1; i <= 2; i++) if (S.a + i < N) wczytaj(S.a + i).catch(() => {});
  }
  function rozprysk(p) { const q = O.rzut(p[0], p[1], 0); if (!q) return; const m = Math.max(.7, Math.min(2.2, q[2])) * (dpr / 1.6 + .4); for (let i = 0; i < 34; i++) { const a = los(i + S.t) * 6.28, v = mies(20, 150, los(i * 3 + S.t)) * m; S.krople.push({ x: q[0], y: q[1], vx: Math.cos(a) * v * .55, vy: -mies(110, 330, los(i * 7 + S.t)) * m, t: 0, r: mies(2, 5.2, los(i * 5 + S.t)) * dpr * .9, y0: q[1] + Math.sin(a) * v * .10 }); } S.blysk = { x: q[0], y: q[1], t: 0, m }; }

  // ---------- kamień i to, co wpada samo ----------
  function rzuc(p, nastepna) { const q = O.rzut(p[0], p[1], 0); S.lot = { p, n: nastepna, t: 0, d: SPOKOJ ? .35 : .92, x0: W * (.5 + (q[0] / W - .5) * .2), y0: H * 1.06 }; Dzwiek.rzut(); }
  function spadnij(e, nastepna) { const c = e.przyczyna, p = c && c.gdzie ? c.gdzie() : O.zObrazu(.56, .74); if (!c || !c.co) { uderz(p, nastepna); return; } S.spada = { p, n: nastepna, t: 0, d: 1.05, ...c }; Dzwiek.spada(c.co); }

  // ---------- kadr ----------
  function uklad() {
    const cw = plotno.clientWidth, ch = plotno.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2) * skala; O.rozmiar(Math.max(2, Math.round(cw * dpr)), Math.max(2, Math.round(ch * dpr))); W = O.W; H = O.H; const a = W / H; Vh = .965; Vw = Vh * .75 * a; if (Vw > .93) { Vw = .93; Vh = Vw / (.75 * a); }
  }
  function kadruj(dt, od = false) {
    const nowa = S.b >= 0 && S.fala && S.fala.t > 1.0, i = nowa ? S.b : S.a, e = L[i], t = S.tryb === 'start' ? 0 : nowa ? S.tb : S.ta, p = planuj(i), kl = e.kadr(p.od, p.koniec);
    let j = 0; while (j < kl.length - 1 && t > kl[j + 1][0]) j++; const A = kl[j], B = kl[Math.min(j + 1, kl.length - 1)], f = B === A ? 0 : gladko(t, A[0], B[0]);
    let cel = { u: mies(A[1], B[1], f), zoom: mies(A[2], B[2], f), przod: (e.przod || 8) * gladko(t, 1, p.koniec + 1) }; if (S.spada) cel.u = mies(cel.u, O.wObrazie(S.spada.p[0], S.spada.p[1])[0], .65); if (S.fin || S.tryb === 'koniec') cel = { u: .56, zoom: 1, przod: 0 };
    { const v = Vw / cel.zoom / 2 + .012; cel.u = v > .5 ? .5 : Math.min(1 - v, Math.max(v, cel.u)); } if (SPOKOJ) cel.przod = 0; const w = od ? 1 : 1 - Math.exp(-dt * (S.fin || S.tryb === 'koniec' ? 1.1 : mies(1.3, 6, gladko(t, 2.4, 4.4)))); for (const n of ['u', 'zoom', 'przod']) kam[n] += (cel[n] - kam[n]) * w;
    if (!S.ciagnie && S.wroc > 0) { S.wroc -= dt; } else if (!S.ciagnie) S.patrz *= Math.exp(-dt * .5);
    const vw = Vw / kam.zoom, vh = Vh / kam.zoom, wsp = (x, p, q) => p > q ? .5 : Math.min(q, Math.max(p, x)), lo = vw / 2 + .012, hi = 1 - lo;
    S.patrz = Math.min(hi - Math.min(hi, kam.u), Math.max(lo - Math.max(lo, kam.u), S.patrz)); const cu = wsp(kam.u + S.patrz, lo, hi), cv = wsp(.60, vh / 2, 1 - vh / 2 - .010);
    u.K = [cu, cv, vw, vh]; const kol = SPOKOJ ? 0 : 1, bok = Math.sin(S.t * .13) * 7 * kol, gora = (1 + Math.sin(S.t * .17 + 1)) * 2.5 * kol; const P = O.PG, F = O.FG; u.O = [P[0] * bok + F[0] * kam.przod, P[1] * bok + F[1] * kam.przod, gora];
  }

  // ---------- jedna klatka ----------
  function stanEpoki(i, t, s) {                        // światła, mgła i woda jednej epoki do gniazda A/B
    const e = L[i], w = kontekst(i); u['Woda' + s] = e.woda; u['Isk' + s] = e.isk; u.Cien[s === 'A' ? 0 : 1] = e.cien; const sw = u['Sw' + s]; sw.fill(0); let n = 0;
    if (e.sw && zasob[e.id] && zasob[e.id].sw) { const j = e.swiatla(w, t); n = e.sw.length; e.sw.forEach((q, k) => { sw.set([q[0], q[1], q[2], j[k]], k * 4); }); }
    u.IleSw[s === 'A' ? 0 : 1] = n; const m = e.mgla || [.8, .8, .8, 0]; u['Mgla' + s] = [m[0], m[1], m[2], e.mglaSila ? e.mglaSila(w, t) : 0];
    if (e.rysuj) e.rysuj(w, t); return w;
  }
  function klatka(dt) {
    S.dt = dt; S.t += dt; u.T = S.t; const st = !S.pauza; if (S.tryb === 'dom') { Dom.klatka(st ? dt : 0); return; }
    if (st) { S.ta += dt; if (S.b >= 0 && !(S.fala && S.fala.czeka)) S.tb += dt; }
    // fala
    u.W = [0, 700, 0, 0]; u.W2 = [100, 0, 0, .1];
    if (S.fala) {
      const f = S.fala; if (st) f.t += dt; if (f.czeka) { f.t = Math.min(f.t, .5); if ((f.ile += dt) > 7) { f.ile = -1e6; blad(); } if (Math.floor(S.t / .9) !== Math.floor((S.t - dt) / .9)) krag(f.x, f.y, .5); }
      const R = SPOKOJ ? 1e5 : promien(f.t); const am = SPOKOJ ? 0 : mies(1.5, 24, gladko(R, 10, 420)) * (1 + R / 9000), lam = 58 + .17 * R; u.W = [f.x, f.y, R, am]; u.W2 = [lam, 1, gladko(f.t, .02, .3), .16]; if (SPOKOJ) { u.W[3] = 0; u.W2 = [700, 2 + gladko(f.t, 0, 1.9), 0, 0]; } const e = f.koncowa ? L[N - 1] : L[S.b]; u.Kraw = e.kraw; u.Sl = e.sl;
      if (SPOKOJ ? f.t > 1.95 : R > (f.koncowa ? O.HOR * 1.1 : O.HOR + 62 * O.STOPIEN)) { if (f.koncowa) poFinale(); else koniecFali(); }
    } else if (S.podglad) podglad(dt);
    kadruj(dt);
    // co się dzieje w scenach
    u.Dia[3] = 0; u.Napis[3] = 0; u.LataSila = 0; const wa = S.tryb === 'start' || S.tryb === 'laduje' ? stanEpoki(0, 0, 'A') : stanEpoki(S.a, S.ta, 'A'); if (S.b >= 0) stanEpoki(S.b, S.tb, 'B'); else if (S.fala) for (const n of ['Woda', 'Isk', 'Mgla']) u[n + 'B'] = u[n + 'A']; else if (S.podglad) stanEpoki(1, S.podglad.t, 'B');
    if (S.tryb !== 'start') { const e = L[S.a]; if (e.lata && O.tex.Lat !== O.tex.zero) u.LataSila = e.lata(wa, S.ta); }
    napisy(wa); diament(wa, dt);
    drobiazgi(dt);
    if (S.fin) final(dt);
    O.rysuj(); tekst(dt); if (st) dalej();
  }
  function drobiazgi(dt) {                             // kręgi, krople, kamień w locie i to, co wpada samo
    u.Drob.fill(0); S.kregi = S.kregi.filter(k => (k.t += dt) < 11); S.kregi.forEach((k, i) => u.Drob.set([k.x, k.y, k.t, k.sila], i * 4));
    if (S.blysk) { const b = S.blysk; b.t += dt; if (b.t < .5) O.duszek('blask', b.x, b.y - 6 * b.m, 120 * b.m * (.5 + b.t), 60 * b.m * (.6 + b.t), { a: (1 - b.t / .5) * .55, dod: true }); else S.blysk = null; }
    S.krople = S.krople.filter(k => { k.t += dt; k.vy += 620 * dpr * dt; k.x += k.vx * dt; k.y += k.vy * dt; if (k.vy > 0 && k.y > k.y0) return false; O.duszek('iskra', k.x, k.y, k.r * 1.7, k.r * 2.3, { a: .95 }); return k.t < 3; });
    if (S.lot) { const l = S.lot; l.t += dt / l.d; const q = O.rzut(l.p[0], l.p[1], 0), f = Math.min(1, l.t), e = 1 - Math.pow(1 - f, 1.55), x = mies(l.x0, q[0], e), y = mies(l.y0, q[1], e) - Math.sin(Math.PI * Math.pow(f, .82)) * H * .17, r = mies(92, 9, Math.pow(e, .72)) * dpr; O.duszek('blask', mies(l.x0, q[0], e), mies(l.y0, q[1], Math.pow(e, .6)) + r * .4, r * 1.6, r * .5, { a: .45 * e, kol: [.03, .05, .08] }); O.duszek('kamien', x, y, r, r, { obr: f * 9 }); if (l.t >= 1) { S.lot = null; uderz(l.p, l.n); } }
    if (S.spada) { const l = S.spada; l.t += dt / l.d; const f = Math.min(1, l.t), h = l.h * (1 - f * f), m = l.m; if (l.blask) O.duszekS('blask', l.p[0], l.p[1], h, m * 3.4, m * 3.4, { dod: true, a: .8, kol: l.blask, bezFali: true }); else O.duszekS('blask', l.p[0], l.p[1], h, m * 3, m * 3, { min: 54 * dpr, dod: true, a: .30 * gladko(f, 0, .25), kol: [.95, .97, 1], bezFali: true }); if (l.co !== 'iskra') { const mw = (l.co === 'kropla' ? 13 : 24) * dpr; O.duszekS(l.co, l.p[0], l.p[1], h, m, m * ({ kropla: 2, ciezarek: 1.5 }[l.co] || .8), { min: mw, a: gladko(f, 0, .12), obr: (l.obr || 0) * f, bezFali: true }); } if (l.t >= 1) { S.spada = null; uderz(l.p, l.n, l.co); } }
  }
  // podgląd na początku: krąg otwiera na chwilę okno w lód i zamyka się
  function podglad(dt) {
    const p = S.podglad; p.t += dt; const t = p.t % 7.2, r = 215; let R = 0; if (t < .02 + dt && p.t > .1) krag(p.x, p.y, .8);
    if (t < 2) R = r * (1 - Math.pow(1 - t / 2, 2.4)); else if (t < 3.7) R = r + Math.sin((t - 2) * 2) * 6; else if (t < 5.1) R = r * (1 - gladko(t, 3.7, 5.1)); else R = 0;
    if (R > .5) { u.W = [p.x, p.y, R, 5 * gladko(R, 5, 60)]; u.W2 = [46, 1, gladko(R, 2, 30) * .9, .10]; u.Kraw = L[1].kraw; u.Sl = L[0].sl; }
    const n = 7.2 - t; if (n < .75) { const f = 1 - n / .75; O.duszekS('kropla', p.x, p.y, 90 * (1 - f * f), 5, 10, { min: 7 * dpr, bezFali: true }); }
  }
  function final(dt) {                                // słoje czasu: każdy krąg to jedna epoka
    const f = S.fin; f.t += dt; f.faza = SPOKOJ ? 11.4 : f.t < 5.2 ? 11 * Math.pow(f.t / 5.2, 1.3) : 11 + (f.t - 5.2) * .05; u.Fin = [f.x, f.y, f.faza, SPOKOJ ? gladko(f.t, 0, 1.6) : 1]; u.FinIle = ILE_SLOI; if (!S.fala) u.Kraw = [1, .95, .86];
  }
  function ostatniKrag(p) { const T = O.tex; krag(p[0], p[1], 1); rozprysk(p); Dzwiek.plusk(1); Dzwiek.fala('koniec'); T.B = T.A; T.MB = T.MA; S.fin.koniec = S.fin.t; S.fala = { x: p[0], y: p[1], t: 0, koncowa: true }; interfejs(); }
  function poFinale() { const T = O.tex; T.B = T.MB = T.LB = T.zero; S.fala = null; S.fin = null; u.Fin = [0, 700, 0, 0]; S.tryb = 'koniec'; interfejs(); }
  function napisy(w) {
    const e = L[S.a]; if (S.tryb !== 'podroz') return;
    if (e.napis) { const j = e.napisJasn(w, S.ta); if (j > 0) { if (S.napis !== e.napis) { S.napis = e.napis; napisTekstura([[e.napis, .5, .5, 1]]); } if (!S.napisM) { const g = e.napisGdzie, sz = Math.min(g[2], Vw * .86), p = O.zObrazu(g[0], g[1]), q = O.zObrazu(g[0] - sz / 2, g[1]), r = O.zObrazu(g[0] + sz / 2, g[1]); S.napisM = [p[0], p[1], Math.hypot(r[0] - q[0], r[1] - q[1])]; } u.Napis = [S.napisM[0], S.napisM[1], S.napisM[2], j]; u.Napis2 = [S.napisM[2] * .62, 0, 0, 0]; } } else S.napisM = null;
    if (e.nazwy) e.nazwy.forEach((n, i) => { const j = e.nazwyJasn(w, S.ta, i); etykieta(i, n, j); }); else for (let i = 0; i < 3; i++) etykieta(i, null, 0);
  }
  function napisTekstura(t) { const c = mala(1024, 256), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [s] of t) { let r = 230; do { g.font = `500 ${r}px Alegreya, Georgia, serif`; r -= 6; } while (g.measureText(s).width > 980); g.fillText(s, 512, 134); } O.usun(O.tex.Nap); O.tex.Nap = O.tekstura(c, { mip: true }); }
  const etyk = []; function etykieta(i, n, j) { let d = etyk[i]; if (!d) { if (!n) return; d = etyk[i] = document.createElement('div'); d.className = 'nazwa'; el('#nazwy').append(d); } if (!n || j < .01) { d.style.opacity = 0; return; } const p = O.obrazNaEkran(n[1], n[2]); d.textContent = n[0]; d.style.opacity = j; const pw = d.offsetWidth / 2 + 10, x = Math.min(plotno.clientWidth - pw, Math.max(pw, p[0] / dpr)); d.style.transform = `translate(-50%,-50%) translate(${x}px,${p[1] / dpr}px)`; d.classList.toggle('poza', p[0] / dpr > plotno.clientWidth + 60 || p[0] < -60); }
  function diament(w, dt) {
    const e = L[S.a]; S.szuka = false; const g = el('#glebokosc'); if (S.tryb !== 'podroz' || !e.swiatlo) { S.diament = null; S.szukal = false; g.style.opacity = 0; return; } const d = e.swiatlo(w, S.ta); let [x, y, h, j] = d; const wolno = S.ta > w.od(2);
    if (wolno && S.palec) { const p = S.palec, k = 1 - Math.exp(-dt * 7); if (!S.diament) S.diament = [x, y]; S.diament[0] += (p[0] - S.diament[0]) * k; S.diament[1] += (p[1] - S.diament[1]) * k; }
    if (S.diament) { [x, y] = S.diament; h = Math.max(.6, glebia(x, y) - 1.6); j = .95; } if (wolno && !S.szukal && S.tryb === 'podroz') { S.szukal = true; el('#ekran').textContent = 'Przesuń światło po wodzie.'; } S.szuka = wolno; const gas = S.b >= 0 ? 1 - gladko(S.tb, 0, .5) : 1; Dzwiek.blask(j * gas, glebia(x, y)); u.Dia = [x, y, h, j * gas]; u.DiaK = [1.0, .93, .70];
    if (S.diament && S.palec) { const p = O.rzut(x, y, 0); if (p) { const m = glebia(x, y); g.textContent = m > .3 ? `${Math.round(m)} m do dna` : 'brzeg'; g.style.opacity = 1; g.style.transform = `translate(-50%,-100%) translate(${Math.min(plotno.clientWidth - 60, Math.max(60, p[0] / dpr))}px,${p[1] / dpr - 58}px)`; } } else g.style.opacity = 0;
  }
  // ---------- przebieg ----------
  function dalej() {
    if (S.tryb !== 'podroz' || S.b >= 0 || S.spada || S.lot || S.fin || S.skok) return; const p = planuj(S.a); let k = p.koniec; if (S.szuka && S.palecKoniec && S.t - S.palecKoniec < 4) k = Math.max(k, S.ta + 1); if (S.palec) k = Math.max(k, S.ta + 1);
    if (S.ta > k) { if (S.a < N - 1) { if (zasob[L[S.a + 1].id] && zasob[L[S.a + 1].id].img) spadnij(L[S.a], S.a + 1); else if (S.t > (S.ponow || 0)) { S.ponow = S.t + 3; wczytaj(S.a + 1).then(() => blad(false)).catch(() => { if (S.tryb === 'podroz') blad(); }); } } else zacznijFinal(); }
  }
  function zacznijFinal() { const p = S.pierwszy || O.zObrazu(.56, .74); S.fin = { x: p[0], y: p[1], t: 0, faza: 0, plan: plan({ klucz: 'final', id: 'final', lektorka: Sceny.FINAL.lektorka }, 4.4) }; krag(p[0], p[1], 1); Dzwiek.plusk(.8); Dzwiek.final(); Dzwiek.glosy('final', 2); interfejs(); }
  function dotkniecie(ex, ey) {
    if (zZapasu) { if (S.pauza) return; if (S.tryb === 'start') zZapasu.idz(1); else if (S.tryb === 'podroz' && S.ta > 2.6) zZapasu.idz(S.a + 1); return; }
    if (S.tryb === 'laduje' || S.pauza) return; Dzwiek.start(); const p0 = O.naTafle(ex, ey); if (S.tryb === 'dom') { Dom.dotyk(p0, ex, ey); return; }
    if (S.fin) { if (S.fin.t > S.fin.plan.od[1] && !S.fin.koniec) { ostatniKrag(doWody(p0)); } return; }
    if (S.tryb === 'start') { const p = doWody(p0); S.pierwszy = p; S.podglad = null; u.W[3] = 0; S.tryb = 'podroz'; S.ta = 0; rzuc(p, 1); interfejs(); return; }
    if (S.tryb === 'koniec') { const p = doWody(p0); krag(p[0], p[1], 1); rozprysk(p); Dzwiek.plusk(.7); return; }
    if (S.b >= 0 || S.lot || S.spada) { const p = p0 && doWody(p0); if (p) { krag(p[0], p[1], .7); Dzwiek.plusk(.35); } return; }
    if (S.szuka || S.ta < 2.2) return; nastepna(p0);
  }
  function nastepna(p0) { if (zZapasu) { zZapasu.idz(S.a + 1); return; } if (S.skok) return; if (S.tryb === 'start') { dotkniecie(W * .52, H * .66); return; } if (S.fin) { S.fin.t = Math.max(S.fin.t, S.fin.plan.koniec); return; } if (S.tryb !== 'podroz' || S.b >= 0 || S.lot || S.spada) return; if (S.a >= N - 1) { zacznijFinal(); return; } rzuc(doWody(p0 || O.zObrazu(.56, .74)), S.a + 1); }
  async function skok(i, t, j = i) { await wczytaj(i); S.tryb = 'podroz'; S.podglad = S.fala = S.spada = S.lot = null; S.b = -1; S.a = i; S.ta = t; S.pierwszy = S.pierwszy || O.zObrazu(.56, .74); naKarte(L[i].id, 'A'); const z = zasob[L[i].id]; O.usun(O.tex.Lat); O.tex.Lat = z.lata ? O.tekstura(z.lata) : O.tex.zero; if (z.lata) u.Lata = z.okno.slice(); S.napisM = null; interfejs(); kadruj(0, true); klatka(.016); klatka(.016); return planuj(i); }
  function idzDo(i) { if (zZapasu) { ruszaj(); zZapasu.idz(i); return; } if (S.fala && S.fala.czeka) { S.fala = null; S.b = -1; } if (S.b >= 0 || S.lot) return; const nr = ++S.zlec; S.skok = true; S.fin = null; u.Fin = [0, 700, 0, 0]; S.podglad = null; S.tryb = 'podroz'; S.pierwszy = S.pierwszy || O.zObrazu(.56, .74); ruszaj(); interfejs(); wczytaj(i).then(() => { if (nr !== S.zlec || S.tryb !== 'podroz') return; S.skok = false; blad(false); S.spada = null; rzuc(doWody(O.zObrazu(.56, .74)), i); interfejs(); }).catch(() => { if (nr !== S.zlec) return; S.skok = false; blad(); }); }
  const ruszaj = () => { S.pauza = false; Dzwiek.pauza(false); };
  function odNowa() { if (typeof Dom !== 'undefined') { idzDo(1); return; } if (zZapasu) { zZapasu.start0(); return; } S.zlec++; S.skok = false; S.fin = null; u.Fin = [0, 700, 0, 0]; S.a = 0; S.b = -1; S.fala = S.spada = S.lot = null; S.ta = 0; S.tryb = 'start'; S.napisM = null; ruszaj(); wczytaj(0).then(() => { naKarte('dzis', 'A'); O.usun(O.tex.Lat); O.tex.Lat = O.tex.zero; return wczytaj(1); }).then(() => { naKarte('lod', 'B'); poczatek(); }); interfejs(); }
  function poczatek() { const p = O.zObrazu(.555, .735); S.podglad = SPOKOJ ? null : { x: p[0], y: p[1], t: 6.4 }; }
  const blad = (jest = true) => { const b = el('#blad'), l = S.tryb === 'laduje'; b.hidden = !jest; if (!jest) return; el('#laduje').hidden = l; b.firstElementChild.textContent = l ? 'Nie udało się wczytać obrazu.' : 'Słaby zasięg, próbuję dalej.'; el('#ponow').hidden = !l; };

  // ---------- napisy i przyciski ----------
  let ostatni = '', ostTyt = '';
  function tekst() {
    let e = L[S.a], t = S.ta, i = S.a; if (S.b >= 0 && S.tb > 2.9) { e = L[S.b]; t = S.tb; i = S.b; } let zd = '', nr = -1, klucz = '';
    if (S.fin) { const p = S.fin.plan; Sceny.FINAL.lektorka.forEach((z, j) => { if (S.fin.t >= p.od[j] && S.fin.t < p.od[j] + p.dl[j] + Math.max(z.p, 1)) { zd = z.t; nr = j; } }); klucz = 'final'; if (S.fin.t > p.od[1] + p.dl[1] + 1 && !S.fin.koniec) { zd = Sceny.FINAL.ekran; nr = -1; } if (S.fin.koniec) { zd = ''; nr = -1; } }
    else if (S.tryb === 'podroz') { const p = planuj(i); klucz = e.klucz; e.lektorka.forEach((z, j) => { if (t >= p.od[j] && t < p.od[j] + p.dl[j] + Math.min(z.p, 2.2)) { zd = z.t; nr = j; } }); }
    foto(e, t, i, S.tryb === 'podroz' && !S.fin && (S.b < 0 || i === S.b));
    const k = klucz + nr + zd; if (k !== ostatni) { const n = el('#napis'); n.classList.remove('jest'); if (zd) { n.textContent = zd; void n.offsetWidth; n.classList.add('jest'); } ostatni = k; if (nr >= 0 && !(e.lektorka[nr] || {}).niemy) Dzwiek.mow(klucz, nr); }
    const tk = S.fin || S.tryb !== 'podroz' || (i === 0 && S.a === 0 && S.b < 0) || (S.b >= 0 && S.tb < 3.6) ? '' : String(i); if (tk !== ostTyt) { const n = el('#tytul'); n.classList.remove('jest'); if (tk) { el('#tyt').textContent = e.tytul; el('#rok').textContent = e.rok; el('#ekran').textContent = e.ekran || ''; n.classList.toggle('ciemny', !!e.ciemny); void n.offsetWidth; n.classList.add('jest'); } ostTyt = tk; Dzwiek.tlo(tk ? e.klucz : null); }
  }
  let ostFoto = null;
  function foto(e, t, i, jest) {                       // zdjęcie w ramce na końcu sceny (wrak kutra)
    const f = e.foto, d = el('#foto'), im = d.firstElementChild; if (f && jest && im.dataset.plik !== f.plik) { im.dataset.plik = f.plik; im.src = plik(f.plik); im.alt = f.alt; d.lastElementChild.textContent = f.opis; }
    const p = f && planuj(i), w = !!(f && jest && t > f.od({ od: j => p.od[j] }) && im.complete && im.naturalWidth); if (w !== ostFoto) { ostFoto = w; d.classList.toggle('jest', w); d.setAttribute('aria-hidden', !w); }
  }
  function interfejs() { const b = document.body; b.dataset.tryb = S.fin ? (S.fin.koniec ? 'podroz' : 'final') : S.tryb; b.classList.toggle('pauza', S.pauza); const p = el('#pauza'); p.setAttribute('aria-pressed', S.pauza); p.querySelector('span').textContent = S.pauza ? 'Płyń dalej' : 'Zatrzymaj'; for (const g of document.querySelectorAll('[data-glos]')) { g.setAttribute('aria-checked', S.glos); g.querySelector('.stan').textContent = S.glos ? 'włączona' : 'wyłączona'; } }
  let zZapasu = null; function wejscieZapas(idz, start0) { zZapasu = { idz, start0 }; wejscie(); }
  function wejscie() {
    let d = null; const poz = e => { if (zZapasu) return [e.clientX, e.clientY]; const r = plotno.getBoundingClientRect(); return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; };
    plotno.addEventListener('pointerdown', e => { if (e.button) return; const p = poz(e); d = { x: p[0], y: p[1], t: performance.now(), u: S.patrz, ruch: 0, kier: '' }; try { plotno.setPointerCapture(e.pointerId); } catch (_) {} if (S.szuka) { const q = O.naTafle(p[0], p[1]); if (q && Math.hypot(q[0], q[1]) < 3000) S.palec = q; } });
    plotno.addEventListener('pointermove', e => { if (!d) return; const p = poz(e); d.ruch = Math.max(d.ruch, Math.hypot(p[0] - d.x, p[1] - d.y)); if (S.tryb === 'dom' && Dom.ciagnij(d, p, 10 * dpr)) return; if (S.szuka) { const q = O.naTafle(p[0], p[1]); if (q && Math.hypot(q[0], q[1]) < 3000) S.palec = q; return; } if (d.ruch > 10 * dpr) { S.ciagnie = true; S.patrz = d.u - (p[0] - d.x) / W * u.K[2]; } });
    const kon = e => { if (!d) return; const q = d; d = null; S.ciagnie = false; if (S.palec) { S.palec = null; S.palecKoniec = S.t; return; } if (q.ruch > 10 * dpr) { S.wroc = 3.5; return; } if (e.type === 'pointerup') dotkniecie(q.x, q.y); };
    plotno.addEventListener('pointerup', kon); plotno.addEventListener('pointercancel', kon); plotno.addEventListener('click', () => { if (S.tryb !== 'laduje') Dzwiek.start(); });
    el('#rzuc').addEventListener('click', () => dotkniecie(W * .52, H * .66)); el('#dalej').addEventListener('click', () => { Dzwiek.start(); nastepna(null); }); el('#pauza').addEventListener('click', () => { S.pauza = !S.pauza; Dzwiek.pauza(S.pauza); interfejs(); });
    for (const g of document.querySelectorAll('[data-glos]')) g.addEventListener('click', () => { S.glos = !S.glos; Dzwiek.glos(S.glos); interfejs(); });
    el('#ponow').addEventListener('click', () => location.reload()); el('#jeszcze').addEventListener('click', odNowa); const cg = el('#cicho'); cg.addEventListener('click', () => { S.cicho = !S.cicho; Dzwiek.cisza(S.cicho); cg.setAttribute('aria-pressed', S.cicho); cg.setAttribute('aria-label', S.cicho ? 'Włącz dźwięk' : 'Wycisz dźwięk'); });
    const okno = el('#okno'); const otworz = (t, f) => { el('#okno-t').textContent = t; const c = el('#okno-c'); c.textContent = ''; f(c); S.bylaPauza = S.pauza; S.pauza = true; Dzwiek.pauza(true); interfejs(); okno.showModal(); }; okno.addEventListener('close', () => { S.pauza = !!S.bylaPauza; Dzwiek.pauza(S.pauza); interfejs(); }); el('#zamknij').addEventListener('click', () => okno.close()); okno.addEventListener('click', e => { if (e.target === okno) okno.close(); });
    const akapit = (c, t, k) => { const p = document.createElement('p'); p.textContent = t; if (k) p.className = k; c.append(p); return p; }, kronika = (c, e) => { if (!e.kronika) return; const a = document.createElement('a'); a.href = 'https://historia.lupawsko.com/kronika/#' + e.kronika[0]; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `W kronice: ${e.kronika[1]}`; akapit(c, '', 'odn').append(a); if (STRONA && e.glebiny) { const g = document.createElement('a'); g.href = STRONA + 'glebiny/#glebiny/' + e.glebiny[0]; g.textContent = `W Głębinach: ${e.glebiny[1]}`; akapit(c, '', 'odn').append(g); } };
    for (const b of document.querySelectorAll('[data-skad]')) b.addEventListener('click', () => otworz('Skąd to wiemy', c => { if (S.tryb === 'dom') { Dom.skad(c, akapit); return; } const e = L[S.b >= 0 ? S.b : S.a]; if (e.skad && S.tryb === 'podroz') { akapit(c, e.tytul + (e.rok ? ', ' + e.rok : ''), 'kto'); akapit(c, e.skad); kronika(c, e); } else for (const q of L) if (q.skad) { akapit(c, q.tytul + (q.rok ? ', ' + q.rok : ''), 'kto'); akapit(c, q.skad); kronika(c, q); } akapit(c, 'Obrazy przeszłości to rekonstrukcja na prawdziwym modelu terenu; czego nie ma w źródłach, to nasze wyobrażenie.', 'uczciwie'); akapit(c, 'Źródło: „Kronika Łupawska”, wersja 2. Niebo ponad zdjęciem z drona jest dorysowane.', 'male'); const las = akapit(c, 'Układ lasów i pól: na podstawie map z artykułu M. Majewski, Ł. Marszałek, ', 'male'), odn = (u, n) => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = n; las.append(a); };
      odn('https://doi.org/10.3176/proc.2020.1.05', '„Forest cover changes over historical times in the area of Lake Jasień”'); las.append(' (Proceedings of the Estonian Academy of Sciences 69, 2020), licencja '); odn('https://creativecommons.org/licenses/by-nc/4.0/deed.pl', 'CC BY-NC 4.0'); las.append('. Odczytaliśmy je w przybliżeniu i narysowaliśmy po swojemu.'); akapit(c, 'Dźwięk', 'kto'); akapit(c, 'Woda, którą słychać, to Jasień. Wodę i ptaki nagraliśmy sami. Śpiew lodu (jezioro Yellowstone), ogień i wiatr: National Park Service. Kamień i parowóz (Martel, Francja): Joseph Sardin, BigSoundBank. Resztę efektów zrobił komputer, tak jak głos lektorki i muzykę (Gemini i Lyria).'); }));
    for (const b of document.querySelectorAll('[data-wiecej]')) b.addEventListener('click', () => otworz('Więcej o jeziorze', Dom.wiecej));
    for (const b of document.querySelectorAll('[data-epoki]')) b.addEventListener('click', () => otworz('Dokąd rzucić kamień', c => { const u_ = document.createElement('ul'); L.forEach((q, i) => { if (!i) return; const li = document.createElement('li'), g = document.createElement('button'); g.type = 'button'; const s = document.createElement('strong'), m = document.createElement('span'); s.textContent = q.tytul; m.textContent = q.rok || 'zdjęcie z drona'; g.append(s, m); g.addEventListener('click', () => { S.bylaPauza = false; okno.close(); Dzwiek.start(); idzDo(i); }); li.append(g); u_.append(li); }); c.append(u_); }));
    addEventListener('keydown', e => { if (okno.open || (e.target.closest('button,a') && e.key !== 'Escape')) return; if (typeof Dom !== 'undefined' && !zZapasu && (S.tryb === 'dom' || (e.key === 'Escape' && S.tryb !== 'laduje'))) { if (S.tryb === 'dom') Dom.klawisz(e); else Dom.cofnij(); return; } if (S.tryb === 'dom') return; if (e.key === ' ') { e.preventDefault(); if (S.tryb === 'start') dotkniecie(W * .52, H * .66); else el('#pauza').click(); } if (e.key === 'ArrowRight' || e.key === 'Enter') { Dzwiek.start(); if (S.fin && S.fin.t > S.fin.plan.od[1]) dotkniecie(W * .5, H * .66); else nastepna(null); } });
    addEventListener('resize', uklad); document.addEventListener('visibilitychange', () => { Dzwiek.pauza(document.hidden || S.pauza); });
    plotno.addEventListener('webglcontextlost', e => { e.preventDefault(); S.stracony = true; }); plotno.addEventListener('webglcontextrestored', () => { O.zbuduj(); O.sloje(slojW, slojW * .75, ILE_SLOI); L.forEach((q, i) => { const z = zasob[q.id]; if (z && z.maly && i && i <= ILE_SLOI) O.sloj(i - 1, z.maly); }); dnoTekstura(); if (typeof Dom !== 'undefined') Dom.odtworz(); if (S.tryb !== 'dom') { naKarte(L[S.a].id, 'A'); if (S.b >= 0) naKarte(L[S.b].id, 'B'); else if (S.podglad) naKarte('lod', 'B'); } S.napis = null; S.stracony = false; });
  }
  let dnoPlotno; function dnoTekstura() { if (dnoPlotno) O.tex.Dno = O.tekstura(dnoPlotno); }

  // ---------- start ----------
  const NARZ = { plik, S, kam, zasob, bitmapa, mala, woda, doWody, glebia, krag, rozprysk, rzuc, promien, interfejs, drobiazgi, wczytaj, SPOKOJ, get duze() { return duze; }, get dpr() { return dpr; }, get Vw() { return Vw; }, get Vh() { return Vh; }, get W() { return W; }, get H() { return H; }, zdejmij() { S.fin = S.fala = S.spada = S.lot = S.podglad = S.diament = S.palec = null; S.szuka = false; S.b = -1; S.napisM = null; S.zlec++; S.skok = false; ruszaj(); blad(false); u.Fin = [0, 700, 0, 0]; u.Napis[3] = 0; u.Dia[3] = 0; u.LataSila = 0; u.IleSw = [0, 0]; for (let i = 0; i < 3; i++) etykieta(i, null, 0); } };
  let pop = 0, sr = 16, licz = 0;
  function petla(t) { requestAnimationFrame(petla); if (S.stracony || document.hidden) { pop = t; return; } const ms = t - pop; pop = t; if (ms <= 0 || ms > 1000) return; sr += (Math.min(ms, 100) - sr) * .05; if (++licz > 90 && sr > 27 && skala > .55) { skala *= .84; licz = 20; sr = 18; uklad(); } klatka(Math.min(ms / 1000, .06)); }
  async function start() {
    plotno = el('#plotno'); if (!O.start(plotno)) { zapas(); return; }
    const siec = navigator.connection || {}; duze = !(siec.saveData || /2g|3g/.test(siec.effectiveType || '')) && !PYT.has('male'); slojW = Math.max(innerWidth, innerHeight) > 1000 && innerWidth > innerHeight ? 1280 : 1024;
    const a = Duszki.arkusz(); O.ustawAtlas(a.plotno, a.okna); O.sloje(slojW, slojW * .75, ILE_SLOI); uklad(); wejscie(); interfejs();
    try { info = await (await fetch(plik('obrazy/info.json'))).json(); czasyGlosu = await fetch(plik('glos/czasy.json')).then(r => r.ok ? r.json() : {}).catch(() => ({})); await wczytaj(0); } catch (_) { blad(); return; }
    naKarte('dzis', 'A'); kadruj(0, true); const zDomem = typeof Dom !== 'undefined'; if (zDomem) { try { await Dom.start(NARZ); } catch (_) { S.tryb = 'laduje'; blad(); return; } } else { S.tryb = 'start'; interfejs(); } document.body.classList.add('gotowe'); if (!TEST) requestAnimationFrame(petla);
    bitmapa('obrazy/dno.png').then(b => { const c = dnoPlotno = mala(512, 512), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, 512, 512).data; S.dno = new Uint8Array(512 * 512); for (let i = 0; i < S.dno.length; i++) S.dno[i] = d[i * 4]; dnoTekstura(); }).catch(() => {});
    if (zDomem) { await Dom.wczytajDno(); wczytaj(1).catch(() => {}); Dzwiek.przygotuj(); S.gotowe = true; return; }
    await wczytaj(1).catch(() => blad()); if (S.tryb === 'start') { naKarte('lod', 'B'); poczatek(); } wczytaj(2).catch(() => {}); Dzwiek.przygotuj(); S.gotowe = true;
  }
  // telefon bez WebGL 2: te same obrazy, teksty i głos, tylko zamiast fali jest łagodne przenikanie
  async function zapas() {
    document.body.classList.add('zapas'); const ram = [0, 1].map(() => { const d = document.createElement('div'); d.className = 'obraz'; d.innerHTML = '<img alt=""><img alt="" class="sw">'; plotno.after(d); return d; }), zeSw = new Set(L.filter(e => e.sw).map(e => e.id)); let nr = 0, blok = false, pop = 0;
    czasyGlosu = await fetch(plik('glos/czasy.json')).then(r => r.ok ? r.json() : {}).catch(() => ({}));
    const pokaz = i => new Promise(gotowe => { const d = ram[nr ^= 1], k = L[i].kadr(j => planuj(i).od[Math.min(j, planuj(i).od.length - 1)] ?? 0, planuj(i).koniec), sr = k[Math.min(1, k.length - 1)][1]; const [a, b] = d.children; a.onload = () => { blad(false); a.style.objectPosition = b.style.objectPosition = `${Math.round(sr * 100)}% 88%`; b.hidden = !zeSw.has(L[i].id); if (!b.hidden) b.src = plik(`obrazy/${L[i].id}-swiatla.webp`); d.classList.add('jest'); ram[nr ^ 1].classList.remove('jest'); gotowe(); }; a.onerror = () => { blad(); gotowe(); }; a.src = plik(`obrazy/${L[i].id}-m.webp`); });
    const idz = async i => { if (blok) return; blok = true; Dzwiek.start(); if (i >= N) { S.tryb = 'koniec'; interfejs(); tekst(0); blok = false; return; } Dzwiek.plusk(1); Dzwiek.fala(L[i].klucz); await pokaz(i); S.a = i; S.ta = 1.2; S.tryb = 'podroz'; interfejs(); blok = false; if (i + 1 < N) new Image().src = plik(`obrazy/${L[i + 1].id}-m.webp`); };
    const dom = typeof Dom !== 'undefined', start0 = async () => { S.a = 0; S.ta = 0; S.tryb = dom ? 'dom' : 'start'; ruszaj(); if (dom) document.body.dataset.widok = 'dom'; interfejs(); tekst(0); Dzwiek.milcz(); await pokaz(0); };
    if (dom) { for (const q of ['#wroc', '#do-jeziora']) el(q).addEventListener('click', () => { if (!blok) start0(); }); el('#bez-kiedys').addEventListener('click', () => { Dzwiek.start(); idz(1); }); } wejscieZapas(idz, start0); await start0(); document.body.classList.add('gotowe'); S.gotowe = true; Dzwiek.przygotuj();
    const kl = t => { requestAnimationFrame(kl); const dt = Math.min(.1, (t - pop) / 1000); pop = t; if (S.pauza || document.hidden || S.tryb !== 'podroz') return; S.ta += dt; tekst(dt); if (!blok && S.ta > planuj(S.a).koniec) idz(S.a + 1); }; requestAnimationFrame(kl);
  }
  return { start, S, skok, klatka, wczytaj, idzDo, uklad, kam, planuj, get pomiar() { return { sr, skala, W, H }; } };
})();
