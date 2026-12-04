/* drzewa.js — modele drzew do trójwymiarowego modelu Jeziora Jasień (R-460).
 *
 * Zwykły skrypt, bez modułów. Wymaga globalnego THREE (r128). Żadnych tekstur ani plików zewnętrznych.
 * Definiuje window.DRZEWA:
 *   gatunki        — opis gatunków: pokrój, barwy korony (lato / jesień), promień korony, udział korony w wysokości
 *   sklad          — udział gatunków w typach lasu: iglasty, lisciasty, mieszany, brzeg, mlodnik
 *   rodzaje        — skład dla rodzajów 0–4 zapisanych w img/las.png
 *   geometria(nazwa, wariant, pd) — THREE.BufferGeometry: wysokość 0..1 (oś Y), promień korony 1
 *                                 wariant 'lekka' = wersja do ok. 30 trójkątów (telefony)
 *                                 pd = przewyższenie drzew w scenie (domyślnie 3): kształt jest do niego dopasowany
 *   material()     — MeshLambertMaterial, w którym barwa instancji NIE barwi pnia (atrybut "pien")
 *   gatunekDla(typ, i, x, y)    — deterministyczny wybór gatunku dla drzewa nr i (x, y w metrach — płaty gatunków)
 *   barwa(nazwa, pora, i, cel)  — deterministyczna barwa korony drzewa nr i ('lato' | 'jesien')
 *   los(i, k)      — liczba pseudolosowa 0..1 z numeru drzewa (bez Math.random)
 *
 * Atrybuty geometrii: position, normal, color (korona: mnożnik cieniowania ok. 0,5–1,15; pień: barwa kory wprost),
 * pien (0 = korona, 1 = pień). Skład i źródła: status/watki/R-460-drzewa.md.
 */
