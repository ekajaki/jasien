// Intro „O jeziorze” – plik składa skrypty/wydanie_www.py ze strona/index.html (INTRO:TRESC … INTRO:KONIEC). Nie edytować tutaj.
document.body.insertAdjacentHTML("afterbegin","<style>#intro{--in-akcent:#bb4a1c;--in-jasny:#ffc9a8;--in-noc:#0b1c2e;--in-mgla:rgba(255,255,255,.86);--in-bok:max(20px,env(safe-area-inset-left,0px));--in-gora:max(10px,env(safe-area-inset-top,0px));--in-dol:max(14px,env(safe-area-inset-bottom,0px));position:fixed;inset:0;z-index:5000;background:var(--in-noc);color:#fff;font:400 18px/1.4 \"Alegreya Sans\",\"Segoe UI\",system-ui,sans-serif;-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent;overflow:hidden;overscroll-behavior:contain;transition:opacity .45s ease}#intro[hidden]{display:none}#intro.in-wyjscie{opacity:0;pointer-events:none}#intro *{box-sizing:border-box}#intro p,#intro h1,#intro h2,#intro ul{margin:0}#intro button{font:inherit;color:inherit;cursor:pointer}#intro :focus-visible{outline:3px solid var(--in-jasny);outline-offset:2px}#in-kadr{position:absolute;inset:0;overflow:hidden;background:#27598f center/cover no-repeat;user-select:none;-webkit-user-select:none;touch-action:manipulation;outline:0}#intro .in-obraz{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 38%;display:block}#in-plakat{transform-origin:50% 36%;opacity:0;transition:opacity .2s ease}#in-plakat.in-jest{opacity:1}#in-film{opacity:0;transition:opacity .9s ease}.in-gra #in-film{opacity:1}.in-bezfilmu #in-plakat{animation:in-zblizenie 40s ease-in-out infinite alternate}@keyframes in-zblizenie{from{transform:scale(1)}to{transform:scale(1.07)}}#intro .in-dron{position:absolute;inset:0;overflow:hidden;opacity:0;transition:opacity 1.1s ease;background:#1b2836}#intro .in-dron img{position:absolute;top:0;left:50%;height:100%;width:auto;max-width:none;transform:translateX(calc(var(--od) * -1%));will-change:transform}#in-d2{--od:31;--do:41}#in-d3{--od:43;--do:50}[data-scena=\"1\"] #in-d2,[data-scena=\"2\"] #in-d3{opacity:1}[data-scena=\"1\"] #in-d2 img,[data-scena=\"2\"] #in-d3 img{animation:in-lot 10s ease-out forwards}@keyframes in-lot{from{transform:translateX(calc(var(--od) * -1%))}to{transform:translateX(calc(var(--do) * -1%))}}@keyframes in-lot-poziomo{from{transform:translateY(-53%)}to{transform:translateY(-47%)}}@keyframes in-lot-poziomo-dol{from{transform:translateY(-52%)}to{transform:translateY(-59%)}}#intro .in-cien{position:absolute;left:0;right:0;pointer-events:none}#intro .in-cien.g{top:0;height:34%;background:linear-gradient(rgba(6,20,38,.62),rgba(6,20,38,0))}#intro .in-cien.d{bottom:0;height:72%;background:linear-gradient(rgba(6,20,38,0),rgba(6,20,38,.5) 34%,rgba(6,20,38,.86) 70%,rgba(6,20,38,.94))}#intro [data-scena=\"-1\"] .in-cien.g{height:46%;background:linear-gradient(rgba(6,20,38,.66),rgba(6,20,38,.34) 55%,rgba(6,20,38,0))}#intro [data-scena=\"-1\"] .in-cien.d{height:50%}#intro [data-scena=\"1\"] .in-cien.d{height:62%}#intro [data-scena=\"2\"] .in-cien.g{height:40%;background:linear-gradient(rgba(6,20,38,.8),rgba(6,20,38,.5) 60%,rgba(6,20,38,0))}#intro [data-scena=\"2\"] .in-cien.d{height:44%}#intro [data-scena=\"3\"] .in-cien.d{height:92%;background:linear-gradient(rgba(6,20,38,0),rgba(6,20,38,.62) 30%,rgba(6,20,38,.88) 60%,rgba(6,20,38,.95))}#intro .in-gora{position:absolute;top:0;left:0;right:0;padding:var(--in-gora) var(--in-bok) 0;z-index:5}#intro .in-pasek{display:flex;gap:5px;height:3px}#intro .in-pasek i{flex:1;background:rgba(255,255,255,.34);border-radius:2px;overflow:hidden}#intro .in-pasek b{display:block;height:100%;width:100%;background:#fff;transform:scaleX(0);transform-origin:0 50%}#intro .in-rzad{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;min-height:48px}#intro .in-marka{font:700 .95rem/1 \"Alegreya\",Georgia,serif;letter-spacing:.02em;text-shadow:0 1px 6px rgba(0,0,0,.5)}#intro .in-prawa{display:flex;align-items:center;gap:6px;margin-right:-8px}#intro .in-okr{min-width:48px;min-height:48px;border:0;border-radius:999px;background:rgba(6,20,38,.55);display:inline-flex;align-items:center;justify-content:center;padding:0 14px;font-weight:700;font-size:1rem}#intro #in-glosnik{padding:0;width:48px}#intro #in-glosnik svg{width:24px;height:24px}#intro #in-glosnik .in-fale,#intro #in-glosnik[aria-pressed=\"true\"] .in-krzyz{display:none}#intro #in-glosnik[aria-pressed=\"true\"] .in-fale{display:inline}#intro [data-scena=\"-1\"] .in-pasek,#intro [data-scena=\"-1\"] #in-glosnik,#intro [data-scena=\"-1\"] .in-marka{visibility:hidden}#intro .in-tresc{position:absolute;left:0;right:0;bottom:0;padding:0 var(--in-bok) calc(var(--in-dol) + 26px);z-index:3;opacity:0;visibility:hidden;transition:opacity .5s ease,visibility 0s .5s;pointer-events:none}#intro .in-tresc.in-teraz{opacity:1;visibility:visible;transition:opacity .5s ease;pointer-events:auto}#intro .in-tresc:not(#in-start)>*{opacity:0;transform:translateY(14px)}#intro .in-tresc.in-teraz:not(#in-start)>*{animation:in-wejscie .9s cubic-bezier(.2,.7,.2,1) both}#intro .in-tresc.in-teraz>:nth-child(2){animation-delay:.25s}#intro .in-tresc.in-teraz>:nth-child(3){animation-delay:.6s}#intro .in-tresc.in-teraz>:nth-child(4){animation-delay:.9s}@keyframes in-wejscie{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}#intro .in-etap{font:700 .875rem/1.2 \"Alegreya Sans\",\"Segoe UI\",system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--in-jasny);margin-bottom:10px}#intro .in-zdanie{font:700 clamp(1.7rem,7.7vw,2.45rem)/1.12 \"Alegreya\",Georgia,\"Times New Roman\",serif;text-wrap:balance;text-shadow:0 1px 14px rgba(4,14,28,.55);max-width:17em;color:#fff}#intro .in-dopow{font-size:1.125rem;line-height:1.4;color:var(--in-mgla);margin-top:12px;max-width:27em;text-wrap:pretty;text-shadow:0 1px 8px rgba(4,14,28,.6)}#intro .in-podpis{font-size:.875rem;line-height:1.3;color:var(--in-mgla);margin-top:8px;text-shadow:0 1px 6px rgba(4,14,28,.7)}#intro #in-start{top:0;display:flex;flex-direction:column;justify-content:space-between;padding-top:calc(var(--in-gora) + 62px)}#intro #in-start h1{font:700 clamp(2.6rem,13vw,4rem)/1 \"Alegreya\",Georgia,\"Times New Roman\",serif;letter-spacing:-.01em;text-shadow:0 2px 18px rgba(4,14,28,.5);color:#fff}#intro #in-start .in-pod{font-size:1.125rem;margin-top:12px;max-width:19em;color:#fff;text-shadow:0 1px 8px rgba(4,14,28,.7)}#intro .in-guziki{display:grid;gap:10px}#intro .in-guzik{min-height:54px;border:0;border-radius:12px;padding:10px 18px;font-weight:700;font-size:1.125rem;background:var(--in-akcent);color:#fff;box-shadow:0 6px 22px rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;gap:8px;text-align:center}#intro .in-guzik.in-drugi{background:rgba(6,20,38,.6);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.75)}#intro .in-guziki small{text-wrap:balance;font-size:.875rem;color:var(--in-mgla);text-align:center;margin-top:2px}#intro #in-s3{top:0;display:flex;flex-direction:column;justify-content:space-between;padding-top:calc(var(--in-gora) + 66px)}#intro #in-s3 .in-dopow{margin-top:10px;font-size:1.0625rem}#intro .in-liczby{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:0;list-style:none}#intro .in-liczby li{background:rgba(6,20,38,.66);border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:8px 4px 7px;text-align:center}#intro .in-liczby b{display:block;font:700 1.45rem/1 \"Alegreya\",Georgia,serif;font-variant-numeric:tabular-nums;white-space:nowrap}#intro .in-liczby span{display:block;font-size:.875rem;line-height:1.15;color:var(--in-mgla);margin-top:4px}#intro .in-kafle{display:grid;gap:8px;margin-top:14px}#intro .in-kafel{display:grid;grid-template-columns:1fr auto;align-items:center;column-gap:10px;min-height:58px;padding:8px 14px;border-radius:12px;background:rgba(6,20,38,.62);border:1px solid rgba(255,255,255,.26);color:#fff;text-align:left;width:100%}#intro a.in-kafel{text-decoration:none}#intro .in-kafel b{font:700 1.25rem/1.1 \"Alegreya\",Georgia,serif}#intro .in-kafel span{grid-column:1;font-size:.9375rem;line-height:1.2;color:var(--in-mgla)}#intro .in-kafel i{grid-column:2;grid-row:1 / span 2;font-style:normal;font-size:1.5rem;color:var(--in-jasny)}#intro #in-s4 .in-guzik{margin-top:12px;width:100%}@media (orientation:portrait) and (max-height:600px){#intro #in-s3 .in-podpis{display:none}}@media (orientation:landscape) and (max-height:520px){#intro .in-obraz{object-position:50% 30%}#intro .in-dron img{top:50%;left:0;width:100%;height:auto;transform:translateY(-50%)}[data-scena=\"1\"] #in-d2 img{animation-name:in-lot-poziomo}[data-scena=\"2\"] #in-d3 img{animation-name:in-lot-poziomo-dol}#intro #in-kadr .in-cien.d{height:100%;background:linear-gradient(90deg,rgba(6,20,38,.88),rgba(6,20,38,.62) 45%,rgba(6,20,38,0) 78%)}#intro [data-scena=\"2\"] .in-cien.g{height:34%}#intro .in-tresc{right:auto;width:min(64%,34rem);padding-bottom:calc(var(--in-dol) + 14px)}#intro .in-zdanie{font-size:clamp(1.45rem,4vw,1.9rem)}#intro .in-dopow{font-size:1rem;margin-top:8px}#intro .in-etap{margin-bottom:6px}#intro #in-start{width:min(60%,30rem);padding-top:calc(var(--in-gora) + 14px)}#intro #in-start h1{font-size:clamp(2.2rem,6.5vw,3rem)}#intro #in-start .in-pod{font-size:1rem;margin-top:6px}#intro .in-guzik{min-height:48px;font-size:1rem}#intro .in-guziki small{display:none}#intro .in-liczby b{font-size:1.2rem}#intro .in-liczby li{padding:5px 4px}#intro #in-s4{width:min(92%,48rem)}#intro .in-kafle{grid-template-columns:repeat(2,1fr);margin-top:8px}#intro .in-kafel{min-height:52px;padding:6px 10px}#intro .in-kafel b{font-size:1.1rem}#intro .in-kafel span{font-size:.875rem}#intro #in-s4 .in-guzik{margin-top:8px;width:auto;display:inline-flex;padding:8px 28px}#intro #in-s3{justify-content:flex-end;gap:8px;padding-top:0;width:min(70%,36rem)}#intro #in-s3 .in-zdanie{max-width:none;font-size:clamp(1.3rem,3.6vw,1.7rem)}#intro #in-s3 .in-podpis,#intro #in-s3 .in-etap{display:none}#intro #in-s3 .in-dopow{margin-top:6px;font-size:.9375rem}}@media (min-width:700px) and (min-height:521px){#intro{background:rgba(7,18,32,.84)}#in-kadr{inset:auto;top:50%;left:50%;height:min(100% - 32px,900px);aspect-ratio:9/16;transform:translate(-50%,-50%);border-radius:22px;box-shadow:0 30px 80px rgba(0,0,0,.55)}#intro .in-zdanie{font-size:clamp(1.7rem,3.6vh,2.3rem)}#intro #in-start h1{font-size:clamp(2.8rem,7vh,3.8rem)}}@media (prefers-reduced-motion:reduce){#intro,#in-plakat{transition:none}#intro .in-tresc>*{transform:none!important}@keyframes in-wejscie{from{opacity:0}to{opacity:1}}#intro .in-dron img{animation:none!important}.in-bezfilmu #in-plakat{animation-duration:80s}}<\/style><div id=\"intro\" hidden role=\"dialog\" aria-modal=\"true\" aria-label=\"O jeziorze – wprowadzenie\"><div class=\"in-bezfilmu\" id=\"in-kadr\" data-scena=\"-1\" tabindex=\"-1\"><img class=\"in-obraz\" id=\"in-plakat\" width=\"720\" height=\"1280\" alt=\"Spokojna tafla jeziora, pośrodku mała wyspa porośnięta drzewami\" decoding=\"async\"><video class=\"in-obraz\" id=\"in-film\" muted playsinline loop preload=\"none\" aria-hidden=\"true\" tabindex=\"-1\" disablepictureinpicture><\/video><div class=\"in-dron\" id=\"in-d2\" aria-hidden=\"true\"><img alt=\"\" width=\"1956\" height=\"1100\" decoding=\"async\"><\/div><div class=\"in-dron\" id=\"in-d3\" aria-hidden=\"true\"><img alt=\"\" width=\"1956\" height=\"1100\" decoding=\"async\"><\/div><div class=\"in-cien g\"><\/div><div class=\"in-cien d\"><\/div><div class=\"in-gora\"><div class=\"in-pasek\" id=\"in-pasek\" aria-hidden=\"true\"><i><b><\/b><\/i><i><b><\/b><\/i><i><b><\/b><\/i><i><b><\/b><\/i><\/div><div class=\"in-rzad\"><span class=\"in-marka\">Jezioro Jasień<\/span><span class=\"in-prawa\"><button type=\"button\" class=\"in-okr\" id=\"in-glosnik\" aria-pressed=\"false\" aria-label=\"Dźwięk jeziora\" title=\"Dźwięk: włącz / wyłącz\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z\" fill=\"currentColor\"/><g class=\"in-fale\"><path d=\"M15.5 9a4 4 0 0 1 0 6\"/><path d=\"M18 6.5a7.5 7.5 0 0 1 0 11\"/><\/g><g class=\"in-krzyz\"><path d=\"M16 9.5l5 5M21 9.5l-5 5\"/><\/g><\/svg><\/button><button type=\"button\" class=\"in-okr\" id=\"in-pomin\">Pomiń ›<\/button><\/span><\/div><\/div><section class=\"in-tresc in-teraz\" id=\"in-start\" data-nr=\"-1\"><div><h1>Jezioro Jasień<\/h1><p class=\"in-pod\">Skąd się wzięło i co na nim zobaczysz. Opowieść trwa niecałe pół minuty.<\/p><\/div><div class=\"in-guziki\"><button type=\"button\" class=\"in-guzik\" id=\"in-z-dzwiekiem\">🔊 Włącz dźwięk i płyń<\/button><button type=\"button\" class=\"in-guzik in-drugi\" id=\"in-bez-dzwieku\">Bez dźwięku<\/button><small>Na filmie: Pierwsza wyspa. Ptaki nagrane nad wodą razem z filmem.<\/small><\/div><\/section><div aria-live=\"polite\"><section class=\"in-tresc\" id=\"in-s1\" data-nr=\"0\" aria-hidden=\"true\"><p class=\"in-etap\">O co tu chodzi<\/p><h2 class=\"in-zdanie\">To jezioro wyżłobiła woda płynąca pod lądolodem.<\/h2><p class=\"in-dopow\">Stąd jego kształt: długa, głęboka rynna wyryta pod lodem.<\/p><\/section><section class=\"in-tresc\" id=\"in-s2\" data-nr=\"1\" aria-hidden=\"true\"><p class=\"in-etap\">Kiedy to się zaczęło<\/p><h2 class=\"in-zdanie\">Ta historia ma ponad 15 tysięcy lat.<\/h2><p class=\"in-dopow\">Gdy lód stopniał, rynnę wypełniła woda. Ponad 15 tysięcy lat temu stała 3,3 m wyżej niż dziś. Sama rynna jest jeszcze starsza.<\/p><\/section><section class=\"in-tresc\" id=\"in-s3\" data-nr=\"2\" aria-hidden=\"true\"><div><p class=\"in-etap\">Co tu jest dziś<\/p><h2 class=\"in-zdanie\">Las, woda i ani jednej motorówki.<\/h2><\/div><div><ul class=\"in-liczby\"><li><b>8<\/b><span>wysp<\/span><\/li><li><b>26,3 km<\/b><span>brzegu, bez wysp<\/span><\/li><li><b>32,2 m<\/b><span>największa głębokość<\/span><\/li><\/ul><p class=\"in-dopow\">575 hektarów wody. Na pierwszym planie Wyspa z kutrem, przy jej brzegu leży wrak kutra rybackiego.<\/p><p class=\"in-podpis\">Dalej Jasień Północny z Pierwszą i Drugą wyspą.<\/p><\/div><\/section><section class=\"in-tresc\" id=\"in-s4\" data-nr=\"3\" aria-hidden=\"true\"><p class=\"in-etap\">Co możesz zrobić<\/p><h2 class=\"in-zdanie\">Wybierz, od czego zaczniesz.<\/h2><nav class=\"in-kafle\" aria-label=\"Części strony\"><button type=\"button\" class=\"in-kafel\" data-tryb=\"rejs\"><b>Rejs<\/b><span>Jezioro do opłynięcia kajakiem.<\/span><i aria-hidden=\"true\">›<\/i><\/button><button type=\"button\" class=\"in-kafel\" data-tryb=\"glebiny\"><b>Głębiny<\/b><span>Co kryje dno: głębiny, górki i tonie rybackie.<\/span><i aria-hidden=\"true\">›<\/i><\/button><button type=\"button\" class=\"in-kafel\" data-tryb=\"wyspy\"><b>Osiem wysp<\/b><span>Wrak kutra, kormorany, pomnikowe dęby — odkryj wszystkie.<\/span><i aria-hidden=\"true\">›<\/i><\/button><a class=\"in-kafel\" href=\"kregi/\"><b>Podróż w czasie<\/b><span>Rzuć kamień do wody i zobacz jezioro sprzed wieków.<\/span><i aria-hidden=\"true\">›<\/i><\/a><\/nav><button type=\"button\" class=\"in-guzik\" id=\"in-wyplywamy\" data-tryb=\"rejs\" data-od-poczatku>Wypływamy<\/button><\/section><\/div><\/div><\/div>");
(function () {
'use strict';
var el = document.getElementById('intro'); if (!el) return;
var Z = window.JASIEN_INTRO || {plakat: 'intro/plakat.webp', plakatZapas: 'intro/plakat.jpg', film: 'intro/film.mp4', dron: ['intro/dron-wyspy.webp', 'intro/dron-kuter.webp'],
dzwiek: {ptaki: 'intro/ptaki.mp3', woda: null, drzewa: null}};
var CZASY = [5000, 6500, 6500, 6000];
var DZ = Z.dzwiek || {};
var WARSTWY = [
{id: 'ptaki',  src: DZ.ptaki || null,  glosnosc: 0.9, okres: 11.0, od: 0.1},
{id: 'woda',   src: DZ.woda || null,   glosnosc: 0.5, okres: 0,    od: 0},
{id: 'drzewa', src: DZ.drzewa || null, glosnosc: 0.4, okres: 0,    od: 0}
];
var GLOSNOSC = 0.85, WEJSCIE_S = 1.6, WYJSCIE_S = 0.5, PAMIEC = 'jasien-bieg';
var kadr = document.getElementById('in-kadr'), film = document.getElementById('in-film'), plakat = document.getElementById('in-plakat');
var sekcje = [].slice.call(el.querySelectorAll('.in-tresc')), wypelnienia = [].slice.call(el.querySelectorAll('#in-pasek b')), drony = [].slice.call(el.querySelectorAll('.in-dron img'));
var bGlos = document.getElementById('in-glosnik');
var mq = function (q) { return window.matchMedia && matchMedia(q).matches; };
var spokojnie = mq('(prefers-reduced-motion: reduce)');
var lacze = navigator.connection || {};
var oszczednie = !!lacze.saveData || /(^|-)2g$/.test(lacze.effectiveType || '') || mq('(prefers-reduced-data: reduce)');
var bezFilmu = spokojnie || oszczednie;
var wWydaniu = !!window.JASIEN_INTRO;
function zasob(adres) {
var pelny = new URL(adres, location.href).href;
var zPamieci = window.caches ? caches.match(pelny, {ignoreVary: true}).catch(function () { return null; }) : Promise.resolve(null);
return zPamieci.then(function (r) {
if (r) return r; if (navigator.onLine === false || !window.fetch) return null;
return fetch(pelny, {priority: 'low'}).then(function (o) {
if (!o.ok || o.status !== 200) return null;
if (wWydaniu && window.caches) { var kopia = o.clone(); caches.open(PAMIEC).then(function (c) { return c.put(pelny, kopia); }).catch(function () {}); }
return o;
}).catch(function () { return null; });
});
}
function jakoAdres(adres, typ) { return zasob(adres).then(function (r) { return r ? r.blob() : null; }).then(function (b) { return b ? URL.createObjectURL(typ ? new Blob([b], {type: typ}) : b) : null; }); }
var plakatZadany = false;
function plakatLaduj() {
if (plakatZadany) return; plakatZadany = true;
if (Z.lq) kadr.style.backgroundImage = 'url(' + Z.lq + ')';
plakat.addEventListener('load', function () { plakat.classList.add('in-jest'); });
plakat.addEventListener('error', function () { if (Z.plakatZapas && plakat.getAttribute('src') !== Z.plakatZapas && navigator.onLine !== false) plakat.src = Z.plakatZapas; }, {once: true});
try { plakat.fetchPriority = 'high'; } catch (e) {}
if (navigator.onLine === false) jakoAdres(Z.plakat).then(function (u) { if (u) plakat.src = u; }); else plakat.src = Z.plakatMaly || Z.plakat;
}
var plakatPelny = false;
function plakatDoPelnego() {
if (plakatPelny || !Z.plakatMaly || navigator.onLine === false) return; plakatPelny = true;
var im = new Image(); im.onload = function () { plakat.src = Z.plakat; }; im.src = Z.plakat;
}
var filmStan = 0;
function filmGraj() { if (filmStan !== 2 || !otwarte || pauza || document.hidden) return; var p = film.play(); if (p && p.catch) p.catch(function () {}); }
function filmStart() {
if (bezFilmu) return null; if (filmStan === 2) { filmGraj(); return null; } if (filmStan === 1) return null; filmStan = 1;
return jakoAdres(Z.film, 'video/mp4').then(function (u) {
if (!u) { filmStan = -1; return; }
film.muted = true; film.setAttribute('muted', '');
film.addEventListener('playing', function () { kadr.classList.add('in-gra'); kadr.classList.remove('in-bezfilmu'); });
film.addEventListener('error', function () { filmStan = -1; kadr.classList.remove('in-gra'); kadr.classList.add('in-bezfilmu'); });
film.src = u; filmStan = 2; filmGraj();
});
}
function dronLaduj(i) { var d = drony[i]; if (!d || d.getAttribute('data-stan')) return; d.setAttribute('data-stan', '1'); jakoAdres(Z.dron[i]).then(function (u) { if (u) d.src = u; else d.removeAttribute('data-stan'); }); }
var ciezkiePoszly = false;
function ciezkie(odRazu) {
if (!otwarte) return; var reszta = function () { if (otwarte && !oszczednie) { Dzwiek.przygotuj(); dronLaduj(0); dronLaduj(1); } };
if (odRazu) reszta();
if (ciezkiePoszly) return; ciezkiePoszly = true;
plakatDoPelnego(); var f = filmStart(); if (!odRazu) { if (f) f.then(reszta); else reszta(); }
}
function ciezkiePoStronie() {
var go = function () { setTimeout(function () { (window.requestIdleCallback || function (g) { setTimeout(g, 200); })(function () { ciezkie(false); }, {timeout: 3000}); }, 400); };
if (document.readyState === 'complete') go(); else addEventListener('load', go, {once: true});
}
var Dzwiek = (function () {
var AC = window.AudioContext || window.webkitAudioContext, ctx = null, glowna = null, tory = {}, wlaczony = false;
var zapas = null, zapasUzyty = false, zapasKrok = 0, pobrane = {}, usypiam = 0;
function zapasGlosnosc(doIlu, s, potem) {
clearInterval(zapasKrok); var od = zapas.volume, t0 = Date.now();
zapasKrok = setInterval(function () { var u = Math.min(1, (Date.now() - t0) / (s * 1000)); try { zapas.volume = od + (doIlu - od) * u; } catch (e) {} if (u >= 1) { clearInterval(zapasKrok); if (potem) potem(); } }, 40);
}
function zapasGraj() {
var w = WARSTWY.filter(function (x) { return x.src; })[0]; if (!w || navigator.onLine === false) return;
if (!zapas) { zapas = new Audio(); zapas.loop = true; zapas.preload = 'none'; zapas.src = w.src; }
zapasUzyty = true; try { zapas.volume = 0; } catch (e) {}
var p = zapas.play(); if (p && p.catch) p.catch(function () {});
zapasGlosnosc(GLOSNOSC * w.glosnosc, WEJSCIE_S);
}
function pobierz(src) { return pobrane[src] = zasob(src).then(function (r) { if (!r) throw 0; return r.arrayBuffer(); }); }
function tor(w) {
var g = ctx.createGain(); g.gain.value = w.glosnosc; g.connect(glowna); tory[w.id] = {g: g, w: w};
(pobrane[w.src] || pobierz(w.src))
.then(function (ab) { return new Promise(function (ok, zle) { var p = ctx.decodeAudioData(ab.slice(0), ok, zle); if (p && p.catch) p.catch(zle); }); })
.then(function (buf) {
var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
if (w.okres > 0 && w.od + w.okres <= buf.duration) { s.loopStart = w.od; s.loopEnd = w.od + w.okres; }
s.connect(g); s.start(0, w.okres > 0 ? w.od : 0); tory[w.id].zrodlo = s; kadr.setAttribute('data-dzwiek', 'gra');
})
.catch(function () { delete pobrane[w.src]; delete tory[w.id]; if (!zapasUzyty && wlaczony && w.id === 'ptaki') zapasGraj(); });
}
function narasta(doIlu, s) { var t = ctx.currentTime; glowna.gain.cancelScheduledValues(t); glowna.gain.setValueAtTime(glowna.gain.value, t); glowna.gain.linearRampToValueAtTime(doIlu, t + s); }
return {
czyWlaczony: function () { return wlaczony; },
wlacz: function () {
wlaczony = true; bGlos.setAttribute('aria-pressed', 'true'); clearTimeout(usypiam);
if (!AC) { zapasGraj(); return; }
try {
if (!ctx) {
ctx = new AC(); glowna = ctx.createGain(); glowna.gain.value = 0; glowna.connect(ctx.destination);
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
}
WARSTWY.forEach(function (w) { if (w.src && !tory[w.id]) tor(w); });
if (ctx.state !== 'running') ctx.resume();
narasta(GLOSNOSC, WEJSCIE_S);
} catch (e) { zapasGraj(); }
},
wylacz: function (s, uspij) {
wlaczony = false; bGlos.setAttribute('aria-pressed', 'false'); s = s == null ? 0.4 : s;
if (ctx) { try { narasta(0, s); } catch (e) {} if (uspij) { clearTimeout(usypiam); usypiam = setTimeout(function () { try { ctx.suspend(); } catch (e) {} }, s * 1000 + 120); } }
if (zapasUzyty) zapasGlosnosc(0, s, function () { zapas.pause(); });
},
stan: function (ukryta) {
if (ctx) { try { if (ukryta) ctx.suspend(); else if (wlaczony) ctx.resume(); } catch (e) {} }
if (zapasUzyty) { if (ukryta) zapas.pause(); else if (wlaczony) { var p = zapas.play(); if (p && p.catch) p.catch(function () {}); } }
},
przygotuj: function () { if (AC) WARSTWY.forEach(function (w) { if (w.src && !pobrane[w.src]) pobierz(w.src).catch(function () { delete pobrane[w.src]; }); }); },
glosnosc: function (id, ile) { WARSTWY.forEach(function (w) { if (w.id === id) w.glosnosc = ile; }); if (tory[id]) tory[id].g.gain.value = ile; },
_ctx: function () { return ctx; }
};
})();
var nr = -1, t = 0, ost = 0, pauza = false, otwarte = false, raf = 0;
function pokaz(n) {
nr = n; t = 0; kadr.setAttribute('data-scena', n);
sekcje.forEach(function (s) { var teraz = +s.getAttribute('data-nr') === n; s.classList.toggle('in-teraz', teraz); if (teraz) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true'); });
wypelnienia.forEach(function (b, i) { b.style.transform = 'scaleX(' + (i < n ? 1 : 0) + ')'; });
if (n >= 0) { dronLaduj(0); dronLaduj(1); petla(); }
}
function dalej() { if (nr < CZASY.length - 1) pokaz(nr + 1); }
function wstecz() { pokaz(Math.max(0, nr - 1)); }
function klatka(teraz) {
raf = 0; if (!otwarte || nr < 0) return;
var dt = Math.min(100, teraz - (ost || teraz)); ost = teraz;
if (!pauza && !document.hidden) {
t += dt; var u = Math.min(1, t / CZASY[nr]); wypelnienia[nr].style.transform = 'scaleX(' + u.toFixed(4) + ')';
if (u >= 1) { if (nr < CZASY.length - 1) pokaz(nr + 1); else return; }
}
raf = requestAnimationFrame(klatka);
}
function petla() { if (!raf && otwarte && nr >= 0) { ost = 0; raf = requestAnimationFrame(klatka); } }
function start(zDzwiekiem) { if (zDzwiekiem) Dzwiek.wlacz(); ciezkie(true); filmGraj(); pokaz(0); }
var wpis = false, poCofnieciu = null, cofam = 0, zOkna = null, chowam = 0;
var strona = function () { return document.querySelector('.strona'); };
function bezwladna(tak) { var s = strona(); if (s) { if (tak) s.setAttribute('inert', ''); else s.removeAttribute('inert'); } }
function otworz(samo) {
if (otwarte) return; otwarte = true; clearTimeout(chowam);
zOkna = samo ? null : document.activeElement;
el.classList.remove('in-wyjscie'); el.hidden = false; bezwladna(true); plakatLaduj(); pokaz(-1);
try { if (!(history.state && history.state.jasienIntro)) history.pushState({jasienIntro: 1}, '', location.href); wpis = true; } catch (e) { wpis = false; }
if (!samo) { try { kadr.focus({preventScroll: true}); } catch (e) {} ciezkie(true); filmGraj(); } else ciezkiePoStronie();
}
function zamknij(potem, zHistorii) {
if (!otwarte) return; otwarte = false;
Dzwiek.wylacz(WYJSCIE_S, true); el.classList.add('in-wyjscie'); bezwladna(false);
chowam = setTimeout(function () { el.hidden = true; try { film.pause(); } catch (e) {} pokaz(-1); }, spokojnie ? 0 : 470);
if (zOkna && zOkna.focus) { try { zOkna.focus({preventScroll: true}); } catch (e) {} } zOkna = null;
var dalejNaStronie = function () { if (potem) potem(); };
if (wpis && !zHistorii) {
wpis = false; poCofnieciu = dalejNaStronie; cofam = setTimeout(function () { var f = poCofnieciu; poCofnieciu = null; if (f) f(); }, 600);
try { history.back(); } catch (e) { clearTimeout(cofam); poCofnieciu = null; dalejNaStronie(); }
} else { wpis = false; dalejNaStronie(); }
}
addEventListener('popstate', function (e) {
if (poCofnieciu) { clearTimeout(cofam); var f = poCofnieciu; poCofnieciu = null; f(); return; }
if (otwarte && wpis && !(e.state && e.state.jasienIntro)) zamknij(null, true);
});
function naStrone(tryb, odPoczatku) { if (window.jasienStrona) window.jasienStrona.tryb(tryb, odPoczatku); else window.JASIEN_PO_INTRO = [tryb, odPoczatku]; }
document.getElementById('in-z-dzwiekiem').addEventListener('click', function () { start(true); });
document.getElementById('in-bez-dzwieku').addEventListener('click', function () { start(false); });
bGlos.addEventListener('click', function () { if (Dzwiek.czyWlaczony()) Dzwiek.wylacz(); else Dzwiek.wlacz(); });
document.getElementById('in-pomin').addEventListener('click', function () { zamknij(); });
[].forEach.call(el.querySelectorAll('[data-tryb]'), function (b) { b.addEventListener('click', function () { var tryb = b.getAttribute('data-tryb'), odP = b.hasAttribute('data-od-poczatku'); zamknij(function () { naStrone(tryb, odP); }); }); });
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#o-jeziorze'); if (b) otworz(false); });
var trzymam = 0, bylaPauza = false;
function naSterowaniu(e) { return e.target.closest && e.target.closest('a,button'); }
kadr.addEventListener('pointerdown', function (e) { if (nr < 0 || naSterowaniu(e)) return; bylaPauza = false; clearTimeout(trzymam); trzymam = setTimeout(function () { pauza = bylaPauza = true; try { film.pause(); } catch (x) {} }, 320); });
function pusc() { clearTimeout(trzymam); if (pauza) { pauza = false; filmGraj(); } }
kadr.addEventListener('pointerup', pusc); kadr.addEventListener('pointercancel', pusc); kadr.addEventListener('pointerleave', pusc);
kadr.addEventListener('click', function (e) {
if (nr < 0 || naSterowaniu(e)) return; if (bylaPauza) { bylaPauza = false; return; }
var r = kadr.getBoundingClientRect(); if (e.clientX - r.left < r.width / 2) wstecz(); else dalej(); petla();
});
kadr.addEventListener('contextmenu', function (e) { if (!naSterowaniu(e)) e.preventDefault(); });
el.addEventListener('wheel', function (e) { e.preventDefault(); }, {passive: false});
el.addEventListener('touchmove', function (e) { e.preventDefault(); }, {passive: false});
document.addEventListener('keydown', function (e) {
if (!otwarte) return;
if (e.key === 'Escape') { e.preventDefault(); zamknij(); return; }
if (nr < 0) return;
if (e.key === 'ArrowRight') { dalej(); petla(); } else if (e.key === 'ArrowLeft') wstecz();
});
document.addEventListener('visibilitychange', function () {
if (!otwarte) return; Dzwiek.stan(document.hidden); ost = 0;
if (document.hidden) { try { film.pause(); } catch (e) {} } else filmGraj();
});
addEventListener('pagehide', function () { Dzwiek.stan(true); });
addEventListener('DOMContentLoaded', function () { if (otwarte) bezwladna(true); });
window.JasienIntro = {otworz: function () { otworz(false); }, zamknij: function () { zamknij(); }, czyOtwarte: function () { return otwarte; }, scena: function () { return nr; }, dzwiek: Dzwiek};
if (window.JASIEN_INTRO_SAMO) { window.JASIEN_INTRO_SAMO = false; otworz(true); }
})();
