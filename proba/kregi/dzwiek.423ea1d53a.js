/* Dźwięk „Kręgów”: tło epoki, muzyka i lektorka. Nic nie gra, zanim ktoś nie dotknie ekranu.
   Woda to prawdziwe nagranie z Jeziora Jasień; pozostałe źródła są w oknie „Skąd to wiemy”. */
'use strict';
const Dzwiek = (() => {
  // okresy pętli w sekundach (pliki mają zapas, więc pętla nie stuka)
  const OKRES = { woda: 7.7, wiatr: 16.8, lod: 22, ogien: 11.5, ptaki: 10.1, lsnienie: 12, taniec: 38.6 };
  const TLO = {
    dzis: { woda: .34, ptaki: .20 }, lod: { lod: .62, wiatr: .26 }, jezioro: { woda: .30, wiatr: .30, lod: .13 }, noc: { ogien: .62, wiatr: .20, woda: .10 },
    swit: { woda: .36, ptaki: .42 }, wies: { woda: .28, wiatr: .20 }, pola: { ptaki: .40, wiatr: .20, woda: .24 }, siec: { woda: .34 },
    pociag: { woda: .24, ptaki: .16 }, cisza: { wiatr: .42, woda: .26 }, lampki: { taniec: .62, woda: .30 }, dzis2: { woda: .36, ptaki: .36 },
    dom: { woda: .34, ptaki: .20 }, dno: { wiatr: .34, woda: .14 }, rejs: { woda: .46, ptaki: .16 }, nocleg: { woda: .36 }
  };
  const MUZYKA = { lod: 'm-lod', jezioro: 'm-lod', noc: 'm-lod', swit: 'm-ludzie', wies: 'm-ludzie', pola: 'm-ludzie', siec: 'm-ludzie', pociag: 'm-ludzie', dzis2: 'm-ludzie' };
  const FALA = { lod: 2, jezioro: 1, noc: 2, swit: 3, wies: 1, pola: 2, siec: 3, pociag: 1, cisza: 2, lampki: 3, dzis2: 1, koniec: 3 };                                              // którą falą przychodzi epoka
  const GLOSNOSC = { 'm-lod': .74, 'm-ludzie': .80 }, FINAL_OD = 53.4;           // od tej sekundy utwór się otwiera
  const WPADA = { kra: ['plusk', 1, .88], galaz: ['plusk2', .85, .9], ciezarek: ['plusk2', .95, 1], kropla: ['kropla', .95, .9], iskra: ['iskra', .8, 1], ptak2: ['plusk2', .8, 1.12] };
  const MASTER = .84; let K = null, sz = null, glosOn = true, cichoOn = false, wstrz = false, cel = null, muz = null, mowi = null, raz = null, szum = null, lsn = null;
  const surowe = {}, gotowe = {}, graja = {};

  const pobierz = n => surowe[n] || (surowe[n] = fetch((window.KREGI_PLIKI || {})[n] || n).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).catch(() => { delete surowe[n]; return null; }));
  const dek = n => gotowe[n] || (gotowe[n] = pobierz(n).then(b => b && K ? K.decodeAudioData(b.slice(0)) : null).then(b => { if (!b) delete gotowe[n]; return b; }).catch(() => { delete gotowe[n]; return null; }));
  const plik = n => `dzwiek/${n}.mp3`;
  const wez = v => { const g = K.createGain(); g.gain.value = v; return g; };
  const ku = (p, v, t, d) => { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + Math.max(.02, d)); };

  // przed pierwszym dotknięciem pobieramy tylko to, co zabrzmi od razu
  function przygotuj() { ['plusk', 'fala2', 'lod', 'wiatr', 'woda'].forEach(n => pobierz(plik(n))); ['lod-0', 'lod-1'].forEach(n => pobierz(`glos/${n}.mp3`)); }
  function start() {
    if (!K) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { K = new A({ latencyHint: 'playback' }); } catch (_) { return; }
      const ogr = K.createDynamicsCompressor(); ogr.threshold.value = -7; ogr.knee.value = 6; ogr.ratio.value = 10; ogr.attack.value = .003; ogr.release.value = .2; const gl = wez(cichoOn ? 0 : MASTER); gl.connect(ogr); ogr.connect(K.destination);
      sz = { gl, ogr, tlo: wez(1), muz: wez(1), fx: wez(1), glos: wez(glosOn ? 1 : 0) }; for (const n of ['tlo', 'muz', 'fx', 'glos']) sz[n].connect(gl); powietrze(); sesja();
      ['plusk', 'fala2', 'fala1', 'fala3', 'kropla', 'plusk2'].forEach(n => dek(plik(n)));
    }
    if (K.state !== 'running' && !wstrz) { const o = K.resume(); if (o && o.catch) o.catch(() => {}); }
  }
  // odrobina przestrzeni dla głosu: odbicie od wody i lasu, a nie studio
  function powietrze() { const n = Math.floor(K.sampleRate * .9), b = K.createBuffer(2, n, K.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .32; d[i] = i < K.sampleRate * .012 ? 0 : y * Math.exp(-6.2 * i / n); } } const v = K.createConvolver(); v.buffer = b; const g = wez(.13); sz.glos.connect(v); v.connect(g); g.connect(sz.gl); }
  // telefon wyciszony przełącznikiem: z lektorką gramy jak film, bez niej uszanujemy ciszę
  function sesja() { try { if (navigator.audioSession) navigator.audioSession.type = glosOn && !cichoOn ? 'playback' : 'ambient'; } catch (_) {} }

  function raz1(n, moc, o = {}) {
    if (!K) return null; const h = { stop: false }; dek(plik(n)).then(b => {
      if (!b || h.stop) return; const s = K.createBufferSource(), g = wez(moc); s.buffer = b; s.playbackRate.value = o.tempo || 1; s.connect(g); g.connect(o.szyna || sz.fx); s.start(K.currentTime + (o.op || 0)); h.s = s; h.g = g; s.onended = () => g.disconnect();
    }); h.wycisz = d => { h.stop = true; if (h.g) { ku(h.g.gain, 0, K.currentTime, d); try { h.s.stop(K.currentTime + d + .05); } catch (_) {} } }; return h;
  }
  function plusk(sila, co) {
    if (!K) return; const w = WPADA[co]; if (w) { raz1(w[0], w[1], { tempo: w[2] }); return; }
    if (sila >= .95) raz1('plusk', .95); else if (sila >= .5) raz1('plusk2', sila); else raz1('kropla', .45, { tempo: .85 + Math.random() * .4 });
  }
  function rzut(moc = .07) {                                                    // cichy świst w locie
    if (!K) return; if (!szum) { szum = K.createBuffer(1, K.sampleRate, K.sampleRate); const d = szum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = K.createBufferSource(), f = K.createBiquadFilter(), g = wez(0), t = K.currentTime; s.buffer = szum; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(1500, t + .34); f.frequency.linearRampToValueAtTime(620, t + .92); g.gain.linearRampToValueAtTime(moc, t + .28); g.gain.linearRampToValueAtTime(0, t + .92); s.connect(f); f.connect(g); g.connect(sz.fx); s.start(t); s.stop(t + .95);
  }

  // ---------- tło epoki ----------
  function wlacz(n, moc, op, d, wzlot) {
    let q = graja[n]; const t = K.currentTime; if (q) { q.moc = moc; if (q.g) { q.g.gain.cancelScheduledValues(t); q.g.gain.setValueAtTime(q.g.gain.value, t); q.g.gain.linearRampToValueAtTime(moc, t + op + d); } return q; }
    q = graja[n] = { moc, s: [], od: t + op, d, wzlot }; dek(plik(n)).then(b => {
      if (!b || graja[n] !== q) return; const u = K.currentTime, p = Math.max(u, q.od); q.g = wez(0); q.g.gain.setValueAtTime(0, p); q.g.gain.linearRampToValueAtTime(q.moc * (q.wzlot || 1), p + q.d); if (q.wzlot) q.g.gain.linearRampToValueAtTime(q.moc, p + q.d + 1.6); q.g.connect(sz.tlo);
      const glosy = n === 'woda' ? [[1, -.55], [.86, .55]] : [[1, 0]];               // woda w dwóch tempach, żeby pętla się nie powtarzała
      for (const [tempo, pan] of glosy) { const s = K.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = n === 'taniec' ? 0 : .3; s.loopEnd = s.loopStart + OKRES[n]; s.playbackRate.value = tempo; if (pan && K.createStereoPanner) { const w = K.createStereoPanner(); w.pan.value = pan; s.connect(w); w.connect(q.g); } else s.connect(q.g); s.start(p, n === 'taniec' ? 0 : .3 + Math.random() * OKRES[n]); q.s.push(s); }
    }); return q;
  }
  function wylacz(n, op, d) { const q = graja[n]; if (!q) return; delete graja[n]; if (!q.g) return; const t = K.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setValueAtTime(q.g.gain.value, t); q.g.gain.setValueAtTime(q.g.gain.value, t + op); q.g.gain.linearRampToValueAtTime(0, t + op + d); for (const s of q.s) try { s.stop(t + op + d + .1); } catch (_) {} }
  function otoczenie(id, op = 0, d = 2.4) { if (!K) return; cel = id; const p = TLO[id] || {}; for (const n of Object.keys(graja)) if (!(n in p)) wylacz(n, op * .4, d); let pierwszy = true; for (const n in p) { wlacz(n, p[n], op, d, op && pierwszy ? 1.7 : 0); pierwszy = false; } }

  // ---------- muzyka ----------
  function muzyka(n, op = 0, od = 0, d = 3) {
    if (!K || (muz && muz.n === n && !od) || (!muz && !n)) return; const t = K.currentTime; if (muz) { const m = muz; m.koniec = true; if (m.g) { ku(m.g.gain, 0, t, 2.8); try { m.s.stop(t + 3); } catch (_) {} } if (m.n !== n) delete gotowe[plik(m.n)]; } muz = null; if (!n) return;
    const m = muz = { n, od }; dek(plik(n)).then(b => {
      if (!b || muz !== m) return; const p = K.currentTime + op, s = K.createBufferSource(); m.g = wez(0); s.buffer = b; m.g.gain.setValueAtTime(0, p); m.g.gain.linearRampToValueAtTime(GLOSNOSC[n], p + d); s.connect(m.g); m.g.connect(sz.muz); m.s = s; m.t0 = p; s.start(p, od);
      s.onended = () => { if (muz === m && !m.koniec) { muz = null; if (MUZYKA[cel] === n && cel !== 'dzis2') muzyka(n, 4); } };
    });
  }

  // ---------- przejście przez falę i kolejne epoki ----------
  function fala(id) {
    if (!K) return; if (id === 'koniec') { raz1('fala3', .6); return; } raz1('fala' + (FALA[id] || 1), .52, { tempo: .94 + Math.random() * .12 }); if (raz) { raz.wycisz(1.2); raz = null; } if (lsn && id !== 'siec') { wylacz('lsnienie', 0, 1.2); lsn = null; } otoczenie(id, .7, 2.0);
    if (id === 'dzis2') muzyka('m-ludzie', .4, muz ? 0 : 43.6, 4); else muzyka(MUZYKA[id] || null, 1.2);
    if (id === 'pociag') raz = raz1('pociag', .72, { op: 1.5 }); if (id === 'cisza') dek(plik('taniec')); if (id === 'cisza' || id === 'lampki') pobierz(plik('m-ludzie')); if (id === 'jezioro') ['ogien', 'iskra', 'ptaki'].forEach(n => pobierz(plik(n))); if (id === 'noc') pobierz(plik('m-ludzie')); if (id === 'pola') pobierz(plik('lsnienie')); if (id === 'siec') pobierz(plik('pociag'));
  }
  function glosy(klucz, ile) { for (let i = 0; i < ile; i++) { const p = `glos/${klucz}-${i}.mp3`; K && glosOn ? dek(p) : pobierz(p); } }
  function tlo(id) { if (id && K && cel !== id) { otoczenie(id); muzyka(MUZYKA[id] || null); } }
  function final() { if (!K) return; const p = muz && muz.g ? K.currentTime - muz.t0 + muz.od : -99; if (muz && muz.n === 'm-ludzie' && Math.abs(p - FINAL_OD) < 4.5) return; muzyka('m-ludzie', 0, FINAL_OD, .8); }

  // ---------- lektorka ----------
  function przygas(b) { const t = K.currentTime; sz.muz.gain.setTargetAtTime(b ? .42 : 1, t, b ? .12 : .6); sz.tlo.gain.setTargetAtTime(b ? .66 : 1, t, b ? .12 : .55); }
  function milcz() { if (!K || !mowi) return; const m = mowi; mowi = null; if (m.s) { ku(m.g.gain, 0, K.currentTime, .25); try { m.s.stop(K.currentTime + .3); } catch (_) {} } przygas(false); }
  function mow(klucz, nr) {
    if (!K) return; if (mowi) { const m = mowi; mowi = null; if (m.s) { ku(m.g.gain, 0, K.currentTime, .12); try { m.s.stop(K.currentTime + .15); } catch (_) {} } } if (!glosOn) return;
    const m = mowi = {}, t0 = K.currentTime; dek(`glos/${klucz}-${nr}.mp3`).then(b => { if (!b || mowi !== m || !glosOn || K.currentTime - t0 > .7) return; const s = m.s = K.createBufferSource(); m.g = wez(1); s.buffer = b; s.connect(m.g); m.g.connect(sz.glos); przygas(true); s.start(); s.onended = () => { if (mowi === m) { mowi = null; przygas(false); } }; });
  }
  function glos(b) { glosOn = b; sesja(); if (!K) return; ku(sz.glos.gain, b ? 1 : 0, K.currentTime, .15); if (!b) przygas(false); }
  function cisza(b) { cichoOn = b; sesja(); if (K) ku(sz.gl.gain, b ? 0 : MASTER, K.currentTime, .2); }
  function pauza(b) { wstrz = b; if (!K) return; const o = b ? K.suspend() : K.resume(); if (o && o.catch) o.catch(() => {}); }
  // blask z legendy: im głębiej, tym niższy ton
  function blask(sila, glebokosc) { if (!K || cel !== 'siec' || (!lsn && sila < .03)) return; if (!lsn) lsn = wlacz('lsnienie', .001, 0, .1); if (!lsn.g) return; const t = K.currentTime; lsn.g.gain.setTargetAtTime(Math.max(.0001, sila * .30), t, .18); for (const s of lsn.s) s.playbackRate.setTargetAtTime(1.16 - .42 * Math.min(1, glebokosc / 21), t, .25); }

  return { przygotuj, start, plusk, fala, rzut, spada: () => rzut(.04), mow, milcz, glosy, tlo, pauza, glos, cisza, final, blask, stan: () => ({ K, sz, cel, muz: muz && muz.n, graja: Object.keys(graja), mowi: !!mowi }) };
})();