(function () {
  'use strict';

  // ───────── liczby pseudolosowe z ziarnem (mulberry32) ─────────
  function generator(ziarno) {
    var a = ziarno >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Liczba 0..1 z numeru drzewa i numeru „kanału” (k) — to samo drzewo dostaje zawsze to samo.
  function los(i, k) {
    var h = (Math.imul((i | 0) + 1, 0x9E3779B1) ^ Math.imul((k | 0) + 7, 0x85EBCA6B)) >>> 0;
    h ^= h >>> 16; h = Math.imul(h, 0x7FEB352D); h ^= h >>> 15; h = Math.imul(h, 0x846CA68B); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  // Gładki szum wartości 2D (0..1) — do płatów gatunków.
  function szum2(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    var u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    var a = los(xi * 7919 + yi * 104729, 3), b = los((xi + 1) * 7919 + yi * 104729, 3);
    var c = los(xi * 7919 + (yi + 1) * 104729, 3), d = los((xi + 1) * 7919 + (yi + 1) * 104729, 3);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  // ───────── bryły podstawowe ─────────
  // Część = {p: [x,y,z,…], n: [x,y,z,…], t: [typ na wierzchołek], k: [r,g,b,… dla pnia], idx: […]}
  // typ: 0 korona (cieniowana automatycznie), 1 pień (barwa kory), 2 spód piętra gałęzi (ciemny)
  var T = (1 + Math.sqrt(5)) / 2;
  var IKO_W = [[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]];
  var IKO_S = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];

  function kierunki(podzial) {                       // wierzchołki (jednostkowe) i ściany dwudziestościanu; podzial 1 = 80 ścian
    var w = IKO_W.map(function (v) { var d = Math.hypot(v[0], v[1], v[2]); return [v[0] / d, v[1] / d, v[2] / d]; });
    var s = IKO_S.map(function (f) { return f.slice(); });
    if (podzial) {
      var pam = {}, ns = [];
      var srodek = function (a, b) {
        var kl = a < b ? a + '_' + b : b + '_' + a; if (pam[kl] !== undefined) return pam[kl];
        var x = w[a][0] + w[b][0], y = w[a][1] + w[b][1], z = w[a][2] + w[b][2], d = Math.hypot(x, y, z);
        w.push([x / d, y / d, z / d]); return (pam[kl] = w.length - 1);
      };
      s.forEach(function (f) {
        var ab = srodek(f[0], f[1]), bc = srodek(f[1], f[2]), ca = srodek(f[2], f[0]);
        ns.push([f[0], ab, ca], [f[1], bc, ab], [f[2], ca, bc], [ab, bc, ca]);
      });
      s = ns;
    }
    return {w: w, s: s};
  }

  var OSMIO = {w: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], s: [[2, 4, 0], [2, 0, 5], [2, 5, 1], [2, 1, 4], [3, 0, 4], [3, 5, 0], [3, 1, 5], [3, 4, 1]]};

  // Kłąb listowia: zniekształcona elipsoida (20 trójkątów; podzial 1 = 80, podzial -1 = 8).
  //   c — środek, r — półosie [x, y, z], szum — nierówność powierzchni (0..0,3), dol — spłaszczenie spodu (1 = brak),
  //   szpic — zwężenie ku górze (0 = brak), obrot — obrót wokół osi pionowej [rad], los — generator
  function klab(o) {
    var kier = o.podzial === -1 ? OSMIO : kierunki(o.podzial || 0), cz = {p: [], n: [], t: [], k: [], idx: []};
    var co = Math.cos(o.obrot || 0), si = Math.sin(o.obrot || 0), sz = o.szum === undefined ? 0.12 : o.szum;
    var px = (o.los() - 0.5) * 1.1, pz = (o.los() - 0.5) * 1.1, cx = Math.cos(px), sx = Math.sin(px), cz2 = Math.cos(pz), sz2 = Math.sin(pz);   // losowe przechylenie: sylwetki kłębów nie są jednakowe
    kier.w.forEach(function (d0) {
      var ax = d0[0], ay = d0[1] * cx - d0[2] * sx, az = d0[1] * sx + d0[2] * cx, bx = ax * cz2 - ay * sz2, by = ax * sz2 + ay * cz2;
      var dx = bx * co - az * si, dz = bx * si + az * co, dy = by;
      var f = 1 + sz * (o.los() * 2 - 1);
      var py = dy * (dy < 0 ? (o.dol === undefined ? 1 : o.dol) : 1);
      var zw = 1 - (o.szpic || 0) * Math.max(0, dy);
      var x = dx * o.r[0] * f * zw, y = py * o.r[1] * (o.sp || 1) * f, z = dz * o.r[2] * f * zw;
      cz.p.push(o.c[0] + x, o.c[1] + y, o.c[2] + z);
      var nx = dx / o.r[0], ny = dy * 0.75, nz = dz / o.r[2], nd = Math.hypot(nx, ny, nz) || 1;   // normalna „zaokrąglona”: mniej pionowa niż elipsoidy
      cz.n.push(nx / nd, ny / nd, nz / nd); cz.t.push(0); cz.k.push(0, 0, 0);
    });
    kier.s.forEach(function (f) { cz.idx.push(f[0], f[1], f[2]); });
    return cz;
  }

  // Pień: bryła obrotowa bez denek. pierscienie = [[y, promień, [r,g,b]], …] od dołu; ostatni promień 0 = szpic.
  function pien(pierscienie, boki, o) {
    o = o || {}; var cz = {p: [], n: [], t: [], k: [], idx: []}, ox = o.x || 0, oz = o.z || 0, wy = o.wygiecie || 0;
    pierscienie.forEach(function (pr, j) {
      for (var s = 0; s < boki; s++) {
        var a = s / boki * Math.PI * 2 + (o.obrot || 0), cx = ox + wy * pr[0] * pr[0];
        cz.p.push(cx + Math.cos(a) * pr[1], pr[0], oz + Math.sin(a) * pr[1]);
        cz.n.push(Math.cos(a), 0.08, Math.sin(a)); cz.t.push(1); cz.k.push(pr[2][0], pr[2][1], pr[2][2]);
      }
      if (j) for (s = 0; s < boki; s++) {
        var a0 = (j - 1) * boki + s, a1 = (j - 1) * boki + (s + 1) % boki, b0 = j * boki + s, b1 = j * boki + (s + 1) % boki;
        if (pr[1] > 0) cz.idx.push(a0, b0, a1, a1, b0, b1); else cz.idx.push(a0, b0, a1);
      }
    });
    return cz;
  }

  // Piętro gałęzi iglaka: stożek z postrzępionym brzegiem i ciemnym spodem.
  //   yg — wierzchołek, yd — brzeg, r — promień brzegu, boki, zab — głębokość ząbków (0..0,5), spod — czy rysować spód
  function pietro(o) {
    var cz = {p: [], n: [], t: [], k: [], idx: []}, n = o.boki, i, a, rr, yb, brz = [];
    cz.p.push(o.x || 0, o.yg, o.z || 0); cz.n.push(0, 1, 0); cz.t.push(0); cz.k.push(0, 0, 0);
    for (i = 0; i < n; i++) {
      a = i / n * Math.PI * 2 + (o.obrot || 0);
      rr = o.r * (1 - (i % 2 ? o.zab || 0 : 0)) * (1 + 0.14 * (o.los() * 2 - 1));
      yb = o.yd + (o.yg - o.yd) * 0.10 * (o.los() * 2 - 1);
      brz.push([Math.cos(a) * rr, yb, Math.sin(a) * rr]);
      cz.p.push(brz[i][0], yb, brz[i][2]);
      var sk = (o.yg - o.yd) / o.r;                                // nachylenie tworzącej
      cz.n.push(Math.cos(a), 0.55 / Math.max(0.25, sk), Math.sin(a)); cz.t.push(0); cz.k.push(0, 0, 0);
    }
    for (i = 0; i < n; i++) cz.idx.push(0, 1 + (i + 1) % n, 1 + i);
    if (o.spod) {
      var b0 = cz.p.length / 3;
      cz.p.push(0, o.yd + (o.yg - o.yd) * 0.42, 0); cz.n.push(0, -1, 0); cz.t.push(2); cz.k.push(0, 0, 0);
      for (i = 0; i < n; i++) { cz.p.push(brz[i][0], brz[i][1], brz[i][2]); a = i / n * Math.PI * 2 + (o.obrot || 0); cz.n.push(Math.cos(a) * 0.5, -0.85, Math.sin(a) * 0.5); cz.t.push(2); cz.k.push(0, 0, 0); }
      for (i = 0; i < n; i++) cz.idx.push(b0, b0 + 1 + i, b0 + 1 + (i + 1) % n);
    }
    return cz;
  }

  // ───────── scalanie części w jedną geometrię + cieniowanie korony ─────────
  function scal(czesci, ziarno) {
    var lw = 0, li = 0; czesci.forEach(function (c) { lw += c.p.length / 3; li += c.idx.length; });
    var P = new Float32Array(lw * 3), N = new Float32Array(lw * 3), C = new Float32Array(lw * 3), PN = new Float32Array(lw), I = new Uint16Array(li);
    var yd = 1, yg = 0, w = 0, k = 0, ymax = 0, rmax = 0, los2 = generator(ziarno + 977);
    czesci.forEach(function (c) { for (var j = 0; j < c.t.length; j++) { var y = c.p[j * 3 + 1]; ymax = Math.max(ymax, y); if (c.t[j] !== 1) { yd = Math.min(yd, y); yg = Math.max(yg, y); rmax = Math.max(rmax, Math.hypot(c.p[j * 3], c.p[j * 3 + 2])); } } });
    var sy = 1 / (ymax || 1), sr = 1 / (rmax || 1);                // dokładnie: wysokość 1, promień korony 1
    czesci.forEach(function (c) {
      var baza = w;
      for (var j = 0; j < c.t.length; j++, w++) {
        var x = c.p[j * 3] * sr, y = c.p[j * 3 + 1] * sy, z = c.p[j * 3 + 2] * sr;
        P[w * 3] = x; P[w * 3 + 1] = y; P[w * 3 + 2] = z;
        var nx = c.n[j * 3], ny = c.n[j * 3 + 1], nz = c.n[j * 3 + 2], nd = Math.hypot(nx, ny, nz) || 1;
        N[w * 3] = nx / nd; N[w * 3 + 1] = ny / nd; N[w * 3 + 2] = nz / nd;
        if (c.t[j] === 1) { C[w * 3] = c.k[j * 3]; C[w * 3 + 1] = c.k[j * 3 + 1]; C[w * 3 + 2] = c.k[j * 3 + 2]; PN[w] = 1; continue; }
        // korona: ciemniej u dołu i przy osi drzewa, jaśniej u góry i na obwodzie; lekka nierówność
        var t = Math.min(1, Math.max(0, (y - yd * sy) / Math.max(1e-6, (yg - yd) * sy))), zew = Math.min(1, Math.hypot(x, z));
        var s = 0.56 + 0.36 * t + 0.13 * zew + 0.07 * Math.max(0, N[w * 3 + 1]) + 0.07 * (los2() * 2 - 1);
        if (c.t[j] === 2) s = 0.40 + 0.10 * zew;
        C[w * 3] = s * (0.95 + 0.11 * t); C[w * 3 + 1] = s * (0.98 + 0.04 * t); C[w * 3 + 2] = s * (0.98 - 0.10 * t);   // u góry cieplej (słońce), u dołu chłodniej, bez sinego
        PN[w] = 0;
      }
      for (j = 0; j < c.idx.length; j++) I[k++] = baza + c.idx[j];
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setAttribute('pien', new THREE.BufferAttribute(PN, 1));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    g.userData.trojkaty = li / 3; g.userData.korona = (yg - yd) * sy;
    return g;
  }

  // ───────── barwy kory ─────────
  var KORA = {
    sosnaDol: [0.34, 0.27, 0.22], sosnaGora: [0.74, 0.43, 0.22],      // u dołu szarobrunatna, wyżej ruda („miedziana”)
    swierk: [0.36, 0.28, 0.23], buk: [0.56, 0.56, 0.52],               // buk: gładka, popielata
    dab: [0.32, 0.28, 0.24], brzozaDol: [0.22, 0.21, 0.19], brzoza: [0.93, 0.93, 0.90],
    olsza: [0.25, 0.21, 0.19], grab: [0.45, 0.45, 0.42], lipa: [0.36, 0.32, 0.28], jesion: [0.47, 0.45, 0.40], wierzba: [0.38, 0.34, 0.28]
  };

  // ───────── pokroje ─────────
  // Każdy pokrój: funkcja (lekka, sp) → lista części. Współrzędne w jednostkach: wysokość ≈ 1, promień ≈ 1; scal() dociąga je do 1.
  // WAŻNE: w modelu jeziora drzewa są rozciągnięte w pionie (PD = 3). Kłąb listowia okrągły w naturze wychodziłby wtedy jak wrzeciono,
  // więc półosie pionowe kłębów są tu podane dla PD = 3 (kłąb po rozciągnięciu ma proporcje ok. 2 : 1), a „sp” przelicza je na inne PD.
  var POKROJE = {
    // Sosna zwyczajna — wysoki, goły pień (ruda kora u góry) i spłaszczona, nieregularna korona na szczycie.
    sosna: function (lekka, sp) {
      var l = generator(11), cz = [];
      if (lekka) {
        cz.push(pien([[0, 0.085, KORA.sosnaDol], [0.9, 0.035, KORA.sosnaGora]], 3));
        cz.push(klab({c: [0.04, 0.91, 0], r: [0.95, 0.085, 0.88], sp: sp, szum: 0.24, dol: 0.55, los: l, obrot: 0.4}));
        return cz;
      }
      cz.push(pien([[0, 0.09, KORA.sosnaDol], [0.42, 0.065, KORA.sosnaGora], [0.90, 0.035, KORA.sosnaGora]], 5, {wygiecie: 0.05}));
      cz.push(klab({c: [0.12, 0.925, -0.02], r: [0.72, 0.068, 0.66], sp: sp, szum: 0.24, dol: 0.5, los: l, obrot: 0.3}));
      cz.push(klab({c: [-0.46, 0.878, 0.34], r: [0.54, 0.055, 0.48], sp: sp, szum: 0.24, dol: 0.5, los: l, obrot: 1.4}));
      cz.push(klab({c: [0.44, 0.84, -0.46], r: [0.52, 0.05, 0.46], sp: sp, szum: 0.24, dol: 0.5, los: l, obrot: 2.5}));
      return cz;
    },
    // Świerk pospolity — stożek z piętrami gałęzi schodzącymi do ziemi, ciemny spód każdego piętra.
    swierk: function (lekka) {
      var l = generator(23), cz = [], n = lekka ? 3 : 6, boki = 6, i;
      cz.push(pien([[0, 0.07, KORA.swierk], [0.2, 0, KORA.swierk]], 3));
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), yd = 0.05 + (lekka ? 0.52 : 0.76) * Math.pow(f, 1.05), yg = yd + (lekka ? 0.46 : 0.27) - (lekka ? 0.10 : 0.07) * f, r = 1 - 0.76 * f;
        if (i === n - 1) yg = 1;
        cz.push(pietro({yg: yg, yd: yd, r: r, boki: boki, zab: 0.22, spod: lekka ? i === 0 : true, los: l, obrot: i * 0.9}));
      }
      return cz;
    },
    // Buk zwyczajny — gładki, popielaty pień; wysoka, szeroka, gęsta kopuła: duży kłąb szczytowy i trzy ciasno pod nim.
    buk: function (lekka, sp) {
      var l = generator(37), cz = [];
      if (lekka) {
        cz.push(pien([[0, 0.085, KORA.buk], [0.7, 0, KORA.buk]], 3));
        cz.push(klab({c: [0, 0.80, 0], r: [0.96, 0.19, 0.96], sp: sp, szum: 0.12, dol: 0.9, los: l}));
        cz.push(klab({c: [0.30, 0.66, 0.18], r: [0.70, 0.13, 0.70], sp: sp, szum: 0.10, los: l, podzial: -1, obrot: 0.7}));
        return cz;
      }
      cz.push(pien([[0, 0.085, KORA.buk], [0.62, 0.05, KORA.buk]], 3));
      cz.push(klab({c: [0.00, 0.835, 0.00], r: [0.84, 0.155, 0.84], sp: sp, szum: 0.11, dol: 0.9, los: l, obrot: 0.1}));
      cz.push(klab({c: [0.42, 0.665, 0.22], r: [0.60, 0.115, 0.60], sp: sp, szum: 0.12, los: l, obrot: 1.2}));
      cz.push(klab({c: [-0.42, 0.61, 0.24], r: [0.60, 0.11, 0.60], sp: sp, szum: 0.12, los: l, obrot: 2.3}));
      cz.push(klab({c: [-0.04, 0.635, -0.48], r: [0.58, 0.11, 0.54], sp: sp, szum: 0.12, los: l, obrot: 3.4}));
      return cz;
    },
    // Dąb — gruby pień i szeroka, rozłożysta, „kłębiasta” korona: cztery równorzędne kłęby rozsunięte na boki.
    dab: function (lekka, sp) {
      var l = generator(41), cz = [];
      if (lekka) {
        cz.push(pien([[0, 0.125, KORA.dab], [0.66, 0, KORA.dab]], 3));
        cz.push(klab({c: [0.20, 0.80, 0.05], r: [0.78, 0.17, 0.76], sp: sp, szum: 0.20, dol: 0.75, los: l, obrot: 0.5}));
        cz.push(klab({c: [-0.46, 0.63, -0.16], r: [0.54, 0.13, 0.56], sp: sp, szum: 0.12, los: l, obrot: 1.1, podzial: -1}));
        return cz;
      }
      cz.push(pien([[0, 0.13, KORA.dab], [0.56, 0.07, KORA.dab]], 3));
      cz.push(klab({c: [0.14, 0.855, 0.06], r: [0.60, 0.14, 0.60], sp: sp, szum: 0.17, dol: 0.75, los: l, obrot: 0.2}));
      cz.push(klab({c: [0.52, 0.665, 0.22], r: [0.48, 0.125, 0.50], sp: sp, szum: 0.17, dol: 0.75, los: l, obrot: 1.3}));
      cz.push(klab({c: [-0.48, 0.725, 0.30], r: [0.52, 0.125, 0.50], sp: sp, szum: 0.17, dol: 0.75, los: l, obrot: 2.1}));
      cz.push(klab({c: [-0.12, 0.60, -0.54], r: [0.50, 0.12, 0.46], sp: sp, szum: 0.17, dol: 0.75, los: l, obrot: 3.3}));
      return cz;
    },
    // Brzoza brodawkowata — biały pień widoczny prawie do wierzchołka, smukła, prześwitująca korona z luźnych, zwisających kłębów.
    brzoza: function (lekka, sp) {
      var l = generator(53), cz = []; sp *= 1.3;
      if (lekka) {
        cz.push(pien([[0, 0.085, KORA.brzoza], [0.9, 0.02, KORA.brzoza]], 3));
        cz.push(klab({c: [0, 0.74, 0], r: [0.95, 0.24, 0.95], sp: sp, szum: 0.22, szpic: 0.45, dol: 0.9, los: l}));
        return cz;
      }
      cz.push(pien([[0, 0.095, KORA.brzozaDol], [0.07, 0.085, KORA.brzoza], [0.95, 0.02, KORA.brzoza]], 5, {wygiecie: -0.04}));
      cz.push(klab({c: [0.00, 0.905, 0.00], r: [0.50, 0.085, 0.50], sp: sp, szum: 0.22, szpic: 0.35, los: l, obrot: 0.2}));
      cz.push(klab({c: [0.26, 0.745, -0.10], r: [0.66, 0.075, 0.60], sp: sp, szum: 0.24, dol: 1.45, los: l, obrot: 1.5}));
      cz.push(klab({c: [-0.26, 0.60, 0.16], r: [0.70, 0.07, 0.64], sp: sp, szum: 0.24, dol: 1.55, los: l, obrot: 2.8}));
      return cz;
    },
    // Olsza czarna — prosty, ciemny pień do samego wierzchołka, korona wąska, stożkowato-jajowata (kłęby na osi pnia, coraz węższe).
    olsza: function (lekka, sp) {
      var l = generator(67), cz = []; sp *= 1.3;
      if (lekka) {
        cz.push(pien([[0, 0.09, KORA.olsza], [0.6, 0, KORA.olsza]], 3));
        cz.push(klab({c: [0, 0.69, 0], r: [1, 0.31, 1], sp: sp, szum: 0.14, szpic: 0.62, dol: 0.75, los: l}));
        return cz;
      }
      cz.push(pien([[0, 0.09, KORA.olsza], [0.6, 0.05, KORA.olsza]], 4));
      cz.push(klab({c: [0.04, 0.535, 0.00], r: [0.97, 0.125, 0.95], sp: sp, szum: 0.15, dol: 0.8, szpic: 0.30, los: l, obrot: 0.6}));
      cz.push(klab({c: [-0.05, 0.715, 0.04], r: [0.72, 0.115, 0.70], sp: sp, szum: 0.15, szpic: 0.35, los: l, obrot: 1.9}));
      cz.push(klab({c: [0.02, 0.885, 0.00], r: [0.44, 0.105, 0.44], sp: sp, szum: 0.14, szpic: 0.55, los: l, obrot: 3.0}));
      return cz;
    },
    // Wierzba (krzewiasta i drzewiasta nad wodą) — niska, szeroka, kilka kłębów prawie od ziemi.
    wierzba: function (lekka, sp) {
      var l = generator(71), cz = [];
      cz.push(pien([[0, 0.11, KORA.wierzba], [0.5, 0, KORA.wierzba]], 3));
      if (lekka) { cz.push(klab({c: [0, 0.62, 0], r: [1, 0.36, 1], sp: sp, szum: 0.22, dol: 0.85, los: l})); return cz; }
      cz.push(klab({c: [0.36, 0.70, 0.04], r: [0.62, 0.29, 0.58], sp: sp, szum: 0.18, dol: 0.9, los: l, obrot: 0.4}));
      cz.push(klab({c: [-0.40, 0.60, 0.22], r: [0.58, 0.27, 0.58], sp: sp, szum: 0.18, dol: 0.9, los: l, obrot: 1.7}));
      cz.push(klab({c: [-0.02, 0.54, -0.46], r: [0.54, 0.25, 0.50], sp: sp, szum: 0.18, dol: 0.9, los: l, obrot: 2.9}));
      return cz;
    },
    // Młodnik — młode drzewko (głównie sosna i brzoza z odnowień): gęsty, niski stożek od ziemi.
    mlodnik: function (lekka) {
      var l = generator(83), cz = [];
      cz.push(pietro({yg: 0.62, yd: 0.04, r: 1, boki: lekka ? 5 : 6, zab: 0.18, spod: false, los: l}));
      cz.push(pietro({yg: 1, yd: 0.36, r: 0.62, boki: lekka ? 5 : 6, zab: 0.18, spod: false, los: l, obrot: 0.6}));
      return cz;
    }
  };

  // ───────── gatunki ─────────
  // pokroj — klucz POKROJE (kilka gatunków dzieli bryłę i różni się barwą oraz rozmiarem: mniej osobnych siatek do rysowania)
  // lato / jesien — palety barw korony (RGB 0–1); barwa drzewa = losowa mieszanka dwóch sąsiednich barw palety
  // korona — udział wysokości korony w wysokości drzewa w bryle dla PD = 3 (zmierzony z geometrii; w naturze korona jest wyższa — patrz uwaga przy POKROJE)
  // promien(h) — typowy promień korony [m] dla drzewa o wysokości h [m] w zwartym drzewostanie
  // wys — typowa wysokość dojrzałego drzewa [m] (tylko do podglądu)
  var GATUNKI = {
    sosna: {nazwa: 'sosna zwyczajna', lac: 'Pinus sylvestris', pokroj: 'sosna', korona: 0.16, wys: 26, promien: function (h) { return 2.3 + 0.09 * h; },
      lato: [[0.20, 0.33, 0.19], [0.24, 0.38, 0.21], [0.27, 0.41, 0.22]], jesien: [[0.20, 0.32, 0.18], [0.24, 0.37, 0.20], [0.28, 0.40, 0.21]]},
    swierk: {nazwa: 'świerk pospolity', lac: 'Picea abies', pokroj: 'swierk', korona: 0.98, wys: 28, promien: function (h) { return 1.9 + 0.085 * h; },
      lato: [[0.11, 0.24, 0.15], [0.14, 0.28, 0.17], [0.16, 0.31, 0.18]], jesien: [[0.11, 0.24, 0.15], [0.14, 0.27, 0.16], [0.16, 0.30, 0.17]]},
    buk: {nazwa: 'buk zwyczajny', lac: 'Fagus sylvatica', pokroj: 'buk', korona: 0.45, wys: 29, promien: function (h) { return 2.6 + 0.16 * h; },
      lato: [[0.25, 0.44, 0.17], [0.30, 0.50, 0.18], [0.35, 0.55, 0.20]], jesien: [[0.48, 0.46, 0.16], [0.70, 0.53, 0.17], [0.68, 0.44, 0.15], [0.56, 0.34, 0.13]]},
    dab: {nazwa: 'dąb szypułkowy i bezszypułkowy', lac: 'Quercus robur, Q. petraea', pokroj: 'dab', korona: 0.44, wys: 25, promien: function (h) { return 3.0 + 0.18 * h; },
      lato: [[0.23, 0.38, 0.15], [0.27, 0.43, 0.16], [0.32, 0.47, 0.18]], jesien: [[0.36, 0.40, 0.15], [0.56, 0.44, 0.16], [0.60, 0.40, 0.15], [0.48, 0.31, 0.13]]},
    brzoza: {nazwa: 'brzoza brodawkowata', lac: 'Betula pendula', pokroj: 'brzoza', korona: 0.52, wys: 22, promien: function (h) { return 1.7 + 0.11 * h; },
      lato: [[0.38, 0.56, 0.22], [0.43, 0.61, 0.24], [0.48, 0.65, 0.27]], jesien: [[0.58, 0.60, 0.20], [0.80, 0.68, 0.18], [0.88, 0.74, 0.22]]},
    olsza: {nazwa: 'olsza czarna', lac: 'Alnus glutinosa', pokroj: 'olsza', korona: 0.56, wys: 21, promien: function (h) { return 1.9 + 0.11 * h; },
      lato: [[0.18, 0.34, 0.15], [0.21, 0.38, 0.16], [0.25, 0.42, 0.18]], jesien: [[0.20, 0.33, 0.14], [0.25, 0.37, 0.15], [0.31, 0.40, 0.16]]},   // olsza zrzuca liście zielone
    grab: {nazwa: 'grab zwyczajny', lac: 'Carpinus betulus', pokroj: 'buk', korona: 0.45, wys: 19, promien: function (h) { return 2.4 + 0.16 * h; },
      lato: [[0.27, 0.46, 0.18], [0.31, 0.50, 0.19], [0.35, 0.54, 0.21]], jesien: [[0.72, 0.56, 0.15], [0.82, 0.67, 0.18], [0.88, 0.74, 0.24]]},
    lipa: {nazwa: 'lipa drobnolistna', lac: 'Tilia cordata', pokroj: 'dab', korona: 0.44, wys: 24, promien: function (h) { return 2.8 + 0.16 * h; },
      lato: [[0.29, 0.48, 0.19], [0.33, 0.52, 0.20], [0.38, 0.56, 0.23]], jesien: [[0.78, 0.62, 0.16], [0.87, 0.72, 0.20], [0.92, 0.80, 0.28]]},
    jesion: {nazwa: 'jesion wyniosły', lac: 'Fraxinus excelsior', pokroj: 'olsza', korona: 0.56, wys: 26, promien: function (h) { return 2.2 + 0.13 * h; },
      lato: [[0.28, 0.45, 0.20], [0.32, 0.49, 0.22], [0.36, 0.53, 0.24]], jesien: [[0.46, 0.50, 0.20], [0.62, 0.60, 0.22], [0.74, 0.68, 0.26]]},
    wierzba: {nazwa: 'wierzby', lac: 'Salix sp.', pokroj: 'wierzba', korona: 0.59, wys: 11, promien: function (h) { return 2.2 + 0.22 * h; },
      lato: [[0.36, 0.48, 0.27], [0.42, 0.53, 0.31], [0.47, 0.57, 0.34]], jesien: [[0.50, 0.52, 0.24], [0.60, 0.58, 0.26], [0.68, 0.64, 0.30]]},
    mlodnik: {nazwa: 'młodnik (sosna, brzoza)', lac: '', pokroj: 'mlodnik', korona: 0.99, wys: 6, promien: function (h) { return 1.3 + 0.13 * h; },
      lato: [[0.27, 0.44, 0.20], [0.32, 0.49, 0.22], [0.37, 0.54, 0.25]], jesien: [[0.28, 0.42, 0.19], [0.40, 0.48, 0.20], [0.62, 0.56, 0.20]]}
  };

  // ───────── skład gatunkowy (udziały sumują się do 1) — uzasadnienie i źródła: status/watki/R-460-drzewa.md ─────────
  var SKLAD = {
    iglasty: {sosna: 0.80, swierk: 0.08, brzoza: 0.08, buk: 0.02, dab: 0.02},
    lisciasty: {buk: 0.50, dab: 0.17, brzoza: 0.10, grab: 0.08, olsza: 0.05, lipa: 0.03, swierk: 0.03, jesion: 0.02, sosna: 0.02},
    mieszany: {sosna: 0.40, buk: 0.22, brzoza: 0.12, dab: 0.10, swierk: 0.10, grab: 0.03, olsza: 0.03},
    brzeg: {olsza: 0.55, wierzba: 0.12, brzoza: 0.10, jesion: 0.08, dab: 0.07, lipa: 0.04, grab: 0.04},
    mlodnik: {mlodnik: 0.60, brzoza: 0.25, swierk: 0.15}
  };
  // Rodzaje zapisane w img/las.png: 0 sosna, 1 liściaste, 2 olcha/wierzba przy wodzie, 3 młodnik, 4 świerk.
  // Tu iglaste i liściaste są już rozdzielone w danych (barwa z ortofotomapy), więc rodzaj 0 nie dostaje buków, a rodzaj 1 — sosen.
  var RODZAJE = [
    {sosna: 0.94, brzoza: 0.06},
    {buk: 0.54, dab: 0.18, brzoza: 0.12, grab: 0.08, olsza: 0.03, lipa: 0.03, jesion: 0.02},
    SKLAD.brzeg,
    SKLAD.mlodnik,
    {swierk: 1}
  ];

  // Deterministyczny wybór gatunku. typ: nazwa z SKLAD, numer rodzaju 0–4 albo własny obiekt {gatunek: udział}.
  // i — numer drzewa; x, y — położenie w metrach (opcjonalne): sąsiednie drzewa częściej dostają ten sam gatunek (płaty ok. 60–120 m).
  function gatunekDla(typ, i, x, y) {
    var s = typeof typ === 'number' ? RODZAJE[Math.min(4, Math.max(0, typ | 0))] : typeof typ === 'string' ? SKLAD[typ] : typ;
    var u = los(i, 1);
    if (x !== undefined && y !== undefined) { u = szum2(x / 90, y / 90) * 2.6 + szum2(x / 31 + 40, y / 31 + 17) * 0.8 + u * 0.5; u -= Math.floor(u); }
    var suma = 0, n, ost = null;
    for (n in s) suma += s[n];
    u *= suma;
    for (n in s) { ost = n; if (u < s[n]) return n; u -= s[n]; }
    return ost;
  }

  // Deterministyczna barwa korony. pora: 'lato' | 'jesien'. cel: opcjonalna tablica [r,g,b] do wypełnienia.
  function barwa(nazwa, pora, i, cel) {
    var g = GATUNKI[nazwa] || GATUNKI.sosna, p = g[pora === 'jesien' ? 'jesien' : 'lato'];
    var t = los(i, 2) * (p.length - 1), a = Math.min(p.length - 2, Math.floor(t)), f = t - a, j = 0.90 + 0.20 * los(i, 5);
    cel = cel || [0, 0, 0];
    for (var k = 0; k < 3; k++) cel[k] = (p[a][k] + (p[a + 1][k] - p[a][k]) * f) * j;
    return cel;
  }

  // ───────── geometrie (z pamięcią) ─────────
  var pamiec = {};
  // pd — przewyższenie drzew w scenie (domyślnie 3, jak w modelu jeziora); dla pd = 1 kłęby są odpowiednio wyższe.
  function geometria(nazwa, wariant, pd) {
    var pk = POKROJE[nazwa] ? nazwa : (GATUNKI[nazwa] || GATUNKI.sosna).pokroj, lekka = wariant === 'lekka';
    pd = Math.min(4, Math.max(1, pd || 3));
    var kl = pk + (lekka ? '|l|' : '|p|') + pd;
    if (!pamiec[kl]) { pamiec[kl] = scal(POKROJE[pk](lekka, 0.84 * Math.pow(3 / pd, 0.75)), pk.length * 131 + (lekka ? 7 : 0)); pamiec[kl].name = 'drzewo-' + kl; }
    return pamiec[kl];
  }

  // Materiał: jak MeshLambertMaterial({vertexColors: true}), ale barwa instancji mnoży tylko koronę — pień zostaje w barwie kory
  // (inaczej biała brzoza byłaby zielona, a jesienią wszystkie pnie rude). Wymaga atrybutu „pien” z geometrii z tego pliku.
  function material(opcje) {
    var m = new THREE.MeshLambertMaterial(Object.assign({vertexColors: true}, opcje || {}));
    m.onBeforeCompile = function (sh) {
      sh.vertexShader = 'attribute float pien;\n' + sh.vertexShader.replace('#include <color_vertex>',
        '#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n\tvColor = vec3( 1.0 );\n#endif\n' +
        '#ifdef USE_COLOR\n\tvColor *= color;\n#endif\n' +
        '#ifdef USE_INSTANCING_COLOR\n\tvColor.xyz *= mix( instanceColor.xyz, vec3( 1.0 ), pien );\n#endif\n');
    };
    m.customProgramCacheKey = function () { return 'drzewa-pien'; };
    return m;
  }

  window.DRZEWA = {
    gatunki: GATUNKI, sklad: SKLAD, rodzaje: RODZAJE, pokroje: Object.keys(POKROJE),
    geometria: geometria, material: material, gatunekDla: gatunekDla, barwa: barwa, los: los, generator: generator
  };
})();
