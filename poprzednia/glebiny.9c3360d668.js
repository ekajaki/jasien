// Jezioro Jasień – model 3D trybu „Głębiny” (R-460). Wydzielone z index.html w etapie A (A3): strona startowa nie pobiera ani three.js,
// ani tego pliku – ładuje je leniwie funkcja zaladuj3D() w index.html (w bezczynności po starcie albo po dotknięciu kafla „Głębiny”).
// Wymaga globalnego THREE (r128) i window.DRZEWA (drzewa.js). Wejście: K – kontekst ze strony:
//   scena (płótno), etyk (warstwa podpisów HTML), podp (podpowiedź), D (dane/jasien.json), MD (D.meta.model), PRZEW (przewyższenie), naModel(e, n, h),
//   spokojnie (ograniczony ruch), PRp (obietnica dane/przekroje.json), obraz(ścieżka) → adres obrazu (wydanie może podmienić na lżejszy format),
//   telefon() → czy wąski ekran, poziom() → bieżące obniżenie lustra [m], prolog() → stan prologu lodowego albo null,
//   przerwijLoty() – użytkownik złapał model: przeloty kamery stają, odswiez(ms) – poproś o klatki (render na żądanie, A13).
// Zwraca obiekt sceny (S3) używany przez stronę: U, O, rysuj, rozmiar, epoka, pod, ciecie, …
window.JASIEN_ZBUDUJ3D = async function (K) {
  const {scena, etyk, podp, D, MD, PRZEW, naModel, spokojnie} = K;
    const PR = await K.PRp;      // przekroje (R-460, ETAP 2); null = bez „Zejdź pod dno” i „Przetnij jezioro”
    // Obrazy modelu bierzemy przez K.wezObraz (strona pobiera je z wyprzedzeniem i trzyma w pamięci – także na odbudowę po utracie kontekstu).
    // Nieudane pobranie = błąd ze znacznikiem „siec”: strona pokazuje wtedy komunikat o braku sieci z przyciskiem ponowienia, a nie „przeglądarka nie wyświetla 3D” (U1).
    const wez = K.wezObraz || (sc_ => new Promise((ok, zle) => { const o = new Image(); o.onload = () => ok(o); o.onerror = () => zle(Object.assign(new Error('nie wczytano ' + sc_), {siec: true})); o.src = K.obraz(sc_); }));
    // Pierwszy obraz z lekkiego modelu wysokości (R-460, 4.12): img/model-maly.png to co drugi piksel pełnego modelu (wiersze i kolumny parzyste), czyli dokładnie
    // siatka wierzchołków – ok. 1/3 bajtów. Adres podaje wydanie (skrypty/wydanie_www.py); w podglądzie bez wydania pliku nie ma i od razu idzie pełny.
    // Pełny (img/model.png) dochodzi po pierwszej klatce (pelnyModel niżej) i podmienia teksturę wysokości; siatka się nie zmienia (te same wierzchołki).
    const MALY = 'img/model-maly.png', ZB = window.JASIEN_ZBUDUJ3D;      // ZB.pelny: pełny model jest już w pamięci strony (odbudowa po utracie kontekstu bierze go od razu)
    const obrM = !ZB.pelny && K.obraz(MALY) !== MALY ? await wez(MALY).catch(() => null) : null, obr = obrM ? null : await wez('img/model.png');
    const c = document.createElement('canvas'); c.width = MD.w; c.height = MD.h; const x = c.getContext('2d'); let px;
    if (obr) { x.drawImage(obr, 0, 0); px = x.getImageData(0, 0, MD.w, MD.h).data; ZB.pelny = true; }
    else {      // rozciągnięcie ×2: uśredniamy WYSOKOŚCI (para bajtów R i B), nie bajty – osobno uśredniane bajty psułyby wysokość przy przejściu przez 256 cm; maska jeziora (G) z piksela parzystego
      const w2 = MD.w >> 1, h2 = MD.h >> 1, cm = document.createElement('canvas'); cm.width = w2; cm.height = h2; const xm = cm.getContext('2d'); xm.drawImage(obrM, 0, 0);
      const m = xm.getImageData(0, 0, w2, h2).data, hm = new Uint16Array(w2 * h2); for (let i = 0; i < hm.length; i++) hm[i] = m[i * 4] * 256 + m[i * 4 + 2];
      px = new Uint8ClampedArray(MD.w * MD.h * 4);
      for (let r = 0; r < MD.h; r++) { const j0 = (r >> 1) * w2, j1 = Math.min(h2 - 1, (r >> 1) + (r & 1)) * w2;
        for (let k = 0; k < MD.w; k++) { const i0 = k >> 1, i1 = Math.min(w2 - 1, i0 + (k & 1)), v = (hm[j0 + i0] + hm[j0 + i1] + hm[j1 + i0] + hm[j1 + i1] + 2) >> 2, q = (r * MD.w + k) * 4;
          px[q] = v >> 8; px[q + 1] = m[(j0 + i0) * 4 + 1]; px[q + 2] = v & 255; px[q + 3] = 255; } } }
    const wysok = (k, r) => { const q = (Math.min(MD.h - 1, Math.max(0, r)) * MD.w + Math.min(MD.w - 1, Math.max(0, k))) * 4; return [(px[q] * 256 + px[q + 2]) / 100 - MD.przes, px[q + 1] > 127]; };
    // Przesmyk pod mostem: sonar zaczyna się 38–40 m na południe od mostu, a 0,14 m w model.png to tylko dolny próg modelu (strona_dane.py).
    // Głębokość w najwęższym miejscu – pomiar ekajaki.pl, 2.12.2026: maks. ok. 30–40 cm. W promieniu 25 m od mostu dno 0,35 m, dalej (do 45 m)
    // łagodnie do danych sonaru; przy obniżeniu lustra o ok. 0,35–0,4 m przesmyk wysycha. Dotknięcie pod mostem podaje ten pomiar.
    const MOST_E = 409574, MOST_N = 715079, PRZ_R0 = 25, PRZ_R1 = 45, PRZ_DNO = 0.35;
    const odMostu = (k, r) => Math.hypot(MD.x0 + (k + 0.5) * MD.krok - MOST_E, MD.y1 - (r + 0.5) * MD.krok - MOST_N);
    const wPrzesmyku = (k, r) => odMostu(k, r) < PRZ_R0 + 5;
    const przesmyk = () => { const k0 = Math.floor((MOST_E - PRZ_R1 - MD.x0) / MD.krok), k1 = Math.ceil((MOST_E + PRZ_R1 - MD.x0) / MD.krok), r0 = Math.floor((MD.y1 - MOST_N - PRZ_R1) / MD.krok), r1 = Math.ceil((MD.y1 - MOST_N + PRZ_R1) / MD.krok);
      for (let r = Math.max(0, r0); r <= Math.min(MD.h - 1, r1); r++) for (let k = Math.max(0, k0); k <= Math.min(MD.w - 1, k1); k++) {
        const [h, jez] = wysok(k, r), o = odMostu(k, r); if (!jez || o >= PRZ_R1) continue;
        const dno = o < PRZ_R0 ? PRZ_DNO : Math.max(-h, PRZ_DNO * (1 - Math.min(1, Math.max(0, (o - PRZ_R0) / (PRZ_R1 - PRZ_R0)))));
        const q = (r * MD.w + k) * 4, v = Math.round((MD.przes - dno) * 100); px[q] = v >> 8; px[q + 2] = v & 255; }
      const id = x.createImageData(MD.w, MD.h); id.data.set(px); x.putImageData(id, 0, 0); }; przesmyk();
    const nx = MD.w / 2, nz = MD.h / 2, geo = new THREE.PlaneGeometry(MD.szer_m / 1000, MD.wys_m / 1000, nx - 1, nz - 1); geo.rotateX(-Math.PI / 2);
    const poz = geo.attributes.position;
    const aGl = new Float32Array(nx * nz);      // głębokość pod lustrem w wierzchołku (prolog lodowy: „wyrywanie” rynny)
    for (let r = 0; r < nz; r++) for (let k = 0; k < nx; k++) { const h = wysok(k * 2, r * 2)[0]; poz.setY(r * nx + k, h * PRZEW / 1000); aGl[r * nx + k] = Math.max(0, -h) * PRZEW / 1000; }
    geo.setAttribute('aGl', new THREE.BufferAttribute(aGl, 1));
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    // A16 (R-460): wygładzanie krawędzi (MSAA) tylko przy gęstości pikseli < 2 – przy 2–3 kosztuje dziesiątki MB pamięci karty, a gęsty ekran sam wygładza;
    // na telefonie rysujemy najwyżej w 1,75× (zamiast 2×), a w trakcie gestu w 0,66 tego – po puszczeniu palca idzie jedna ostra klatka.
    const dpr = devicePixelRatio || 1, PR_BAZ = K.telefon() ? Math.min(dpr, 1.75) : Math.min(dpr, 2), PR_GEST = 0.66; let prJest = 1, prChce = 1;
    let ren; try { ren = new THREE.WebGLRenderer({canvas: scena, antialias: dpr < 2, alpha: true, powerPreference: 'high-performance'}); } catch (e) { throw Object.assign(e instanceof Error ? e : new Error(String(e)), {webgl: true}); }      // prawdziwy brak WebGL
    ren.setPixelRatio(PR_BAZ);
    // Mapa terenu (teren.jpg) może dojść później niż pierwsza klatka: do tego czasu ląd ma spokojny, jasnozielony kolor z cieniowaniem rzeźby (uMapaJest = 0), a nie czerń pustej tekstury.
    const lad = new THREE.Texture(); lad.anisotropy = ren.capabilities.getMaxAnisotropy();
    const terenP = wez('img/teren.jpg').then(o => { lad.image = o; lad.needsUpdate = true; U.uMapaJest.value = 1; K.odswiez(300); }, () => {});
    // pełny model wysokości: po mapie terenu i lesie (wołane z wczytania lasu niżej); dane w px podmieniane w miejscu – odczyt głębokości i cieniowanie biorą odtąd pełną siatkę 5 m
    const pelnyModel = () => { if (ZB.pelny) return; wez('img/model.png').then(o => { x.drawImage(o, 0, 0); px.set(x.getImageData(0, 0, MD.w, MD.h).data); przesmyk(); wys.needsUpdate = true; ZB.pelny = true; K.odswiez(300); }, () => {}); };
    // płótno z poprawką przesmyku (wyżej), nie surowy model.png. Od 402a8bc2 do 2.12.2026 ustawienia tekstury stały w tym komentarzu, więc tekstura wysokości
    // nie trafiała do karty graficznej (czarna): woda i dno nie słuchały suwaka – wstęga mówiła „86,7 m”, a model pokazywał pełne jezioro.
    const wys = new THREE.Texture(c); wys.minFilter = wys.magFilter = THREE.NearestFilter; wys.generateMipmaps = false; wys.needsUpdate = true;
    // img/epoki.png (skrypty/epoki.py, ta sama siatka co model.png): R = obszar, który woda zalewa przy najwyższym poziomie krzywej (połączony z jeziorem).
    // Gdy plik się nie wczyta, tekstura jest czarna i woda zostaje w masce jeziora – jak przed maszyną czasu.
    const epo = new THREE.TextureLoader().load(K.obraz('img/epoki.png'), () => K.odswiez(300)); epo.generateMipmaps = false; epo.minFilter = epo.magFilter = THREE.LinearFilter;
    const U = {uMapa: {value: lad}, uWys: {value: wys}, uRozm: {value: new THREE.Vector2(MD.w, MD.h)}, uPoziom: {value: 0}, uCzas: {value: 0}, uPrzew: {value: PRZEW}, uEpoki: {value: epo}, uCiecie: {value: new THREE.Vector4(0, 0, 0, 0)}, uPrzezr: {value: 0}, uFoto: {value: 0}, uWyryj: {value: 0}, uMapaJest: {value: 0}, uOkol: {value: 0}, uOkolKm: {value: new THREE.Vector2(MD.szer_m / 1000, MD.wys_m / 1000)},
               uSwiatlo: {value: new THREE.Vector3(-0.55, 0.62, -0.56).normalize()}, uNiebo: {value: new THREE.Color(0.80, 0.89, 0.95)}};
    // wspólne dla obu cieniowań: wysokość (R i B = 16 bitów, cm, przesunięcie 40 m) i maska jeziora (G) czytane z tekstury z własnym wygładzaniem
    const WSP = `precision highp float; uniform sampler2D uWys; uniform vec2 uRozm; uniform float uPoziom; uniform float uCzas; uniform float uPrzew; uniform vec3 uSwiatlo; uniform vec3 uNiebo; uniform sampler2D uEpoki; uniform vec4 uCiecie; uniform float uPrzezr; varying vec2 vUv; varying vec3 vPoz;
      bool ciete(){ return uCiecie.w>0.5 && dot(vPoz.xz,uCiecie.xy)>uCiecie.z; }      // „Przetnij jezioro”: odcięta strona (NE) płaszczyzny przekroju [FM] ryc. 2
      vec2 probka(vec2 q){ vec4 t=texture2D(uWys,q); return vec2((t.r*65280.0+t.b*255.0)/100.0-40.0, t.g); }
      vec2 teren(vec2 uv){ vec2 p=uv*uRozm-0.5; vec2 f=fract(p); vec2 s=1.0/uRozm; vec2 b=(floor(p)+0.5)*s;
        return mix(mix(probka(b),probka(b+vec2(s.x,0.0)),f.x),mix(probka(b+vec2(0.0,s.y)),probka(b+s),f.x),f.y); }`;
    const WIERZ = 'attribute float aGl; varying vec2 vUv; varying vec3 vPoz; uniform float uPoziom; uniform float uPrzew; uniform float uWyryj; void main(){ vUv=uv; vec3 p=position;\n#ifdef WODA\n p.y=-(uPoziom+0.04)*uPrzew/1000.0;\n#else\n p.y+=uWyryj*aGl;\n#endif\n vPoz=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }';      // uWyryj > 0: prolog lodowy – rynna zasypana do poziomu lustra
    const teren = new THREE.Mesh(geo, new THREE.ShaderMaterial({uniforms: U, extensions: {derivatives: true}, vertexShader: WIERZ,
      fragmentShader: WSP + `uniform sampler2D uMapa; uniform float uFoto; uniform float uWyryj; uniform float uMapaJest; uniform float uOkol; uniform vec2 uOkolKm;
        float linia(float d, float co, float gr){ float g=max(fwidth(d),1e-4); return 1.0-smoothstep(gr*0.5,gr,abs(fract(d/co+0.5)-0.5)*co/g); }
        void main(){ if(ciete()) discard; vec2 t=teren(vUv); float wy=1.0-uWyryj*smoothstep(0.35,0.65,t.y); float d=-t.x*wy; vec2 s=1.5/uRozm;      // wy < 1: rynna zasypana (prolog)
          float hx=wy*(teren(vUv+vec2(s.x,0.0)).x-teren(vUv-vec2(s.x,0.0)).x)/15.0, hz=-wy*(teren(vUv+vec2(0.0,s.y)).x-teren(vUv-vec2(0.0,s.y)).x)/15.0;
          vec3 n=normalize(vec3(-hx*uPrzew,1.0,-hz*uPrzew)); float lam=max(dot(n,uSwiatlo),0.0);
          vec3 mp=texture2D(uMapa,vUv).rgb; if(uOkol>0.001){ vec2 kr=min(vUv,1.0-vUv)*uOkolKm; float e=1.0-smoothstep(0.0,uOkol,min(kr.x,kr.y)); mp=mix(mp,texture2D(uMapa,clamp(vUv,0.02,0.98),6.0).rgb,e); }      // okolica: krawędź mapy rozmywa się w pasie uOkol km, żeby nie było szwu
          vec3 lad=mix(vec3(0.78,0.84,0.74),mp,uMapaJest); lad=mix(lad,pow(lad,vec3(3.0)),uFoto); lad*=(0.74+0.42*lam);      // uFoto: render „Rejs przez czas” – ciemniejszy, nasycony ląd jak na zdjęciu (blada mapa wychodziła prawie biała)
          vec3 dno=mix(vec3(0.96,0.89,0.71),vec3(0.44,0.33,0.22),clamp(d/26.0,0.0,1.0))*(0.36+1.0*lam);
          dno*=1.0-0.20*linia(d,2.5,1.2); dno*=1.0-0.40*linia(d,10.0,2.2);
          float mokre=smoothstep(uPoziom-1.6,uPoziom,d)*step(0.01,uPoziom); dno=mix(dno,dno*vec3(0.62,0.66,0.70),mokre);
          vec3 k=mix(lad,dno,smoothstep(0.35,0.65,t.y));
          float mgla=smoothstep(7.0,30.0,length(cameraPosition-vPoz))*0.6; gl_FragColor=vec4(mix(k,uNiebo,mgla),1.0-0.72*uPrzezr); }`}));      // uPrzezr > 0: zejście pod dno, model półprzezroczysty
    // A14 (R-460): tafla to płaszczyzna z 2 trójkątów, a nie druga kopia siatki terenu (560 tys. trójkątów) – cieniowanie wody i tak liczy wszystko
    // w pikselu z tekstury wysokości, a wierzchołki stoją na jednej wysokości (WODA w WIERZ). Atrybut aGl to atrapa (WIERZ go deklaruje).
    const geoW = new THREE.PlaneGeometry(MD.szer_m / 1000, MD.wys_m / 1000, 1, 1); geoW.rotateX(-Math.PI / 2); geoW.setAttribute('aGl', new THREE.BufferAttribute(new Float32Array(4), 1));
    const woda3 = new THREE.Mesh(geoW, new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false, defines: {WODA: 1}, vertexShader: WIERZ,
      fragmentShader: WSP + `
        void main(){ if(ciete()) discard; vec2 t=teren(vUv); float gl=-t.x-uPoziom; float zal=max(texture2D(uEpoki,vUv).r,t.y);      // woda tam, gdzie teren jest poniżej lustra i leży w obszarze R (przy +3,3 m wchodzi na ląd)
          if(zal<0.5||gl<=0.0) discard;
          vec2 q=vPoz.xz*140.0; float c=uCzas; float odl=length(cameraPosition-vPoz); float szcz=clamp(3.2/odl,0.0,1.0);      // drobne fale tylko z bliska – z daleka dawały wzorek kropek
          vec3 n=normalize(vec3(0.045*szcz*(sin(q.x*1.3+c*1.1)+sin(q.x*0.6-q.y*0.9+c*0.7)),1.0,0.045*szcz*(sin(q.y*1.1-c*0.9)+sin(q.x*0.8+q.y*0.5+c*1.3))));
          vec3 V=normalize(cameraPosition-vPoz); float fr=pow(1.0-max(V.y,0.0),3.0);      // odbicie nieba liczone od płaskiej tafli – fale tylko w błysku słońca
          vec3 baza=mix(vec3(0.42,0.76,0.84),vec3(0.03,0.19,0.42),clamp(gl/13.0,0.0,1.0));
          vec3 k=mix(baza,uNiebo,0.12+0.62*fr);
          k+=vec3(1.0,0.96,0.86)*pow(max(normalize(uSwiatlo+V).y,0.0),70.0)*0.55;      // gładka poświata słońca na tafli (regularne fale dawały wzorek kropek)
          float piana=(1.0-smoothstep(0.0,0.45,gl))*0.8;
          k=mix(k,vec3(1.0),clamp(piana,0.0,0.85));
          float a=mix(0.50,0.97,clamp(gl/6.5,0.0,1.0)); a=max(a,clamp(piana,0.0,0.9)); a=max(a,fr*0.9);
          float mgla=smoothstep(7.0,30.0,odl)*0.6; gl_FragColor=vec4(mix(k,uNiebo,mgla),a); }`}));
    woda3.frustumCulled = false;
    const sc = new THREE.Scene(); sc.add(teren); sc.add(woda3);
    const LAS = []; let lasStan = null;      // siatki drzew (wypełniane, gdy wczyta się img/las.png)
    const DO_CIECIA = [], CI = {wl: false, plaszcz: new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)};      // materiały zwykłe (pomosty, drzewa, lód, strzałka), które „Przetnij jezioro” obcina płaszczyzną (ren.localClippingEnabled)
    // Okolica poza mapą (R-460, Andrzej 4.12.2026: „żeby nie było wyciętego prostokąta”): pas 6 km terenu wokół modelu, rozpływający się w tle.
    // Od 5.12.2026 (Andrzej: „prawdziwy teren z GUGiK”) to PRAWDZIWY teren: wysokość z NMT GUGiK, las, wody, zabudowa i drogi główne z BDOT10k –
    // img/okolica.png (skrypty/okolica.py: siatka 40 m; R i G – wysokość, B – klasa pokrycia), opis w D.meta.okolica. Przy styku wysokość przez ZSZ km
    // przechodzi z krawędzi modelu (siatka 5 m) w dane okolicy (40 m) – to ten sam NMT, więc wyrównuje się tylko rozdzielczość (na krawędzi mediana różnic 0,0 m).
    // Jeziora: płaska tafla na swoim poziomie z NMT, błękitna; drzewa tylko w lesie z BDOT (rodzaj lasu → skład gatunków z drzewa.js).
    // Zapas, gdy pliku albo opisu brak (starsze dane, błąd sieci): dawny rysunek POGLĄDOWY – pagórki 14–58 m nad lustrem i las z szumu.
    // Okolica z danych dochodzi po mapie terenu (nie opóźnia pierwszej klatki). Włączana przez K.okolica; chowana przy cięciu, pod dnem i w prologu (okolicaStan).
    let okol = null, okolSzer = 0.32, okolInfo = null; const OKOL_LAS = [];      // okolSzer: szerokość pasa przy krawędzi mapy modelu, w którym mapa się rozmywa [km]
    if (K.okolica) { const BXo = MD.szer_m / 2000, BZo = MD.wys_m / 2000, M = 6, nxw = MD.w / 2, nzw = MD.h / 2;
      const los = (a, b) => { let h = (Math.imul(a, 0x165667b1) + Math.imul(b, 0x27d4eb2f)) | 0; h = Math.imul(h ^ (h >>> 13), 0x4bf19a21); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
      const szum = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
        return (los(xi, zi) * (1 - u) + los(xi + 1, zi) * u) * (1 - v) + (los(xi, zi + 1) * (1 - u) + los(xi + 1, zi + 1) * u) * v; };
      const fbm = (x, z) => 0.55 * szum(x, z) + 0.28 * szum(x * 2.1 + 5.3, z * 2.1 + 1.7) + 0.17 * szum(x * 4.3 + 9.1, z * 4.3 + 3.3);
      const kraw = (cx, cz) => { const fk = (cx + BXo) / (2 * BXo) * (nxw - 1), fr = (cz + BZo) / (2 * BZo) * (nzw - 1), k0 = Math.floor(fk), r0 = Math.floor(fr); return [k0, r0, fk - k0, fr - r0]; };
      const hBrzeg = (cx, cz) => { const [k0, r0, a, b] = kraw(cx, cz), w = (k, r) => Math.max(0.02, wysok(k * 2, r * 2)[0]);      // rysunek z szumu: krawędź modelu, nie niżej niż lustro
        return (w(k0, r0) * (1 - a) + w(k0 + 1, r0) * a) * (1 - b) + (w(k0, r0 + 1) * (1 - a) + w(k0 + 1, r0 + 1) * a) * b; };
      const hKr = (cx, cz) => { const [k0, r0, a, b] = kraw(cx, cz); let jez = false; const w = (k, r) => { const q = wysok(k * 2, r * 2); jez = jez || q[1]; return q[0]; };      // dane: krawędź modelu wprost; jez – Jasień na krawędzi (wtedy same dane)
        return [(w(k0, r0) * (1 - a) + w(k0 + 1, r0) * a) * (1 - b) + (w(k0, r0 + 1) * (1 - a) + w(k0 + 1, r0 + 1) * a) * b, jez]; };
      const odl = (x, z) => Math.hypot(x - Math.min(BXo, Math.max(-BXo, x)), z - Math.min(BZo, Math.max(-BZo, z)));
      const wSrodku = (a, b, B) => a >= -B - 1e-6 && b <= B + 1e-6;
      const indeks = (xs, zs) => { const nX = xs.length, idx = []; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nX - 1; i++) { if (wSrodku(xs[i], xs[i + 1], BXo) && wSrodku(zs[j], zs[j + 1], BZo)) continue; const a = j * nX + i, b = a + 1, c2 = a + nX, d2 = c2 + 1; idx.push(a, c2, b, b, c2, d2); } return idx; };
      // drzewa w pasie przy mapie (gęsto przy krawędzi, rzadziej dalej); dalej las jest już tylko barwą gruntu. typ(x, z, t): skład gatunków dla drzewa.js albo null (bez drzewa);
      // hDrz(x, z): wysokość gruntu pod drzewem [m]; wysDrz(typ, t): wysokość drzewa [m]
      const drzewa = (typ, hDrz, wysDrz) => { const DZo = window.DRZEWA; if (!DZo) return 0; const tel = scena.clientWidth < 600, PAS = tel ? 1.1 : 2.2, ILE = tel ? 18000 : 120000, PDo = 2.0, lekka = 'lekka', gr = tel ? 1.5 : 1, mat = DZo.material(), SI = {};
        DZo.pokroje.forEach(pk => { SI[pk] = {m: new THREE.InstancedMesh(DZo.geometria(pk, lekka, PDo), mat, ILE), n: 0}; });
        const m4 = new THREE.Matrix4(), kol = new THREE.Color(), q0 = new THREE.Quaternion(), oY = new THREE.Vector3(0, 1, 0), p3 = new THREE.Vector3(), s3_ = new THREE.Vector3(); let n = 0;
        for (let t = 0; t < ILE * 10 && n < ILE; t++) { const x = (los(t, 1) * 2 - 1) * (BXo + PAS), z = (los(t, 2) * 2 - 1) * (BZo + PAS), d = odl(x, z); if (d < 0.004 || d > PAS) continue;
          const ty = typ(x, z, t); if (ty == null) continue; if (los(t, 4) > Math.pow(1 - d / PAS, 1.1)) continue;
          const h = wysDrz(ty, t), xm = (x + BXo) * 1000, ym = (z + BZo) * 1000, gat = DZo.gatunekDla(ty, t, xm, ym), G = DZo.gatunki[gat], o = SI[G.pokroj]; if (!o) continue;
          const l1 = los(t, 6), sz = 0.85 + los(t, 7) * 0.35, r = G.promien(h) / 1000 * gr * sz; p3.set(x, hDrz(x, z) * PRZEW / 1000, z); q0.setFromAxisAngle(oY, l1 * 6.283); s3_.set(r, h * PDo / 1000 * (0.9 + l1 * 0.2), r); m4.compose(p3, q0, s3_);
          const b = DZo.barwa(gat, 'lato', t), wz = 0.86 + 0.24 * los(t, 8); kol.setRGB(Math.min(1, b[0] * wz), Math.min(1, b[1] * wz), Math.min(1, b[2] * wz)); o.m.setMatrixAt(o.n, m4); o.m.setColorAt(o.n++, kol); n++; }
        Object.values(SI).forEach(o => { if (!o.n) return; o.m.count = o.n; o.m.instanceMatrix.needsUpdate = true; if (o.m.instanceColor) o.m.instanceColor.needsUpdate = true; o.m.frustumCulled = false; sc.add(o.m); OKOL_LAS.push(o.m); });
        return n; };
      // --- zapas: rysunek POGLĄDOWY z szumu (do 5.12.2026 jedyna okolica) ---
      const zSzumu = () => { const kr = 0.08;
        const hOk = (x, z) => { const cx = Math.min(BXo, Math.max(-BXo, x)), cz = Math.min(BZo, Math.max(-BZo, z)), d = Math.hypot(x - cx, z - cz), he = hBrzeg(cx, cz); if (d < 1e-6) return he;
          const w = Math.min(1, d / 0.7), ws = w * w * (3 - 2 * w); return he * (1 - ws) + (14 + 44 * fbm(x * 0.5 + 40, z * 0.5 + 40)) * ws; };
        const lasOk = (x, z) => fbm(x * 0.8 + 11, z * 0.8 + 23);      // > 0,43: las, niżej łąki i pola
        const osie = B => { const o = [], n = Math.round(M / kr), ni = Math.ceil(2 * B / kr); for (let i = 0; i < n; i++) o.push(-B - M + i * kr); for (let i = 0; i <= ni; i++) o.push(-B + 2 * B * i / ni); for (let i = 1; i <= n; i++) o.push(B + i * kr); return o; };
        const xs = osie(BXo), zs = osie(BZo), nX = xs.length, nZ = zs.length, P = new Float32Array(nX * nZ * 3), KOL = new Float32Array(nX * nZ * 3), AD = new Float32Array(nX * nZ), AL = new Float32Array(nX * nZ);
        for (let j = 0; j < nZ; j++) for (let i = 0; i < nX; i++) { const q = j * nX + i, x = xs[i], z = zs[j], d = odl(x, z), f = lasOk(x, z), l = Math.min(1, Math.max(0, (f - 0.38) / 0.14)), dal = Math.min(1, Math.max(0, (d - 0.5) / 1.3));
          P[q * 3] = x; P[q * 3 + 1] = hOk(x, z) * PRZEW / 1000; P[q * 3 + 2] = z; AD[q] = d;
          AL[q] = l * dal * 0.7; }
        // barwa gruntu: przy styku z mapą – barwa samej mapy z jej krawędzi (gdy mapa się wczyta), dalej łąki i ciemniejsze płaty lasu; dzięki temu nie widać szwu
        let gO = null; const barwy = brz => { for (let j = 0; j < nZ; j++) for (let i = 0; i < nX; i++) { const q = j * nX + i, x = xs[i], z = zs[j], lw = AL[q], jasn = 1 + 0.10 * (szum(x * 3.1, z * 3.1) - 0.5) * Math.min(1, AD[q] / 0.6);
            let R = 0.83 * (1 - lw) + 0.47 * lw, G = 0.88 * (1 - lw) + 0.60 * lw, B = 0.79 * (1 - lw) + 0.45 * lw;
            if (brz) { const u = Math.min(1, Math.max(0, (x + BXo) / (2 * BXo))), v = Math.min(1, Math.max(0, (z + BZo) / (2 * BZo))), e = (Math.min(brz.h - 1, Math.floor(v * brz.h)) * brz.w + Math.min(brz.w - 1, Math.floor(u * brz.w))) * 4,
              w = Math.min(1, Math.max(0, (AD[q] - 0.3) / 1.8)), ws = w * w * (3 - 2 * w); R = brz.d[e] / 255 * (1 - ws) + R * ws; G = brz.d[e + 1] / 255 * (1 - ws) + G * ws; B = brz.d[e + 2] / 255 * (1 - ws) + B * ws; }
            KOL[q * 3] = R * jasn; KOL[q * 3 + 1] = G * jasn; KOL[q * 3 + 2] = B * jasn; } if (gO) gO.attributes.aKol.needsUpdate = true; };
        barwy(null); terenP.then(() => { if (!lad.image) return; const cb = document.createElement('canvas'); cb.width = 20; cb.height = 55; const xb = cb.getContext('2d'); xb.imageSmoothingQuality = 'high'; xb.drawImage(lad.image, 0, 0, 20, 55); barwy({w: 20, h: 55, d: xb.getImageData(0, 0, 20, 55).data}); K.odswiez(300); }).catch(() => {});
        gO = new THREE.BufferGeometry(); gO.setAttribute('position', new THREE.BufferAttribute(P, 3)); gO.setAttribute('aKol', new THREE.BufferAttribute(KOL, 3)); gO.setAttribute('aD', new THREE.BufferAttribute(AD, 1)); gO.setIndex(indeks(xs, zs)); gO.computeVertexNormals();
        okol = new THREE.Mesh(gO, new THREE.ShaderMaterial({uniforms: {uSwiatlo: U.uSwiatlo, uNiebo: U.uNiebo, uM: {value: M}}, transparent: true,
          vertexShader: 'attribute vec3 aKol; attribute float aD; varying vec3 vK; varying float vD; varying vec3 vN; varying vec3 vP; void main(){ vK=aKol; vD=aD; vN=normal; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
          fragmentShader: 'precision highp float; uniform vec3 uSwiatlo; uniform vec3 uNiebo; uniform float uM; varying vec3 vK; varying float vD; varying vec3 vN; varying vec3 vP; void main(){ float lam=max(dot(normalize(vN),uSwiatlo),0.0); vec3 k=vK*(0.74+0.42*lam); float mgla=smoothstep(7.0,30.0,length(cameraPosition-vP))*0.6; k=mix(k,uNiebo,max(mgla,smoothstep(uM*0.25,uM*0.9,vD)*0.55)); gl_FragColor=vec4(k,1.0-smoothstep(uM*0.4,uM*0.97,vD)); }'}));
        okol.renderOrder = -1; okol.frustumCulled = false; sc.add(okol); okolSzer = 0.32;
        const lasy = drzewa((x, z, t) => { const f = lasOk(x, z); if (f < 0.33 && los(t, 3) > 0.06) return null; return szum(x * 1.7 + 3, z * 1.7 + 8) > 0.62 ? 1 : 0; }, hOk, (ty, t) => 13 + 15 * los(t, 5));
        okolInfo = {zrodlo: 'szum', wierzcholki: nX * nZ, trojkaty: gO.index.count / 3, drzewa: lasy}; };
      // --- prawdziwy teren: img/okolica.png ---
      const zDanych = (MO, o) => { const cw = MO.w, ch = MO.h; if (o.width !== cw || o.height !== ch) throw new Error('okolica: rozmiar ' + o.width + '×' + o.height + ' zamiast ' + cw + '×' + ch);
        const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const xv = cv.getContext('2d'); xv.drawImage(o, 0, 0); const dd = xv.getImageData(0, 0, cw, ch).data;
        const HD = new Float32Array(cw * ch), KL = new Uint8Array(cw * ch); for (let i = 0; i < cw * ch; i++) { HD[i] = (dd[i * 4] * 256 + dd[i * 4 + 1]) * MO.jedn - MO.przes; KL[i] = dd[i * 4 + 2]; }
        const sx = x => ((x + BXo) * 1000 + MD.x0 - MO.x0) / MO.krok - 0.5, sz = z => ((z + BZo) * 1000 + MO.y1 - MD.y1) / MO.krok - 0.5;      // scena [km] → siatka okolicy (kolumna, wiersz)
        const hD = (x, z) => { const fc = Math.min(cw - 1.001, Math.max(0, sx(x))), fr = Math.min(ch - 1.001, Math.max(0, sz(z))), c0 = fc | 0, r0 = fr | 0, a = fc - c0, b = fr - r0, q = r0 * cw + c0;
          return (HD[q] * (1 - a) + HD[q + 1] * a) * (1 - b) + (HD[q + cw] * (1 - a) + HD[q + cw + 1] * a) * b; };
        const kD = (c, r) => (c < 0 || r < 0 || c >= cw || r >= ch ? 0 : KL[r * cw + c]);
        const ZSZ = 0.15;      // wtopienie przy styku z modelem [km]
        const hOk = (x, z) => { const cx = Math.min(BXo, Math.max(-BXo, x)), cz = Math.min(BZo, Math.max(-BZo, z)), d = Math.hypot(x - cx, z - cz), h = hD(x, z); if (d >= ZSZ) return h;
          const [he, jez] = hKr(cx, cz); if (jez) return h; const w = d / ZSZ, ws = w * w * (3 - 2 * w); return he * (1 - ws) + h * ws; };
        // siatka: przy styku co 40 m (jak dane), dalej coraz rzadziej – krok 40 m + 3 % odległości od modelu, na skraju pasa ok. 220 m
        // (tyle trójkątów, co dawny rysunek z szumu; przy 2 % było o 1/3 więcej, a z daleka różnicy nie widać – i tak przykrywa ją mgła)
        const pas = []; for (let d = 0; d < M - 1e-6;) { d = Math.min(M, d + 0.04 + 0.03 * d); pas.push(d); }
        const osie = B => { const ni = Math.ceil(2 * B / 0.04), o = pas.slice().reverse().map(d => -B - d); for (let i = 0; i <= ni; i++) o.push(-B + 2 * B * i / ni); pas.forEach(d => o.push(B + d)); return o; };
        const xs = osie(BXo), zs = osie(BZo), nX = xs.length, nZ = zs.length, P = new Float32Array(nX * nZ * 3), UV = new Float32Array(nX * nZ * 2), AD = new Float32Array(nX * nZ), HS = new Float32Array(nX * nZ);
        for (let j = 0; j < nZ; j++) for (let i = 0; i < nX; i++) { const q = j * nX + i, x = xs[i], z = zs[j], h = hOk(x, z); HS[q] = h;
          P[q * 3] = x; P[q * 3 + 1] = h * PRZEW / 1000; P[q * 3 + 2] = z; AD[q] = odl(x, z); UV[q * 2] = (sx(x) + 0.5) / cw; UV[q * 2 + 1] = (sz(z) + 0.5) / ch; }
        // barwy gruntu: przy styku – barwy mapy modelu (teren.jpg, paleta K w skrypty/mapa_narz.py: pola, łąki, las, wody bez planu, zabudowa), dalej – widok z lotu ptaka:
        // ciemny las (iglasty najciemniejszy), płowe pola, zielone łąki, błękitna woda. Woda przechodzi w błękit już ok. 50–400 m od styku, reszta 0,3–2,1 km
        // (jak dawny rysunek z szumu). Drogi główne – stonowana szarość: komórka 40 m to i tak kilka razy szerzej niż jezdnia.
        const BL = [[246, 241, 220], [233, 239, 210], [207, 225, 194], [225, 230, 232], [236, 221, 211], [222, 218, 208], [207, 225, 194], [207, 225, 194], [207, 225, 194]],
          BD = [[217, 211, 176], [189, 211, 153], [84, 120, 87], [102, 148, 189], [199, 173, 163], [178, 175, 166], [115, 150, 97], [99, 135, 92], [133, 163, 107]];
        const kk = new Uint8ClampedArray(cw * ch * 4);
        for (let r = 0; r < ch; r++) for (let c = 0; c < cw; c++) { const q = r * cw + c, k = Math.min(8, KL[q]), x = ((c + 0.5) * MO.krok + MO.x0 - MD.x0) / 1000 - BXo, z = ((r + 0.5) * MO.krok + MD.y1 - MO.y1) / 1000 - BZo, d = odl(x, z);
          const w = Math.min(1, Math.max(0, k === 3 ? (d - 0.05) / 0.35 : (d - 0.3) / 1.8)), ws = w * w * (3 - 2 * w), jasn = k === 3 ? 1 : 1 + 0.08 * (szum(x * 9.1, z * 9.1) - 0.5) * ws;
          for (let e = 0; e < 3; e++) kk[q * 4 + e] = (BL[k][e] * (1 - ws) + BD[k][e] * ws) * jasn; kk[q * 4 + 3] = 255; }
        // tekstura 1024×1024 (ok. 2,7 × 2 teksela na komórkę 40 m) powiększona raz, przy wczytaniu, sześcienną funkcją B-sklejaną (rozdzielnie: wiersze, potem kolumny):
        // granice płatów miękkie, bez schodków co 40 m, a cieniowanie robi jeden odczyt tekstury. To samo wygładzenie liczone w cieniowaniu (4 odczyty na piksel)
        // kosztowało w pomiarze ok. 1/4 czasu klatki. Bok = potęga 2: mipmapy także w WebGL1.
        const NB = 1024, bs = t => { t = Math.abs(t); return t < 1 ? (4 - 6 * t * t + 3 * t * t * t) / 6 : t < 2 ? (2 - t) * (2 - t) * (2 - t) / 6 : 0; };
        const wagi = (n, sk) => { const I = new Int32Array(NB * 4), W = new Float32Array(NB * 4); for (let i = 0; i < NB; i++) { const p = (i + 0.5) * n / NB - 0.5, p0 = Math.floor(p);
          for (let k = 0; k < 4; k++) { const c = p0 - 1 + k; I[i * 4 + k] = Math.min(n - 1, Math.max(0, c)) * sk; W[i * 4 + k] = bs(p - c); } } return [I, W]; };
        const [IX, WX] = wagi(cw, 4), [IY, WY] = wagi(ch, NB * 4), T1 = new Float32Array(ch * NB * 4);
        const ku = document.createElement('canvas'); ku.width = ku.height = NB; const xu = ku.getContext('2d'), iu = xu.createImageData(NB, NB), du = iu.data;
        for (let r = 0, o = 0; r < ch; r++) { const b = r * cw * 4; for (let i = 0; i < NB * 4; i += 4, o += 4) { const a = b + IX[i], c = b + IX[i + 1], d = b + IX[i + 2], e = b + IX[i + 3], w0 = WX[i], w1 = WX[i + 1], w2 = WX[i + 2], w3 = WX[i + 3];
          for (let k = 0; k < 3; k++) T1[o + k] = w0 * kk[a + k] + w1 * kk[c + k] + w2 * kk[d + k] + w3 * kk[e + k]; } }
        for (let j = 0, o = 0; j < NB; j++) { const j4 = j * 4, a = IY[j4], c = IY[j4 + 1], d = IY[j4 + 2], e = IY[j4 + 3], w0 = WY[j4], w1 = WY[j4 + 1], w2 = WY[j4 + 2], w3 = WY[j4 + 3];
          for (let i = 0; i < NB * 4; i += 4, o += 4) { for (let k = 0; k < 3; k++) du[o + k] = w0 * T1[a + i + k] + w1 * T1[c + i + k] + w2 * T1[d + i + k] + w3 * T1[e + i + k]; du[o + 3] = 255; } }
        xu.putImageData(iu, 0, 0);
        const tk = new THREE.CanvasTexture(ku); tk.flipY = false; tk.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy());
        const gO = new THREE.BufferGeometry(); gO.setAttribute('position', new THREE.BufferAttribute(P, 3)); gO.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); gO.setAttribute('aD', new THREE.BufferAttribute(AD, 1)); gO.setIndex(indeks(xs, zs)); gO.computeVertexNormals();
        // woda rozpoznana po barwie (niebieska: B wyraźnie > R) – tafla płaska, odbija niebo pod niskim kątem, z błyskiem słońca jak Jasień
        okol = new THREE.Mesh(gO, new THREE.ShaderMaterial({uniforms: {uKol: {value: tk}, uSwiatlo: U.uSwiatlo, uNiebo: U.uNiebo, uM: {value: M}}, transparent: true,
          vertexShader: 'attribute float aD; varying vec2 vUv; varying float vD; varying vec3 vN; varying vec3 vP; void main(){ vUv=uv; vD=aD; vN=normal; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
          fragmentShader: 'precision highp float; uniform sampler2D uKol; uniform vec3 uSwiatlo; uniform vec3 uNiebo; uniform float uM; varying vec2 vUv; varying float vD; varying vec3 vN; varying vec3 vP;' +
            ' void main(){ vec3 c=texture2D(uKol,vUv).rgb; float wd=smoothstep(0.08,0.25,c.b-c.r);' +
            ' float lam=max(dot(normalize(mix(normalize(vN),vec3(0.0,1.0,0.0),wd)),uSwiatlo),0.0); vec3 k=c*(0.74+0.42*lam); vec3 V=normalize(cameraPosition-vP); float fr=pow(1.0-max(V.y,0.0),3.0);' +
            ' vec3 w=mix(c*0.82,uNiebo,0.10+0.55*fr)+vec3(1.0,0.96,0.86)*pow(max(normalize(uSwiatlo+V).y,0.0),70.0)*0.45; k=mix(k,w,wd);' +
            ' float mgla=smoothstep(7.0,30.0,length(cameraPosition-vP))*0.6; k=mix(k,uNiebo,max(mgla,smoothstep(uM*0.25,uM*0.9,vD)*0.55)); gl_FragColor=vec4(k,1.0-smoothstep(uM*0.4,uM*0.97,vD)); }'}));
        okol.renderOrder = -1; okol.frustumCulled = false; okol.visible = false; sc.add(okol); okolSzer = 0.15;
        // drzewa: tylko w lesie z BDOT; rodzaj lasu → skład gatunków (drzewa.js: SKLAD), las przy wodzie – olsza, wierzby (SKLAD.brzeg); zagajnik – młodnik, niski
        const szukaj = (A, v) => { let a = 0, b = A.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= v) a = m; else b = m; } return a; };
        const hSiatki = (x, z) => { const i = szukaj(xs, x), j = szukaj(zs, z), u = (x - xs[i]) / (xs[i + 1] - xs[i]), v = (z - zs[j]) / (zs[j + 1] - zs[j]), a = j * nX + i, ha = HS[a], hb = HS[a + 1], hc = HS[a + nX], hd = HS[a + nX + 1];
          return (u + v <= 1 ? ha + u * (hb - ha) + v * (hc - ha) : hd + (1 - u) * (hc - hd) + (1 - v) * (hb - hd)) - 0.3; };      // grunt pod drzewem z trójkąta siatki (drzewo nie wisi), 0,3 m w głąb
        const TYP = {2: 'iglasty', 6: 'lisciasty', 7: 'mieszany', 8: 'mlodnik'};
        const typ = (x, z) => { const c = Math.round(sx(x)), r = Math.round(sz(z)), ty = TYP[kD(c, r)]; if (!ty) return null;
          if (ty !== 'mlodnik') for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (kD(c + i, r + j) === 3) return 'brzeg'; return ty; };
        const lasy = drzewa(typ, hSiatki, (ty, t) => (ty === 'mlodnik' ? 4 + 5 * los(t, 5) : 13 + 15 * los(t, 5)));
        okolInfo = {zrodlo: 'dane', wierzcholki: nX * nZ, trojkaty: gO.index.count / 3, drzewa: lasy}; };
      const MO = D.meta && D.meta.okolica;
      const zapas = e => { if (e) console.warn('okolica: zostaje rysunek poglądowy –', e.message || e); if (!okol) zSzumu(); K.odswiez(300); };
      if (MO && MO.plik) terenP.then(() => wez(MO.plik)).then(o => { zDanych(MO, o); K.odswiez(300); }).catch(zapas); else zapas(null);
    }
    const okolicaStan = () => { if (!okol) return; const w = !CI.wl && U.uPrzezr.value < 0.01 && U.uWyryj.value < 0.01 && U.uFoto.value < 0.5; okol.visible = w; U.uOkol.value = w ? okolSzer : 0; OKOL_LAS.forEach(m => { m.visible = w; }); };
    // Pomosty: deski 0,5 m nad lustrem wody (szerokość powiększona do 4 m, żeby były widoczne), pod nimi pale co ok. 6 m do dna
    if (MD.pomosty) { const deska = new THREE.BoxGeometry(1, 1, 1), matD = new THREE.MeshLambertMaterial({color: 0xe0b27a, emissive: 0x3a2610}), matP = new THREE.MeshLambertMaterial({color: 0x6e5132});
      const lp = MD.pomosty.reduce((n, o) => n + Math.max(2, Math.ceil(Math.hypot(o[2] - o[0], o[3] - o[1]) / 6) + 1), 0);
      const mD = new THREE.InstancedMesh(deska, matD, MD.pomosty.length), mP = new THREE.InstancedMesh(deska, matP, lp), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), oY = new THREE.Vector3(0, 1, 0), s3 = new THREE.Vector3(), v = new THREE.Vector3(); let np_ = 0;
      MD.pomosty.forEach((o, i) => { const a = naModel(o[0], o[1], 0.5), b = naModel(o[2], o[3], 0.5), dl = a.distanceTo(b); v.addVectors(a, b).multiplyScalar(0.5); q.setFromAxisAngle(oY, Math.atan2(b.x - a.x, b.z - a.z));
        s3.set(0.006, 0.0015, dl + 0.006); m4.compose(v, q, s3); mD.setMatrixAt(i, m4);
        const ile = Math.max(2, Math.ceil(dl * 1000 / 6) + 1); for (let k = 0; k < ile; k++) { const t = k / (ile - 1), e = o[0] + (o[2] - o[0]) * t, n = o[1] + (o[3] - o[1]) * t;
          const [h] = wysok(Math.round((e - MD.x0) / MD.krok - 0.5), Math.round((MD.y1 - n) / MD.krok - 0.5)), dno = Math.min(h, 0), wys = (0.5 - dno) * PRZEW / 1000;
          v.copy(naModel(e, n, 0)); v.y = dno * PRZEW / 1000 + wys / 2; s3.set(0.0012, wys, 0.0012); m4.compose(v, q, s3); mP.setMatrixAt(np_++, m4); } });
      DO_CIECIA.push(matD, matP); mP.count = np_; [mD, mP].forEach(m => { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; sc.add(m); });
      // Andrzej 2.12.2026: „POMOSTÓW NIE MA” – z normalnej odległości deski są cieńsze niż piksel. Jasna linia na każdym pomoście jest widoczna z każdej odległości.
      const lp3 = []; MD.pomosty.forEach(o => { const a = naModel(o[0], o[1], 0.9), b = naModel(o[2], o[3], 0.9); lp3.push(a.x, a.y, a.z, b.x, b.y, b.z); });
      const gL = new THREE.BufferGeometry(); gL.setAttribute('position', new THREE.Float32BufferAttribute(lp3, 3));
      const linie = new THREE.LineSegments(gL, new THREE.LineBasicMaterial({color: 0xfff2d6})); linie.frustumCulled = false; sc.add(linie); DO_CIECIA.push(linie.material); }
    // Las: drzewa z img/las.png (położenie i wysokość ze skaningu laserowego, barwa z ortofotomapy). Stożki = ciemne (iglaste), kule = jasne (liściaste).
    sc.add(new THREE.AmbientLight(0xffffff, 0.62)); const slon = new THREE.DirectionalLight(0xfff4e0, 0.75); slon.position.copy(U.uSwiatlo.value); sc.add(slon);
    terenP.then(() => wez('img/las.png')).catch(() => null).then(o => { pelnyModel();
      if (!o || !MD.las) return; const cl = document.createElement('canvas'); cl.width = o.width; cl.height = o.height; const xl = cl.getContext('2d'); xl.drawImage(o, 0, 0); const d = xl.getImageData(0, 0, o.width, o.height).data;
      const co = scena.clientWidth < 600 ? 3 : 1, ile = Math.floor(MD.las.n / co), PD = 2.0;      // przewyższenie drzew ×2 (×3 dawało wrzeciona zamiast koron)
      // Pięć pokrojów (bryły obrotowe z pniem): 0 sosna – wysoki pień i płaska korona, 1 liściaste – szeroka korona, 2 olcha / wierzba – smukła, 3 młodnik – niski stożek, 4 świerk – dwa piętra gałęzi.
      // Profil: pary (promień, wysokość) od czubka do ziemi; kolor wierzchołków ciemnieje ku dołowi, pień brunatny.
      // Gatunki i ich bryły: strona/drzewa.js (sosna, świerk, buk, dąb, brzoza, olsza, grab, lipa, jesion, wierzby, młodnik; skład lasów wg planu ochrony PK „Dolina Słupi”)
      const DZ = window.DRZEWA, lekka = co > 1 ? 'lekka' : undefined, mat = DZ.material(), gr = co > 1 ? 1.5 : 1, pora = 'lato'; DO_CIECIA.push(mat); if (CI.wl) { mat.clippingPlanes = [CI.plaszcz]; mat.needsUpdate = true; }
      const SIATKI = {}; DZ.pokroje.forEach(pk => { SIATKI[pk] = {m: new THREE.InstancedMesh(DZ.geometria(pk, lekka, PD), mat, ile), n: 0, hz: new Float32Array(ile)}; });
      const m4 = new THREE.Matrix4(), kol = new THREE.Color(), q0 = new THREE.Quaternion(), oY = new THREE.Vector3(0, 1, 0), poz3 = new THREE.Vector3(), sk3 = new THREE.Vector3();
      for (let i = 0; i < ile; i++) { if (co > 1 && i % 7 === 6) continue;      // telefon: co siódme z wybranych drzew pomijamy – cały model mieści się w 1,1 mln trójkątów (A14)
        const k = i * co * 12, nr = i * co, x = (d[k] * 256 + d[k + 1]) / 5, h = d[k + 2] / 5, y = (d[k + 4] * 256 + d[k + 5]) / 5;
        const [hz] = wysok(Math.round(x / MD.krok - 0.5), Math.round(y / MD.krok - 0.5)); if (hz < 0) continue;
        const gat = DZ.gatunekDla(Math.min(4, d[k + 6]), nr, x, y), G = DZ.gatunki[gat], o = SIATKI[G.pokroj];
        const l1 = ((i * 7919) % 100) / 100, l2 = ((i * 104729) % 100) / 100, sz = 0.85 + l2 * 0.35;
        poz3.set(x / 1000 - MD.szer_m / 2000, hz * PRZEW / 1000, y / 1000 - MD.wys_m / 2000); q0.setFromAxisAngle(oY, l1 * 6.283);
        const r = G.promien(h) / 1000 * gr * sz; sk3.set(r, h * PD / 1000 * (0.9 + l1 * 0.2), r); m4.compose(poz3, q0, sk3);
        const b = DZ.barwa(gat, pora, nr), zr = d[k + 8] / 255, zg = d[k + 9] / 255, zb = d[k + 10] / 255, zj = (zr + zg + zb) / 3, wz = Math.min(1.3, Math.max(0.75, 0.6 + zj * 1.4)), cie = (zr - zb) * 0.4;
        kol.setRGB(Math.min(1, (b[0] + cie) * wz), Math.min(1, b[1] * wz), Math.max(0, (b[2] - cie * 0.6) * wz)); o.hz[o.n] = hz; o.m.setMatrixAt(o.n, m4); o.m.setColorAt(o.n++, kol); }
      Object.values(SIATKI).forEach(o => { if (!o.n) return; o.m.count = o.n; o.m.instanceMatrix.needsUpdate = true; if (o.m.instanceColor) o.m.instanceColor.needsUpdate = true; o.m.frustumCulled = false; sc.add(o.m);
        o.wz = Float32Array.from(o.m.instanceMatrix.array); LAS.push(o); });
      lasStan = null; K.odswiez(300);
    });
    // Drzewa na gruncie zalanym przez dawną wodę (maszyna czasu, rendery „Rejs przez czas”) chowamy – dzisiejszy las w wodzie wprowadzał w błąd
    // (recenzja naukowa pkt 16); pod dnem (model półprzezroczysty) chowamy cały las (recenzja jakości C8).
    function lasWoda(poz, bezLasu) {      // poz: obniżenie lustra [m] (ujemne = woda wyżej niż dziś)
      const prog = bezLasu ? 'brak' : poz < -0.05 ? Math.round(-poz * 4) / 4 : 0; if (prog === lasStan) return; lasStan = prog;
      LAS.forEach(o => { o.m.visible = prog !== 'brak'; if (prog === 'brak') return; const a = o.m.instanceMatrix.array;
        for (let i = 0; i < o.n; i++) { const zal = o.hz[i] < prog; for (let j = 0; j < 16; j++) a[i * 16 + j] = zal ? 0 : o.wz[i * 16 + j]; }
        o.m.instanceMatrix.needsUpdate = true; });
    }
    const kam = new THREE.PerspectiveCamera(32, 1, 0.05, 90), O = {th: 0.42, ph: 0.98, r: 11, cel: new THREE.Vector3(0, 0, 0.2)};
    // Kadr dopasowany do proporcji ramki (telefon w pionie, komputer): najmniejsza odległość kamery, przy której cały prostopadłościan modelu
    // (teren, a w prologu także płyta lodu do wysokości „gora”) mieści się w kadrze z zapasem na wstęgę u góry i podpowiedź u dołu.
    // Wcześniej odległość szła progami proporcji (15,5 / 12 / 10) – na iPhonie w Safari (proporcja tuż pod 0,9) model był mały, z dużą ilością nieba.
    const kT = new THREE.PerspectiveCamera(32, 1, 0.05, 90), vT = new THREE.Vector3(), cT = new THREE.Vector3(), BX = MD.szer_m / 2000, BZ = MD.wys_m / 2000;
    function kadr(th, ph, gora, dol) {      // dol: spód bryły (prolog: płyta lodu); bez niego – brzeg terenu ok. lustra (dno jeziora nie wystaje poza obrys)
      const w = scena.clientWidth, h = scena.clientHeight; if (!w || !h) return {x: 0, z: 0.2, r: O.rBaz || 12};
      kT.aspect = w / h; kT.updateProjectionMatrix();
      const y0 = dol == null ? 0 : dol, y1 = Math.max(geo.boundingBox.max.y * 0.6, gora || 0), tel = w < 600;
      const xM = 1 - 12 / w * 2, yG = 1 - (tel ? 46 : 40) / h * 2, yD = -1 + ((tel ? 34 : 30) + (K.zapasDol ? K.zapasDol() : 0)) / h * 2, yS = (yG + yD) / 2;      // zapas w pikselach: boki, góra, dół
      let cx = 0, cz = 0.2, r = 12; const z = [0, 0, 0, 0];
      const rzut = rr => { kT.position.set(cx + rr * Math.sin(ph) * Math.sin(th), Math.max(0.15, rr * Math.cos(ph)), cz + rr * Math.sin(ph) * Math.cos(th)); cT.set(cx, 0, cz); kT.lookAt(cT); kT.updateMatrixWorld();
        z[0] = z[2] = 9; z[1] = z[3] = -9;
        for (let i = 0; i < 8; i++) { vT.set(i & 1 ? BX : -BX, i & 2 ? y1 : y0, i & 4 ? BZ : -BZ).project(kT); if (!(vT.z < 1)) return false; z[0] = Math.min(z[0], vT.x); z[1] = Math.max(z[1], vT.x); z[2] = Math.min(z[2], vT.y); z[3] = Math.max(z[3], vT.y); }
        return true; };
      const miesci = rr => rzut(rr) && z[1] - z[0] <= 2 * xM && z[3] - z[2] <= yG - yD;
      const tg = Math.tan(16 * Math.PI / 180);
      for (let it = 0; it < 3; it++) {      // odległość z rozpiętości, potem cel przesunięty tak, żeby rzut bryły stał na środku wolnego pola
        let a = 2, b = 26; if (miesci(a)) b = a; else for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (miesci(m)) b = m; else a = m; }
        r = b; rzut(r); const mx = (z[0] + z[1]) / 2, my = (z[2] + z[3]) / 2 - yS, hh = tg * r, hw = hh * kT.aspect;
        cx += Math.cos(th) * mx * hw - Math.sin(th) * my * hh / Math.max(0.2, Math.cos(ph)); cz += -Math.sin(th) * mx * hw - Math.cos(th) * my * hh / Math.max(0.2, Math.cos(ph));
      }
      return {x: cx, z: cz, r};
    }
    // Andrzej 04.12.2026 (telefon, pokaz): "to jest małe i nie na całej stronie". W wąskiej, wysokiej ramce model ogląda się wzdłuż jeziora
    // i bardziej z góry – wtedy długi bok bryły stoi w pionie i wypełnia ekran; na komputerze zostaje widok ukośny.
    const dom = () => { const w = scena.clientWidth, h = Math.max(1, scena.clientHeight); return w / h < 0.9 ? {th: 0.06, ph: 0.6, pion: true} : {th: 0.42, ph: 0.98, pion: false}; };
    const dopasuj = (cx, cz, th, ph, gora, dol) => kadr(th, ph, gora, dol).r;      // zgodność wywołań: sama odległość
    function rozmiar() { const w = scena.clientWidth, h = scena.clientHeight; if (!w || !h) return; ren.setSize(w, h, false); kam.aspect = w / h; kam.updateProjectionMatrix(); const d = dom(), k = kadr(d.th, d.ph); O.rBaz = k.r; if (!O.ruszona) { O.th = d.th; O.ph = d.ph; O.r = k.r; O.cel.set(k.x, 0, k.z); } if (CI.wl && SC && CI.kadr) lupaKadr(CI.kadr[0], CI.kadr[1]); }
    // podpisy na modelu: wyspy, najgłębsze miejsca, wrak, przystań
    const ET = [];
    // prio: 0 pomiar, 1 podpisy przekroju i „pod dnem”, 2 numery wysp, 3 odpływ i lód, 4 wrak i przystań, 5 głębokości. Przy kolizji (recenzja C2)
    // zostaje podpis wyższego rzędu, a niższy znika; dzis = podpis dzisiejszego stanu (wrak, przystań, głębokości) – w scenach dawnych epok ukryty (C3)
    const dodaj = (tekst, v, klasa, prio = 3, dzis = false) => { const e = document.createElement('span'); e.textContent = tekst; if (klasa) e.className = klasa; etyk.appendChild(e); const o = {e, v, klasa, prio, dzis, wym: {}}; ET.push(o); return o; };
    D.wyspy.forEach(w => { const o = dodaj('', naModel(w.xy[0], w.xy[1], w.wys + 6), '', 2); o.pelny = w.nr + ' · ' + w.nazwa; o.krotki = String(w.nr); o.wys = w.wys; });
    const uzyte = []; MD.glebie.forEach(g => { if (uzyte.some(u => Math.hypot(u[0] - g.xy[0], u[1] - g.xy[1]) < 350)) return; uzyte.push(g.xy); dodaj(String(g.gl).replace('.', ',') + ' m', naModel(g.xy[0], g.xy[1], -g.gl), 'gl', 5, true).gl = g.gl; });
    dodaj('wrak kutra', naModel(MD.wrak[0], MD.wrak[1], 3), '', 4, true).blisko = true; dodaj('ekajaki.pl', naModel(MD.baza[0], MD.baza[1], 8), '', 4, true);
    const pomiar = dodaj('', new THREE.Vector3(), 'pom', 0); pomiar.e.hidden = true;
    let dawne = false;      // scena dawnej epoki (maszyna czasu): bez podpisów dzisiejszego stanu
    // --- Maszyna czasu (R-460): bryły martwego lodu w osi rynny i strzałka odpływu Łupawy ---
    // Bryły to WIZUALIZACJA POGLĄDOWA: rynnę konserwował martwy lód, który wytapiał się w późnym vistulianie i wczesnym holocenie ([FM] s. 36–38).
    // Położenie: w każdym pasie co 200 m najgłębsze miejsce jeziora, jeśli jest głębsze niż 9 m (oś rynny). Kształt i wielkość umowne.
    const LOD = [];
    for (let r = 60; r < MD.h - 40; r += 40) { let kM = -1, gM = 9; for (let k = 0; k < MD.w; k += 2) { const [h, jez] = wysok(k, r); if (jez && -h > gM) { gM = -h; kM = k; } }
      if (kM >= 0) LOD.push({e: MD.x0 + (kM + 0.5) * MD.krok, n: MD.y1 - (r + 0.5) * MD.krok, gl: gM, s: 0.08 + ((r * 7919) % 100) / 100 * 0.06, obr: ((r * 104729) % 628) / 100}); }
    const gLod = new THREE.IcosahedronGeometry(1, 1), pL = gLod.attributes.position;
    for (let i = 0; i < pL.count; i++) { const x = pL.getX(i), y = pL.getY(i), z = pL.getZ(i), f = 1 + 0.22 * Math.sin(3.1 * x + 1.7 * y) * Math.cos(2.3 * z + 0.9 * x); pL.setXYZ(i, x * f, y * f, z * f); }
    gLod.computeVertexNormals();
    const mLod = new THREE.InstancedMesh(gLod, new THREE.MeshPhongMaterial({color: 0xeef6fb, emissive: 0x1d2b38, specular: 0x9fbcd6, shininess: 40, flatShading: true}), Math.max(1, LOD.length));
    DO_CIECIA.push(mLod.material); mLod.count = LOD.length; mLod.frustumCulled = false; mLod.visible = false; sc.add(mLod);
    const LOD_WIERZCH = -2.2;      // wierzch pełnej bryły [m wzgl. dzisiejszego lustra] – ok. 2,5 m nad lustrem 108 m, żeby przy najniższej wodzie bryły wystawały
    const bLodMax = LOD.reduce((a, b) => (Math.hypot(b.e - 409350, b.n - 713700) < Math.hypot(a.e - 409350, a.n - 713700) ? b : a), LOD[0] || {e: 0, n: 0, gl: 0});      // podpis przy bryle w kadrze sceny 108 m (Jasień Południowy)
    const etLod = dodaj('martwy lód · wizualizacja poglądowa', new THREE.Vector3(), '', 3); etLod.ukryj = true;
    const m4L = new THREE.Matrix4(), qL = new THREE.Quaternion(), oYL = new THREE.Vector3(0, 1, 0), sL = new THREE.Vector3(), vL = new THREE.Vector3();
    function lod(f, poz) {      // f: 1 = pełne bryły (ok. 11,5 tys. lat temu i wcześniej), 0 = wytopione (ok. 8,3 tys. lat temu) – lata kalendarzowe
      mLod.visible = f > 0.01 && LOD.length > 0; etLod.ukryj = true; if (!mLod.visible) return;
      LOD.forEach((b, i) => { const dno = -b.gl, wys = (LOD_WIERZCH - dno) * f, r = b.s * (0.45 + 0.55 * f);
        vL.copy(naModel(b.e, b.n, dno)); qL.setFromAxisAngle(oYL, b.obr); sL.set(r, Math.max(1e-4, wys * PRZEW / 1000), r * 0.8); m4L.compose(vL, qL, sL); mLod.setMatrixAt(i, m4L); });
      mLod.instanceMatrix.needsUpdate = true;
      const wierzch = -bLodMax.gl + (LOD_WIERZCH + bLodMax.gl) * f; etLod.v.copy(naModel(bLodMax.e, bLodMax.n, wierzch + 1)); etLod.ukryj = wierzch < -poz;      // podpis tylko, gdy bryła wystaje nad wodę
    }
    // Strzałka odpływu: z północnego krańca jeziora ku północy, w rejonie Zawiat ([FM] s. 37 i 40). Po recenzji C6: jedna wyraźna, nieruchoma strzałka
    // (trzon i grot, biały obrys), bez pulsowania – trzy migające szewrony wyglądały jak błąd renderu. Sterowana CZASEM, nie poziomem (recenzja pkt 12).
    const ODP = [[410050, 719180], [410300, 719720]], kierOdp = Math.atan2(-(ODP[1][0] - ODP[0][0]), ODP[1][1] - ODP[0][1]);
    const dlOdp = Math.hypot(ODP[1][0] - ODP[0][0], ODP[1][1] - ODP[0][1]) / 1000, sz0 = 0.024, sz1 = 0.09, gr0 = 0.24;
    const ksz = new THREE.Shape(); [[-sz0, 0], [sz0, 0], [sz0, dlOdp - gr0], [sz1, dlOdp - gr0], [0, dlOdp], [-sz1, dlOdp - gr0], [-sz0, dlOdp - gr0]].forEach((q, i) => (i ? ksz.lineTo(q[0], q[1]) : ksz.moveTo(q[0], q[1]))); ksz.closePath();
    const gSz = new THREE.ShapeGeometry(ksz); gSz.rotateX(-Math.PI / 2);
    const grOdp = new THREE.Group(), SZEW = []; grOdp.visible = false; sc.add(grOdp);
    [[0xffffff, 1.35, 0], [0xc8501e, 1, 1]].forEach(([kol, sk, j]) => { const m = new THREE.Mesh(gSz, new THREE.MeshBasicMaterial({color: kol, transparent: true, opacity: 1, depthTest: false, depthWrite: false, side: THREE.DoubleSide}));
      DO_CIECIA.push(m.material); m.scale.set(sk, 1, j ? 1 : 1 + 0.035 / dlOdp); m.position.z = j ? 0 : 0.012; m.renderOrder = 5 + j; SZEW.push(m); grOdp.add(m); });
    const p0Odp = naModel(ODP[0][0], ODP[0][1], 0); grOdp.position.set(p0Odp.x, 0, p0Odp.z); grOdp.rotation.y = kierOdp;
    const etOdp = dodaj('', naModel(ODP[0][0] - 0.25 * (ODP[1][0] - ODP[0][0]), ODP[0][1] - 0.25 * (ODP[1][1] - ODP[0][1]), 10), '', 3); etOdp.ukryj = true;      // podpis przy nasadzie strzałki – nie zasłania grotu
    function odplyw(a, poz) {      // a: 0–1 (0 = jezioro bez odpływu), poz: obniżenie lustra [m]
      grOdp.visible = a > 0.01; grOdp.position.y = -(poz + 0.04) * PRZEW / 1000 + 0.004;
      SZEW.forEach(m => { m.material.opacity = Math.min(1, a) * 0.95; });
      etOdp.v.y = grOdp.position.y + 0.03; etOdp.ukryj = false; const tx = a > 0.5 ? 'odpływ Łupawy · Zawiaty' : 'jezioro bez odpływu'; if (etOdp.e.textContent !== tx) etOdp.e.textContent = tx;
    }
    // --- PROLOG LODOWY (R-460, Andrzej: „miało być zlodowacenie”): lądolód, woda pod lodem, szczeliny, topnienie – WIZUALIZACJA POGLĄDOWA ---
    // [P] s. 138: rynna subglacjalna, w tym miejscu od zlodowacenia sanu po zlodowacenie wisły; s. 138–139: lododział lobu Odry i lobu Wisły na wysoczyźnie
    // Bawernicy (na wschód); s. 139: formy szczelinowe pośrodku rynny tworzą dziś wyspy. [FM] s. 37: rynna rychło zakonserwowana martwym lodem; nie wiadomo,
    // czy ozy w osi rynny są szczelinowe w martwym lodzie, czy starsze. Grubości lodu opracowania nie podają (setki metrów – wiedza ogólna): płyta lodu
    // NIE jest w skali. Kierunek wody pod lodem (ku czołu lądolodu, na południe) i cofanie się lodu ku północy – wiedza ogólna, uproszczenie.
    // Stan kroku liczy strona (prologStan) i podaje przez PROLOG.st; tu tylko rysujemy.
    const LOD_DOL = -0.17, LOD_WYS = 0.62, Z_PN = -MD.wys_m / 2000 - 0.01;
    const gIce = new THREE.BoxGeometry(MD.szer_m / 1000 + 0.02, 1, 1); gIce.translate(0, 0.5, 0.5);
    // Po obejrzeniu na telefonie (2.12, Andrzej): płyta była zbyt przezroczysta – nie czytała się jako lód. Teraz: biały, mleczny wierzch, niebieskawe
    // boki i wyraźne czoło, jasna krawędź; uK – krycie wierzchu (krok 2 trochę mniejsze, żeby wodę pod lodem było widać).
    const mIce = new THREE.Mesh(gIce, new THREE.ShaderMaterial({uniforms: {uA: {value: 0}, uK: {value: 0.8}}, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec2 vU; void main(){ vU=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.0); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float uA; uniform float uK; varying vec3 vN; varying vec3 vP; varying vec2 vU;
        void main(){ vec3 V=normalize(cameraPosition-vP), n=normalize(vN); float fr=pow(1.0-abs(dot(n,V)),2.0), gora=clamp(n.y,0.0,1.0);
          vec3 k=mix(vec3(0.55,0.76,0.92),vec3(0.97,0.99,1.0),gora);      // boki i czoło niebieskawe, wierzch biały
          k=mix(k,vec3(0.82,0.93,0.99),fr*0.35);
          float sk=0.5+0.5*sin(vP.x*38.0+vP.z*9.0)*sin(vP.z*21.0-vP.x*5.0), sk2=0.5+0.5*sin(vP.x*140.0-vP.z*61.0); k*=0.9+0.07*sk+0.03*sk2;      // faktura lodu
          k=mix(k,k*vec3(0.80,0.90,1.0),(1.0-gora)*smoothstep(0.0,0.6,vU.y));      // na bokach ciemniejsze, warstwowane pasy ku spodowi
          vec2 q=min(vU,1.0-vU); float kr=1.0-smoothstep(0.0,0.014,min(q.x,q.y));      // jasna krawędź płyty
          float a=mix(0.95,uK,gora)+0.15*fr+0.3*kr; gl_FragColor=vec4(mix(k,vec3(1.0),kr*0.7),uA*clamp(a,0.0,0.97)); }`}));
    mIce.renderOrder = 6; mIce.visible = false; mIce.frustumCulled = false; sc.add(mIce);
    // szczeliny i wały piasku i żwiru – przy dzisiejszych wyspach, wzdłuż osi rynny (oś z brył martwego lodu: najgłębsze miejsca co 200 m)
    const SZ = LOD.length ? D.wyspy.map(w => { let i = 0; LOD.forEach((b, j) => { if (Math.abs(b.n - w.xy[1]) < Math.abs(LOD[i].n - w.xy[1])) i = j; });
      const a = LOD[Math.max(0, i - 1)], b = LOD[Math.min(LOD.length - 1, i + 1)]; return {w, kat: Math.atan2(b.e - a.e, -(b.n - a.n))}; }) : [];
    // Szczelina (po obejrzeniu na telefonie 2.12: ciemne pionowe płyty wyglądały jak deski): na wierzchu lodu wąskie, jasnoturkusowe pęknięcie –
    // soczewka zwężona na końcach, z poszarpanym brzegiem (kształt umowny); w głąb płyty słaba, półprzezroczysta ściana szczeliny aż do wału pod spodem.
    const gPek = (() => { const sh = new THREE.Shape(), N = 14, L = [], P = []; for (let i = 0; i <= N; i++) { const t = i / N, sz = Math.pow(Math.sin(Math.PI * t), 0.7) * 0.5, j = 0.18 * Math.sin(i * 2.7) * sz;
      L.push([-sz + j, t - 0.5]); P.push([sz + j * 0.6 + 0.12 * Math.sin(i * 1.9) * sz, t - 0.5]); }
      L.concat(P.reverse()).forEach((q, i) => (i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1]))); sh.closePath(); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return g; })();
    const mPek = new THREE.InstancedMesh(gPek, new THREE.MeshBasicMaterial({color: 0x6fe6f2, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide}), Math.max(1, SZ.length));
    const mPekO = new THREE.InstancedMesh(gPek, new THREE.MeshBasicMaterial({color: 0x1f7fa6, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide}), Math.max(1, SZ.length));      // ciemniejszy obrys pęknięcia
    const mSzcz = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({color: 0x8fe3ee, transparent: true, opacity: 0.32, depthWrite: false}), Math.max(1, SZ.length));
    const mWal = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 8), new THREE.MeshLambertMaterial({color: 0xe2c48c, emissive: 0x2a1c08}), Math.max(1, SZ.length));
    [mSzcz, mWal, mPek, mPekO].forEach(m => { m.visible = false; m.frustumCulled = false; m.count = SZ.length; sc.add(m); }); mSzcz.renderOrder = 7; mPekO.renderOrder = 8; mPek.renderOrder = 9;
    const etPro = [0, 1].map(() => { const o = dodaj('', new THREE.Vector3(), 'geo', 1); o.ukryj = true; return o; });
    let mStrum = null, pStrum = null, bezWysp = false, bezLasu = false;      // mStrum: wstęga wody pod lodem w osi rynny (budowana niżej, przy „drugim dnie”)
    function prologScena(pr) {      // pr = null: prolog wyłączony
      const wl = !!pr; mIce.visible = wl && pr.lodA > 0.01 && pr.adv > 0.01; mSzcz.visible = mPek.visible = mPekO.visible = wl && pr.szcz > 0.01; mWal.visible = wl && pr.waly > 0.01; if (mStrum) mStrum.visible = wl && pr.strum > 0.01;
      woda3.visible = !wl || pr.woda; U.uWyryj.value = wl ? pr.wyryj : 0; bezWysp = wl && !pr.woda; bezLasu = wl && !pr.woda; etPro.forEach(o => { o.ukryj = true; });
      if (!wl) return;
      const H = LOD_WYS * pr.grub, yG = LOD_DOL + H;
      mIce.material.uniforms.uA.value = pr.lodA; mIce.material.uniforms.uK.value = pr.krok === 2 ? 0.62 : pr.krok === 3 ? 0.72 : 0.82;
      mPek.material.opacity = 0.95 * Math.min(1, pr.szcz * 1.5); mPekO.material.opacity = 0.55 * Math.min(1, pr.szcz * 1.5); mIce.position.set(0, LOD_DOL, Z_PN); mIce.scale.set(1, H, (MD.wys_m / 1000 + 0.02) * Math.max(1e-3, pr.adv));
      if (mStrum) mStrum.material.uniforms.uA.value = pr.strum;
      SZ.forEach((q, i) => { const v = naModel(q.w.xy[0], q.w.xy[1], 0); qL.setFromAxisAngle(oYL, q.kat);
        const hs = H * pr.szcz; sL.set(0.008, Math.max(1e-4, hs), 0.5); vL.set(v.x, yG - hs / 2, v.z); m4L.compose(vL, qL, sL); mSzcz.setMatrixAt(i, m4L);      // szczelina otwiera się od góry
        const sp = Math.max(1e-4, pr.szcz); sL.set(0.05 * sp, 1, 0.6 * (0.4 + 0.6 * sp)); vL.set(v.x, yG + 0.003, v.z); m4L.compose(vL, qL, sL); mPek.setMatrixAt(i, m4L);      // pęknięcie na wierzchu lodu
        sL.set(0.085 * sp, 1, 0.66 * (0.4 + 0.6 * sp)); vL.y = yG + 0.002; m4L.compose(vL, qL, sL); mPekO.setMatrixAt(i, m4L);
        sL.set(0.045, Math.max(1e-4, (q.w.wys + 7) * PRZEW / 1000 * pr.waly), 0.13); vL.set(v.x, -6 * PRZEW / 1000, v.z); m4L.compose(vL, qL, sL); mWal.setMatrixAt(i, m4L); });      // wał rośnie do wysokości wyspy
      mSzcz.instanceMatrix.needsUpdate = mWal.instanceMatrix.needsUpdate = mPek.instanceMatrix.needsUpdate = mPekO.instanceMatrix.needsUpdate = true;
      const [a, b] = etPro, pd = (o, t, v) => { if (o.e.textContent !== t) o.e.textContent = t; o.v.copy(v); o.ukryj = false; };
      if (!pr.rys) pd(a, pr.woda ? 'pierwsze jezioro · ok. 15,5 tys. lat temu · 116 m' : 'bryły martwego lodu w rynnie', naModel(409300, 714400, 8));      // kroki 1–4 prologu rysuje przekrój 2D (index.html: RYS) – model czeka pod nim bez podpisów
    }
    function epoka(st) {      // st = null: maszyna czasu wyłączona; inaczej {lod: 0–1, odp: 0–1, poz: obniżenie [m], dawne: scena sprzed dziś}
      const P0 = K.prolog(), pr = st && P0 && P0.st; prologScena(pr || null);
      if (pr) { dawne = true; grOdp.visible = false; etOdp.ukryj = true; lod(pr.bryly, st.poz); return; }      // prolog lodowy: bez odpływu, bryły martwego lodu w kroku 4
      dawne = !!(st && st.dawne);
      if (!st) { mLod.visible = false; grOdp.visible = false; etLod.ukryj = etOdp.ukryj = true; return; }
      lod(st.lod, st.poz); odplyw(st.odp, st.poz);
    }
    // --- ETAP 2 (R-460): „Zejdź pod dno” i „Przetnij jezioro” ---
    // [P] = Petelski K. 2008, Landform Analysis 7: 138–142; [FM] = Florek W., Majewski M. 2008, Landform Analysis 7: 35–42. Dane: dane/przekroje.json.
    const LUSTRO = PR ? PR.meta.dzis_lustro : 112.7, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    let dolinaZ = null, mDno = null; const uCD = {value: new THREE.Vector4(0, 0, 0, 0)};      // cięcie „drugiego dna”: jak modelu, a pod dnem – przednia (SW) połowa zdjęta, żeby było widać ścianę z warstwami
    const etDno = dodaj('dno dawnej doliny ok. 60 m n.p.m. · schemat', new THREE.Vector3(), 'geo', 1), etStrop = dodaj('strop trzeciorzędu ok. 100 m n.p.m. · schemat', new THREE.Vector3(), 'geo', 1);
    etDno.ukryj = etStrop.ukryj = true;
    if (PR) {
      // „Drugie dno” – REKONSTRUKCJA UPROSZCZONA. Z tekstu [P] s. 141: dolina N–S, dno ok. 60 m n.p.m., krawędzie ok. 40 m; s. 140: strop trzeciorzędu ok. 100 m.
      // Oś doliny prowadzimy pod najgłębszymi miejscami dzisiejszego jeziora (pasy co 100 m, wygładzone ±500 m) – przyjęcie poglądowe, izolinii ryc. 2 [P] nie ma w danych.
      const DD = PR.drugie_dno, OS = [];
      for (let r = 0; r < MD.h; r += 20) { let kM = -1, gM = 3; for (let k = 0; k < MD.w; k += 2) { const [h, jez] = wysok(k, r); if (jez && -h > gM) { gM = -h; kM = k; } } if (kM >= 0) OS.push([r, kM]); }
      const kNa = r => { if (r <= OS[0][0]) return OS[0][1]; const z = OS[OS.length - 1]; if (r >= z[0]) return z[1]; let i = 1; while (OS[i][0] < r) i++; const a = OS[i - 1], b = OS[i]; return a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0]); };
      const NR = Math.ceil(MD.h / 20) + 1, OSG = []; for (let i = 0; i < NR; i++) { let su = 0; for (let j = -5; j <= 5; j++) su += kNa((i + j) * 20); OSG.push(su / 11); }
      const osK = r => { const f = Math.min(NR - 1.001, Math.max(0, r / 20)), i = Math.floor(f); return OSG[i] + (OSG[i + 1] - OSG[i]) * (f - i); };
      dolinaZ = (k, r) => { const z = DD.dno_m + DD.krawedz_m * ss(DD.pol_dna_m, DD.pol_dna_m + DD.zbocze_m, Math.abs(k - osK(r)) * MD.krok); const [h] = wysok(Math.round(k), Math.round(r)); return Math.min(z, LUSTRO + h - 3); };      // m n.p.m.; zawsze ≥ 3 m pod dzisiejszym dnem
      const gx = 80, gz = 220, gD = new THREE.PlaneGeometry(MD.szer_m / 1000, MD.wys_m / 1000, gx, gz); gD.rotateX(-Math.PI / 2);
      const pD = gD.attributes.position, aZ = new Float32Array(pD.count);
      for (let i = 0; i <= gz; i++) for (let j = 0; j <= gx; j++) { const n = i * (gx + 1) + j, z = dolinaZ(j * (MD.w - 1) / gx, i * (MD.h - 1) / gz); aZ[n] = z; pD.setY(n, (z - LUSTRO) * PRZEW / 1000); }
      gD.setAttribute('aZ', new THREE.BufferAttribute(aZ, 1)); gD.computeBoundingSphere();
      mDno = new THREE.Mesh(gD, new THREE.ShaderMaterial({uniforms: {uCiecie: uCD, uSwiatlo: U.uSwiatlo, uNiebo: U.uNiebo}, extensions: {derivatives: true},
        vertexShader: 'attribute float aZ; varying float vZ; varying vec3 vPoz; void main(){ vZ=aZ; vPoz=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: `uniform vec4 uCiecie; uniform vec3 uSwiatlo; uniform vec3 uNiebo; varying float vZ; varying vec3 vPoz;
          void main(){ if(uCiecie.w>0.5 && dot(vPoz.xz,uCiecie.xy)>uCiecie.z) discard;
            vec3 n=normalize(cross(dFdx(vPoz),dFdy(vPoz))); if(n.y<0.0) n=-n; float lam=max(dot(n,uSwiatlo),0.0);
            vec3 k=mix(vec3(0.95,0.86,0.55),vec3(0.49,0.54,0.42),smoothstep(63.0,72.0,vZ));      // piaski dna doliny → iły trzeciorzędu (barwy legendy przekrojów)
            float g=max(fwidth(vZ),1e-3); float li=1.0-smoothstep(0.6,1.4,abs(fract(vZ/10.0+0.5)-0.5)*10.0/g);      // poziomice co 10 m
            k*=(0.5+0.62*lam)*(1.0-0.3*li); float mgla=smoothstep(7.0,30.0,length(cameraPosition-vPoz))*0.6; gl_FragColor=vec4(mix(k,uNiebo,mgla),1.0); }`}));
      mDno.visible = false; sc.add(mDno);
      { // prolog lodowy: wstęga wody pod lodem w osi rynny (oś „drugiego dna”), paski płyną z północy na południe – kierunek poglądowy (wiedza ogólna)
        const P = []; for (let r = 0; r < MD.h; r += 10) { const k = osK(r); let hs = 0; for (let j = -2; j <= 2; j++) hs += wysok(Math.round(k), r + j * 4)[0]; P.push([naModel(MD.x0 + (k + 0.5) * MD.krok, MD.y1 - (r + 0.5) * MD.krok, 0), hs / 5]); }
        const pz = [], ag = [], as = [], ix = []; let sd = 0;
        P.forEach(([v, h], i) => { const a = P[Math.max(0, i - 1)][0], b = P[Math.min(P.length - 1, i + 1)][0], dx = b.x - a.x, dz = b.z - a.z, dl = Math.hypot(dx, dz) || 1, px = -dz / dl * 0.04, pzz = dx / dl * 0.04;
          if (i) sd += v.distanceTo(P[i - 1][0]); const y = h * PRZEW / 1000 + 0.006, g = Math.max(0, -h) * PRZEW / 1000;
          pz.push(v.x + px, y, v.z + pzz, v.x - px, y, v.z - pzz); ag.push(g, g); as.push(sd, sd); if (i) { const q = i * 2; ix.push(q - 2, q - 1, q, q - 1, q + 1, q); } });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pz, 3)); g.setAttribute('aGl', new THREE.Float32BufferAttribute(ag, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(as, 1)); g.setIndex(ix);
        mStrum = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: {uA: {value: 0}, uCzas: U.uCzas, uWyryj: U.uWyryj, uRuch: {value: spokojnie ? 0 : 1}}, transparent: true, depthWrite: false, side: THREE.DoubleSide,
          vertexShader: 'attribute float aGl; attribute float aS; uniform float uWyryj; varying float vS; void main(){ vS=aS; vec3 p=position; p.y+=uWyryj*aGl; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
          fragmentShader: 'uniform float uA; uniform float uCzas; uniform float uRuch; varying float vS; void main(){ float f=fract(vS*9.0-uCzas*uRuch*0.9); float pas=smoothstep(0.0,0.12,f)*smoothstep(0.55,0.4,f); vec3 k=mix(vec3(0.10,0.45,0.78),vec3(0.86,0.97,1.0),pas); gl_FragColor=vec4(k,uA*(0.8+0.2*pas)); }'}));
        mStrum.renderOrder = 5; mStrum.visible = false; mStrum.frustumCulled = false; sc.add(mStrum); pStrum = P[Math.floor(P.length * 0.55)][0].clone(); }
      const rD = Math.round((MD.y1 - 714600) / MD.krok), kD = osK(rD), eD = MD.x0 + (kD + 0.5) * MD.krok, nD = MD.y1 - (rD + 0.5) * MD.krok;      // podpisy przy Jasieniu Południowym
      etDno.v.copy(naModel(eD, nD, dolinaZ(kD, rD) - LUSTRO));
      const rS = Math.round((MD.y1 - 716800) / MD.krok), kS = Math.min(MD.w - 12, osK(rS) + 1300 / MD.krok), nS = MD.y1 - (rS + 0.5) * MD.krok;      // strop: dalej na N i na E, żeby podpisy się nie nakładały
      etStrop.v.copy(naModel(MD.x0 + (kS + 0.5) * MD.krok, nS, dolinaZ(kS, rS) - LUSTRO));
    }
    function pod(poz) {      // poz > gł. maks.: zejście pod dno – model półprzezroczysty, widać „drugie dno”
      const p = ss(MD.gl_max, MD.gl_max + 9, poz); U.uPrzezr.value = p * 0.85; const tr = p > 0.001;
      if (teren.material.transparent !== tr) { teren.material.transparent = tr; teren.material.needsUpdate = true; }
      if (mDno) mDno.visible = poz > MD.gl_max - 1 || CI.wl;
      etDno.ukryj = etStrop.ukryj = !mDno || p < 0.3 || CI.wl;
      // pod dnem (bez cięcia): w półprzezroczystym modelu stoi ta sama ściana z warstwami [P] na linii przekroju – te same barwy i podpisy co po „Przetnij jezioro”
      if (CI.wl) uCD.value.copy(U.uCiecie.value); else uCD.value.w = 0;
      if (!CI.wl) { const g = p > 0.3 && !!PR; if (g) budujCiecie(); if (g && SC) uCD.value.set(SC.nx, SC.nz, SC.d0, 1); if (SC) { SC.mS.visible = g; SC.mF.visible = SC.mK.visible = false; SC.GEO.concat(SC.SKALA).forEach(o => { o.ukryj = !g || !!o.lewo || !!o.brak; });
        if (g) { const L = LUSTRO - poz; if (SC.ostL() == null || Math.abs(SC.ostL() - L) > 0.08) { SC.ustawL(L); SC.rysujSciane(L); } } } }
      lasWoda(poz, tr || bezLasu);      // pod lodem (prolog) i pod dnem bez lasu; przy wodzie wyższej niż dziś bez drzew na zalanym gruncie
    }

    // „Przetnij jezioro”: cięcie wzdłuż STAŁEJ linii przekroju [FM] ryc. 2 (linia_pl1992 z dane/przekroje.json – przybliżona; od 3.12.2026 przy Wyspie z kutrem, nr 3). Po recenzji 2.12 (B4/C8): odcinamy stronę SW
    // i patrzymy z SW na NE – zachód (zachodni koniec przekroju) wypada po lewej, tak jak na blokdiagramie tablicy i w przekładańcu pod modelem.
    // Dowolnego cięcia celowo nie ma (plan R-460: poza dwoma przekrojami brak danych).
    const PRZEW_FM = PR && PR.lupawsko.skala_pozioma && PR.lupawsko.skala_pozioma.przewyzszenie || 12;      // przewyższenie ryciny = przewyższenie szuflady
    const etFM = dodaj('pod lupą: [FM] ryc. 2 · przewyższenie ok. ' + Math.round(PRZEW_FM) + '×', new THREE.Vector3(), 'geo', 0.9), etDaty = [];
    etFM.ukryj = true; etFM.ciecie = true; etFM.lupa = true;
    let SC = null;
    function budujCiecie() {
      if (SC || !PR) return SC; const LP = PR.lupawsko, [A, B] = LP.linia_pl1992.wspolrzedne, dl = Math.hypot(B[0] - A[0], B[1] - A[1]), uE = (B[0] - A[0]) / dl, uN = (B[1] - A[1]) / dl;
      const nx = -uN, nz = -uE, aM = naModel(A[0], A[1], 0), d0 = aM.x * nx + aM.z * nz;      // normalna ku SW w układzie modelu (x = E, z = −N): odcinamy SW, kamera po stronie SW
      // zasięg linii w ramce modelu: s [m] od wschodniego końca przekroju (A) ku NW
      let s0 = -1e9, s1 = 1e9; [[A[0], uE, MD.x0, MD.x0 + MD.szer_m], [A[1], uN, MD.y1 - MD.wys_m, MD.y1]].forEach(([p, u, lo, hi]) => { const a = (lo - p) / u, b = (hi - p) / u; s0 = Math.max(s0, Math.min(a, b) + 15); s1 = Math.min(s1, Math.max(a, b) - 15); });
      const naS = s => [A[0] + uE * s, A[1] + uN * s], kr = s => { const [e, n] = naS(s); return [(e - MD.x0) / MD.krok - 0.5, (MD.y1 - n) / MD.krok - 0.5]; };
      const LEG = PR.legenda, PG = PR.rynna_gleboka, Z0 = -12, Z1 = 162,      // ściana od ok. 0 m n.p.m. (spąg ryciny [P] ok. −10 m) do najwyższego terenu w ramce modelu (ok. 158 m)
         W = ren.capabilities.maxTextureSize >= 4096 ? 4096 : 2048, H = W / 4, fW = W / 4096, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d');
      const X = s => (s - s0) / (s1 - s0) * W, Y = z => (Z1 - z) / (Z1 - Z0) * H;
      const fmT = LP.teren, fmTer = x => { if (x <= fmT[0][0] || x >= fmT[fmT.length - 1][0]) return null; let i = 1; while (fmT[i][0] < x) i++; const a = fmT[i - 1], b = fmT[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
      const KOL = {W: '#3f86c2'};
      const KOLUMNY = []; for (let i = 0; i < W; i++) { const s = s0 + (i + 0.5) / W * (s1 - s0), [k, r] = kr(s), [h] = wysok(Math.round(k), Math.round(r)); KOLUMNY.push([LUSTRO + h, dolinaZ(k, r), fmTer(s)]); }
      const wielokat = (c, w, fx, fy) => { c.beginPath(); w.forEach((q, i) => (i ? c.lineTo(fx(q[0]), fy(q[1])) : c.moveTo(fx(q[0]), fy(q[1])))); c.closePath(); c.fill(); };
      // --- DOLNE PIĘTRO NA ŚCIANIE: [P] Petelski 2008, ryc. 3 (s. 141) – przekrój uproszczony, przeniesiony POGLĄDOWO na linię cięcia ---
      // Rycina [P] biegnie inną linią (A–B: Słupia – Łupawsko/jez. Obrowo – Chośnica, SW → ENE, na południe od cięcia), więc jej warstwy kładziemy tak,
      // żeby krawędzie i dno kopalnej doliny z ryciny (x ≈ 9700, 11 090 i 13 450 m) trafiły w krawędzie i oś tej samej doliny w schemacie „drugiego dna”
      // na linii cięcia (dolinaZ – oś pod najgłębszymi miejscami jeziora); poza doliną skala pozioma 1:1. Wysokości warstw – bez zmian, jak na rycinie
      // (dno doliny na rycinie ok. 51 m, w tekście [P] s. 141 ok. 60 m; strop trzeciorzędu ok. 100 m – [P] s. 140). Nad dzisiejszym terenem nic nie rysujemy.
      let iMin = 0; KOLUMNY.forEach((q, i) => { if (q[1] < KOLUMNY[iMin][1]) iMin = i; });
      let iE = iMin, iW = iMin; while (iE > 0 && KOLUMNY[iE][1] < 99) iE--; while (iW < W - 1 && KOLUMNY[iW][1] < 99) iW++;      // krawędzie doliny: schemat dochodzi do stropu (ok. 100 m)
      const sI = i => s0 + (i + 0.5) / W * (s1 - s0), sE = sI(iE), sM = sI(iMin), sZ = sI(iW), PXE = 13450, PXM = 11090, PXW = 9700;      // s rośnie ku zachodowi
      const naP = s => s <= sE ? PXE + (sE - s) : s <= sM ? PXE + (PXM - PXE) * (s - sE) / (sM - sE) : s <= sZ ? PXM + (PXW - PXM) * (s - sM) / (sZ - sM) : PXW - (s - sZ);
      const KL = ['P_trzeciorzed', 'P_czwartorzed', 'P_gliny', 'P_piaski_zwiry', 'P_ily_zastoiskowe', 'P_dno_doliny'].concat([...new Set(LP.warstwy.map(w => w.klucz))]);
      const KRGB = KL.map(k => [1, 3, 5].map(i => parseInt(LEG[k].kolor.substr(i, 2), 16)));
      const kwant = (c, w, h, kl) => {      // piksele płótna → numery warstw (najbliższa barwa legendy spośród kl); 255 = pusto. Brzegi wielokątów bywają mieszane – tu wracają do czystej warstwy
        const d = c.getContext('2d').getImageData(0, 0, w, h).data, o = new Uint8Array(w * h).fill(255);
        for (let p = 0; p < w * h; p++) { if (d[p * 4 + 3] < 128) continue; let nj = 255, dn = 1e9; for (const k of kl) { const q = KRGB[k], e = (q[0] - d[p * 4]) ** 2 + (q[1] - d[p * 4 + 1]) ** 2 + (q[2] - d[p * 4 + 2]) ** 2; if (e < dn) { dn = e; nj = k; } } o[p] = nj; }
        return o; };
      const PX0 = 7672, PX1 = 16710, ZP1 = 222, PKX = 3, PKZ = 0.25, pw = Math.ceil((PX1 - PX0) / PKX), ph = Math.ceil((ZP1 - Z0) / PKZ);      // prosty odcinek ryciny (Słupia – Nowy Folwark)
      const pc = document.createElement('canvas'); pc.width = pw; pc.height = ph; const xpc = pc.getContext('2d', {willReadFrequently: true});
      PG.warstwy.forEach(w => { if (w.klucz === 'woda') return; xpc.fillStyle = LEG[w.klucz].kolor; wielokat(xpc, w.wielokat, x => (x - PX0) / PKX, z => (ZP1 - z) / PKZ); });      // jez. Obrowo z ryciny pomijamy – wodę rysujemy z naszego modelu
      const KP = kwant(pc, pw, ph, [0, 1, 2, 3, 4, 5]);
      for (let x = 0; x < pw; x++) { let r0 = 0; while (r0 < ph && KP[r0 * pw + x] === 255) r0++; if (r0 >= ph) { for (let r = 0; r < ph; r++) KP[r * pw + x] = x ? KP[r * pw + x - 1] : 0; continue; }
        for (let r = 0; r < ph; r++) { const p = r * pw + x; if (r < r0) KP[p] = KP[r0 * pw + x];      // nad terenem ryciny: warstwa przypowierzchniowa (nasz teren bywa wyżej niż na rycinie)
          else if (KP[p] === 255) KP[p] = x && KP[p - 1] !== 255 ? KP[p - 1] : KP[p - pw]; } }      // szczeliny między wielokątami i spąg poniżej −10 m
      const KW = new Uint8Array(W * H).fill(255), zR = j => Z1 - (j + 0.5) / H * (Z1 - Z0), rowP = new Int32Array(H);
      for (let j = 0; j < H; j++) rowP[j] = Math.min(ph - 1, Math.max(0, Math.floor((ZP1 - zR(j)) / PKZ)));
      for (let i = 0; i < W; i++) { const xp = Math.min(pw - 1, Math.max(0, Math.round((naP(sI(i)) - PX0) / PKX))), zT = KOLUMNY[i][0]; for (let j = 0; j < H; j++) if (zR(j) <= zT) KW[j * W + i] = KP[rowP[j] * pw + xp]; }
      // górne piętro: [FM] ryc. 2 w skali rzeczywistej, w miejscu linii „Łupawsko” przy Wyspie z kutrem, nr 3 – położenie z dane/przekroje.json (wysuwana szuflada pokazuje je powiększone)
      { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently: true}); LP.warstwy.forEach(w => { x.fillStyle = LEG[w.klucz].kolor; wielokat(x, w.wielokat, X, Y); });
        const KF = kwant(c, W, H, KL.map((k, i) => i).filter(i => i >= 6)); for (let p = 0; p < W * H; p++) if (KF[p] !== 255) KW[p] = KF[p]; }
      // obraz ściany: barwy i desenie legendy (jak przednia ściana blokdiagramu tablicy), ciemne granice warstw, grubsza linia stropu trzeciorzędu
      const baza = document.createElement('canvas'); baza.width = W; baza.height = H; const xb = baza.getContext('2d'), im = xb.createImageData(W, H), DI = im.data, WZ = KL.map(k => LEG[k].wzor);
      const md = (a, m) => ((a % m) + m) % m;
      const desen = (k, x, y) => { const w = WZ[k];
        if (k === 0) return md(y, 46 * fW) < 2.2 * fW && md(x + Math.floor(y / (46 * fW)) * 53, 140 * fW) > 18 * fW ? 0.16 : 0;      // trzeciorzęd: delikatne warstwowanie iłów
        if (k >= 6) return 0;      // warstwy [FM] na ścianie są małe – desenie ma szuflada i rycina w panelu
        if (w === 'kółka') { const ry = Math.floor(y / (30 * fW)), dx = md(x + (ry % 2) * 18 * fW, 36 * fW) - 18 * fW, dy = md(y, 30 * fW) - 15 * fW; return Math.abs(Math.hypot(dx, dy) - 7.5 * fW) < 1.7 * fW ? 0.5 : 0; }
        if (w === 'pionowe kreski') { const kol = Math.floor(x / (22 * fW)); return md(x, 22 * fW) < 3.4 * fW && md(y + (kol % 2) * 13 * fW, 26 * fW) < 16 * fW ? 0.42 : 0; }
        if (w === 'kreski poziome') return md(y, 13 * fW) < 2.8 * fW && md(x + Math.floor(y / (13 * fW)) * 37, 80 * fW) > 9 * fW ? 0.45 : 0;
        return 0; };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x, k = KW[p]; if (k === 255) continue;
        const q = KRGB[k], g = 1 - desen(k, x, y); let r = q[0] * g, gg = q[1] * g, b = q[2] * g, gr = 0;
        for (const [ox, oy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const xx = x + ox, yy = y + oy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const n = KW[yy * W + xx];
          if (n !== k) gr = Math.max(gr, n === 255 ? 0.9 : (n === 0 || k === 0) && n < 6 && k < 6 ? 0.85 : 0.55); }      // 0,9 – dzisiejszy teren / dno; 0,85 – strop trzeciorzędu
        if (gr) { r = r * (1 - gr) + 45 * gr; gg = gg * (1 - gr) + 35 * gr; b = b * (1 - gr) + 25 * gr; }
        DI[p * 4] = r; DI[p * 4 + 1] = gg; DI[p * 4 + 2] = b; DI[p * 4 + 3] = 255; }
      xb.putImageData(im, 0, 0);
      let ostL = null, sSkala = null;
      function rysujSciane(L) {      // ściana cięcia: warstwy [P] i [FM] (obraz stały) + woda do bieżącego lustra + podziałka wysokości
        cx.clearRect(0, 0, W, H); cx.drawImage(baza, 0, 0);
        KOLUMNY.forEach(([zT, , zF], i) => { const dol = Math.max(zT, zF == null ? -1e9 : zF); if (dol < L) { cx.fillStyle = KOL.W; cx.fillRect(i, Y(L), 1.2, Y(dol) - Y(L)); cx.fillStyle = '#1f5f99'; cx.fillRect(i, Y(L) - 2 * fW, 1.2, 4 * fW); } });
        cx.lineWidth = 7 * fW; cx.strokeStyle = '#c8501e'; cx.strokeRect(X(0), Y(F1), X(LP.zakres_x[1]) - X(0), Y(F0) - Y(F1));      // ramka: ten wycinek ściany pokazuje lupa
        if (sSkala != null) { const ix = X(sSkala);      // podziałka: listwa 0–160 m n.p.m., kreski co 10 m, dłuższe co 50 m (napisy – podpisy HTML obok)
          cx.fillStyle = 'rgba(255,255,255,.95)'; cx.fillRect(ix - 7 * fW, Y(160), 14 * fW, Y(Z0 + 2) - Y(160)); cx.fillStyle = '#14283f'; cx.fillRect(ix - 1.5 * fW, Y(160), 3 * fW, Y(0) - Y(160));
          for (let z = 0; z <= 160; z += 10) { const g = z % 50 === 0, d = (g ? 22 : 11) * fW; cx.fillRect(ix - d, Y(z) - (g ? 2.5 : 1.5) * fW, 2 * d, (g ? 5 : 3) * fW); } }
        tSc.needsUpdate = true;
      }
      const tSc = new THREE.CanvasTexture(cv); tSc.anisotropy = ren.capabilities.getMaxAnisotropy(); tSc.minFilter = THREE.LinearMipmapLinearFilter; tSc.generateMipmaps = true;      // mipmapy: desenie bez migotania z daleka
      const kat = Math.atan2(-(-uN), uE);      // oś x płaszczyzny wzdłuż u (w modelu: (uE, −uN)); ścianę i szufladę oglądamy od tyłu (z SW), więc wschód jest po prawej
      const gS = new THREE.PlaneGeometry((s1 - s0) / 1000, (Z1 - Z0) * PRZEW / 1000), mS = new THREE.Mesh(gS, new THREE.MeshBasicMaterial({map: tSc, alphaTest: 0.5, side: THREE.DoubleSide}));
      const pSr = naS((s0 + s1) / 2), cS = naModel(pSr[0], pSr[1], (Z0 + Z1) / 2 - LUSTRO); mS.position.set(cS.x + nx * 0.0006, cS.y, cS.z + nz * 0.0006); mS.rotation.y = kat; mS.visible = false; sc.add(mS);
      // LUPA: górne piętro ([FM] ryc. 2) jest na ścianie w skali rzeczywistej – pasek 437 m × 9 m, za mały do czytania. Dlatego nad ścianą stoi jego powiększenie
      // (przewyższenie ryciny PRZEW_FM, ok. 12×) z niebem i wodą w tle, a od ramki na ścianie prowadzi do niego klin. Do 3.12.2026 była to „szuflada” wielkości
      // samego wycinka, z białym tłem – po przeniesieniu linii na Wyspę z kutrem wypadła na tle lądu i wyglądała jak błąd (zgłoszenie właściciela).
      // Położenie i wielkość lupy ustala kameraCiecia() pod bieżący kadr (LU: k – powiększenie poziome, sC – środek wzdłuż linii, zB – spód w m n.p.m.).
      const F0 = 109.2, F1 = 118.3, FX = LP.zakres_x[1], FW = 1536, FH = Math.round(FW * (F1 - F0) * PRZEW_FM / FX), cf = document.createElement('canvas'); cf.width = FW; cf.height = FH; const xf = cf.getContext('2d', {willReadFrequently: true});
      const XF = x => x / FX * FW, YF = z => (F1 - z) / (F1 - F0) * FH, LU = {k: 3.6, sC: FX / 2, zB: 140};
      const tF = new THREE.CanvasTexture(cf); tF.minFilter = THREE.LinearFilter; tF.generateMipmaps = false; tF.anisotropy = tSc.anisotropy;
      const zaokr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
      // chorągiewki dat: najstarsza i najmłodsza próbka (pozostałe – kropki; opis pod modelem). Młodsza stoi nad wyspą (podpis na niebie, po zachodniej stronie nóżki), starsza wisi pod dolną krawędzią lupy – nie zasłaniają rysunku ani siebie.
      const FLAGI = [[500, 116.6, false], [9200, F0 - 0.2, true]].map(([w, z, pod]) => ({t: LP.daty.find(q => q.wiek_bp === w && q.gdzie === 'przekrój'), z, pod})).filter(q => q.t);
      function rysujSzuflade(L) {
        xf.clearRect(0, 0, FW, FH); xf.save(); zaokr(xf, 2, 2, FW - 4, FH - 4, 30); xf.clip();
        const nb = xf.createLinearGradient(0, 0, 0, FH); nb.addColorStop(0, '#b9d5ea'); nb.addColorStop(1, '#e6f1f7'); xf.fillStyle = nb; xf.fillRect(0, 0, FW, FH);      // niebo jak nad modelem
        xf.fillStyle = LEG.piasek_glacifluwialny.kolor; xf.beginPath(); xf.moveTo(0, FH); xf.lineTo(0, YF(fmT[0][1])); fmT.forEach(q => xf.lineTo(XF(q[0]), YF(q[1]))); xf.lineTo(FW, YF(fmT[fmT.length - 1][1])); xf.lineTo(FW, FH); xf.closePath(); xf.fill();      // podłoże do spodu lupy
        LP.warstwy.forEach(w => { xf.fillStyle = LEG[w.klucz].kolor; wielokat(xf, w.wielokat, XF, YF); });
        xf.fillStyle = 'rgba(63,134,194,.88)'; for (let i = 0; i < FW; i++) { const z = fmTer(i / FW * FX); if (z != null && z < L) xf.fillRect(i, YF(L), 1.2, YF(z) - YF(L)); }
        xf.lineWidth = 4; xf.lineJoin = 'round'; xf.strokeStyle = '#3a2a1c'; xf.beginPath(); fmT.forEach((q, i) => (i ? xf.lineTo(XF(q[0]), YF(q[1])) : xf.moveTo(XF(q[0]), YF(q[1])))); xf.stroke();
        LP.lustra.forEach(l => { if (l.poziom < F0) return; xf.strokeStyle = l.poziom > 113 ? '#a0522d' : '#1f5f99'; xf.setLineDash(l.poziom > 113 ? [16, 11] : []); xf.lineWidth = 4; l.odcinki.forEach(([a, b]) => { xf.beginPath(); xf.moveTo(XF(a), YF(l.poziom)); xf.lineTo(XF(b), YF(l.poziom)); xf.stroke(); }); }); xf.setLineDash([]);
        FLAGI.forEach(g => { [['#fff', 9], ['#c8501e', 4]].forEach(([k, gr]) => { xf.strokeStyle = k; xf.lineWidth = gr; xf.beginPath(); xf.moveTo(XF(g.t.x), YF(g.t.z)); xf.lineTo(XF(g.t.x), YF(g.z)); xf.stroke(); }); });      // nóżka chorągiewki: od próbki do podpisu
        LP.daty.forEach(t => { if (t.gdzie !== 'przekrój') return; const gl = FLAGI.some(g => g.t === t); xf.fillStyle = '#c8501e'; xf.strokeStyle = '#fff'; xf.lineWidth = gl ? 4 : 3; xf.beginPath(); xf.arc(XF(t.x), YF(t.z), gl ? 13 : 8, 0, 6.283); xf.fill(); xf.stroke(); });
        xf.restore(); xf.strokeStyle = '#c8501e'; xf.lineWidth = 8; zaokr(xf, 5, 5, FW - 10, FH - 10, 27); xf.stroke(); tF.needsUpdate = true;
      }
      const FWm = FX / 1000, FHm = (F1 - F0) * PRZEW / 1000, gF = new THREE.PlaneGeometry(FWm, FHm); gF.translate(0, FHm / 2, 0);
      const mF = new THREE.Mesh(gF, new THREE.MeshBasicMaterial({map: tF, alphaTest: 0.5, side: THREE.DoubleSide}));
      mF.rotation.y = kat; mF.visible = false; mF.renderOrder = 21; sc.add(mF);
      // klin od ramki na ścianie do spodu lupy (półprzezroczysty; rysowany raz na ustawienie lupy)
      const ck = document.createElement('canvas'); ck.width = 512; ck.height = 128; const xk = ck.getContext('2d'), tK = new THREE.CanvasTexture(ck); tK.minFilter = THREE.LinearFilter; tK.generateMipmaps = false;
      const gK = new THREE.PlaneGeometry(1, 1); gK.translate(0, 0.5, 0);
      const mK = new THREE.Mesh(gK, new THREE.MeshBasicMaterial({map: tK, transparent: true, depthWrite: false, side: THREE.DoubleSide})); mK.rotation.y = kat; mK.visible = false; mK.renderOrder = 20; sc.add(mK);
      let klinKlucz = '';
      const yM = z => (z - LUSTRO) * PRZEW / 1000, ROGI = [0, 1, 2, 3].map(() => new THREE.Vector3());
      function ustawLupe(f) {      // f = 0: lupa leży na swoim wycinku ściany (skala rzeczywista); f = 1: stoi powiększona nad ścianą
        const sx = 1 + (LU.k - 1) * f, sy = 1 + (LU.k * PRZEW_FM / PRZEW - 1) * f, sC = FX / 2 + (LU.sC - FX / 2) * f, zB = F0 + (LU.zB - F0) * f, p2 = naS(sC), v = naModel(p2[0], p2[1], 0), od = 0.006;
        mF.position.set(v.x + nx * od, yM(zB), v.z + nz * od); mF.scale.set(sx, sy, 1);
        const wys = yM(zB) - yM(F1), u0 = 0.5 + (0 - sC) / (FX * sx), u1 = 0.5 + (FX - sC) / (FX * sx); mK.visible = f >= 1 && wys > 0.002;
        if (mK.visible) { mK.position.set(v.x + nx * (od - 0.001), yM(F1), v.z + nz * (od - 0.001)); mK.scale.set(FWm * sx, wys, 1);
          const kl = [u0, u1, wys / (FWm * sx)].map(q => q.toFixed(4)).join(); if (kl !== klinKlucz) { klinKlucz = kl; 
            xk.clearRect(0, 0, 512, 128); xk.beginPath(); xk.moveTo(4, 0); xk.lineTo(508, 0); xk.lineTo(u1 * 512, 128); xk.lineTo(u0 * 512, 128); xk.closePath(); xk.fillStyle = 'rgba(200,80,30,.16)'; xk.fill();
            xk.strokeStyle = 'rgba(200,80,30,.95)'; xk.lineWidth = 9; [[4, u0], [508, u1]].forEach(([a, b]) => { xk.beginPath(); xk.moveTo(a, 0); xk.lineTo(b * 512, 128); xk.stroke(); }); tK.needsUpdate = true; } }
        const hw = FWm * sx / 2, ux = Math.cos(kat), uz = -Math.sin(kat), y1 = mF.position.y + FHm * sy;      // rogi lupy w scenie – dla układacza podpisów
        ROGI.forEach((r, i) => r.set(mF.position.x + (i % 2 ? hw : -hw) * ux, i < 2 ? mF.position.y : y1, mF.position.z + (i % 2 ? hw : -hw) * uz));
        return {sx, sy, sC, zB};
      }
      // punkt lupy w scenie: x [m wzdłuż ryciny], z [m n.p.m. wg osi ryciny]
      const naLupie = (st, x, z, cel) => { const p2 = naS(st.sC + (x - FX / 2) * st.sx), v = naModel(p2[0], p2[1], 0); return cel.set(v.x + nx * 0.009, yM(st.zB) + (z - F0) * PRZEW / 1000 * st.sy, v.z + nz * 0.009); };
      // podpisy warstw na ścianie – HTML nad modelem (teksturę oglądamy od tyłu, napis w niej byłby lustrzany); krótkie, kolizje rozstrzyga podpisy()
      const sMin = sM, naSc = (s, z) => { const p2 = naS(s), v = naModel(p2[0], p2[1], z - LUSTRO); return v.set(v.x + nx * 0.004, v.y, v.z + nz * 0.004); };
      const plat = (k, iA, iB, pref) => {      // najgrubszy w pionie płat warstwy k między kolumnami iA–iB (bliższe pref ważniejsze) → [s, z środka płata]
        let naj = null, wyn = -1; for (let i = Math.max(0, Math.round(iA)); i <= Math.min(W - 1, iB); i += 6) { let j = 0;
          while (j < H) { if (KW[j * W + i] !== k) { j++; continue; } const j0 = j; while (j < H && KW[j * W + i] === k) j++; const g = (j - j0) / (1 + Math.abs(i - pref) / (W * 0.12)); if (g > wyn) { wyn = g; naj = [sI(i), zR((j0 + j) / 2)]; } } }
        return naj; };
      // podpisy kotwiczone w bieżącym kadrze (kotwice(sA, sB) z kameraCiecia): najgrubszy płat warstwy w kadrze, kolejne warstwy w różnych miejscach kadru
      const GEO = [['dno kopalnej doliny · ok. 60 m [P]', 5, 1.05], ['strop trzeciorzędu', 0, 1.06], ['iły i piaski trzeciorzędu (miocen)', 0, 1.1], ['gliny zwałowe', 2, 1.2], ['piaski i żwiry wód lodowcowych', 3, 1.15], ['iły zastoiskowe', 4, 1.25]]
        .map(([t, k, pr]) => { const o = dodaj(t, new THREE.Vector3(), 'warstwa', pr); o.ukryj = true; o.ciecie = true; o.geo = true; o.k = k; o.t0 = t; return o; });
      function kotwice(sA, sB) {      // s rośnie ku zachodowi = w lewo na ekranie; iA – wschodni (prawy) brzeg kadru
        const iA = Math.round(X(sA + (sB - sA) * 0.08)), iB = Math.round(X(sB - (sB - sA) * 0.16)), u = f => Math.round(iA + (iB - iA) * f);
        const pref = [Math.min(iB, Math.max(iA, iMin)), 0, u(0.5), u(0.6), u(0.15), u(0.85)];
        GEO.forEach((o, n) => { let pq = null;
          if (n === 1) { let naj = -1; for (let i = iA; i <= iB; i += 6) { let j = 0; while (j < H && KW[j * W + i] !== 0) j++; const z = zR(j), g = z - Math.abs(i - iA) / W * 40; if (j < H && g > naj) { naj = g; pq = [sI(i), z + 3]; } }      // najwyżej leżący strop w kadrze, bliżej wschodu
            if (pq) o.e.textContent = o.t0 + (pq[1] > 93 ? ' · ok. 100 m' : ''); }
          else pq = plat(o.k, iA, iB, pref[n]);
          o.brak = !pq; if (pq) o.v.copy(naSc(pq[0], pq[1])); o.wym = {}; });
      }
      kotwice(sE - 200, sZ + 200);
      const SKALA = [0, 50, 100, 150].map(z => { const o = dodaj(z ? z + ' m' : '0 m n.p.m.', new THREE.Vector3(), 'skala', 1.01); o.ukryj = true; o.ciecie = true; o.geo = true; o.lewo = true; o.z = z; return o; });
      const ustawSkale = s => { sSkala = s; SKALA.forEach(o => o.v.copy(naSc(s, o.z))); ostL = null; };
      FLAGI.forEach(g => { const o = dodaj(dataTekst(g.t), new THREE.Vector3(), 'data', 0.9); o.g = g; o.pod = g.pod; o.wlewo = true; o.lupa = true; o.ukryj = true; o.ciecie = true; etDaty.push(o);
        if (g.t.kal_napis) o.e.title = 'data radiowęglowa ' + g.t.wiek_bp + '±' + g.t.blad + ' BP' + (g.t.kod_lab ? ' (' + g.t.kod_lab + ')' : '') + ', kalibracja IntCal20'; });      // 04.12.2026: na chorągiewce data kalendarzowa (pola kal_ z skrypty/kalibracja_14c.py), pierwotna – w podpowiedzi i na liście pod modelem
      const wybierz = (tr, cvs, map) => {      // nazwa warstwy z barwy piksela tekstury (najbliższa barwa z legendy)
        const [px, py] = map(tr.uv), d = cvs.getContext('2d').getImageData(Math.max(0, Math.min(cvs.width - 1, Math.round(px))), Math.max(0, Math.min(cvs.height - 1, Math.round(py))), 1, 1).data;
        if (d[3] < 128) return null; const hx = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)); let naj = null, dn = 1e9;
        Object.entries(LEG).concat([['_woda', {kolor: KOL.W, nazwa: 'Woda jeziora'}], ['_wodaF', {kolor: '#5795c6', nazwa: 'Woda jeziora'}]]).forEach(([k, v]) => { const c = hx(v.kolor), q = (c[0] - d[0]) ** 2 + (c[1] - d[1]) ** 2 + (c[2] - d[2]) ** 2; if (q < dn) { dn = q; naj = [k, v]; } });
        return dn < 2200 ? naj : null; };
      SC = {LU, FX, sModelu: v => ((v.x - aM.x) * uE - (v.z - aM.z) * uN) * 1000, sSkali: () => sSkala, ustawLupe, naLupie, ROGI, nx, nz, d0, dMax: Math.max(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => a * MD.szer_m / 2000 * nx + b * MD.wys_m / 2000 * nz)) - d0 + 0.05, mS, mF, mK, cv, rysujSciane, rysujSzuflade,
            naS, Z0, Z1, F0, F1, kat, s0, s1, sMin, naSc,
            trafSciana: tr => { const i = Math.min(W - 1, Math.max(0, Math.floor(tr.uv.x * W))), j = Math.min(H - 1, Math.max(0, Math.floor((1 - tr.uv.y) * H))), z = Z0 + tr.uv.y * (Z1 - Z0), [zT, , zF] = KOLUMNY[i], dol = Math.max(zT, zF == null ? -1e9 : zF);
              if (ostL != null && z > dol && z < ostL) return {w: ['woda', {nazwa: 'Woda jeziora', zrodlo: ''}], z};      // woda – do bieżącego lustra
              const k = KW[j * W + i]; return k === 255 ? null : {w: [KL[k], LEG[KL[k]]], z}; },
            GEO, SKALA, ustawSkale, kotwice, sE, sM, sZ,
            trafSzuflada: tr => { const z = F0 + tr.uv.y * (F1 - F0), zT = fmTer(tr.uv.x * FX); if (zT == null || z > zT) return ostL != null && zT != null && z < ostL ? {w: ['woda', {nazwa: 'Woda jeziora', zrodlo: ''}], z} : null;      // nad terenem ryciny: woda albo niebo
              const w = wybierz(tr, cf, uv => [uv.x * FW, (1 - uv.y) * FH]); return w && {w, z}; },
            ostL: () => ostL, ustawL: L => { ostL = L; }};
      return SC;
    }
    function ciecie(wl) {      // włącz / wyłącz przekrój; zwraca false, gdy brak danych
      if (wl && !budujCiecie()) return false; CI.wl = wl; CI.t0 = performance.now(); CI.koniec = false;
      DO_CIECIA.forEach(m => { m.clippingPlanes = wl ? [CI.plaszcz] : null; m.needsUpdate = true; }); ren.localClippingEnabled = wl;
      if (SC) { SC.mS.visible = SC.mF.visible = wl; if (!wl) SC.mK.visible = false; if (wl) SC.ustawL(null); }
      if (!wl) { U.uCiecie.value.w = 0; etFM.ukryj = true; etDaty.forEach(o => { o.ukryj = true; }); if (SC) SC.GEO.concat(SC.SKALA).forEach(o => { o.ukryj = true; }); }
      return true;
    }
    const wF = new THREE.Vector3();
    function ciecieKlatka(poz) {      // animacja: płaszczyzna przesuwa się od NE do linii przekroju (0,9 s), potem z ramki na ścianie rośnie lupa [FM] (0,9 s); ograniczony ruch = od razu
      if (!CI.wl || !SC) return; const t = (performance.now() - CI.t0) / 900, p = spokojnie ? 1 : Math.min(1, t), q = spokojnie ? 1 : Math.min(1, Math.max(0, t - 1)), e = p * p * (3 - 2 * p), f = q * q * (3 - 2 * q);
      const d = SC.d0 + (1 - e) * SC.dMax; U.uCiecie.value.set(SC.nx, SC.nz, d, 1); CI.plaszcz.normal.set(-SC.nx, 0, -SC.nz); CI.plaszcz.constant = d; CI.d = d;
      const L = LUSTRO - poz; if (SC.ostL() == null || Math.abs(SC.ostL() - L) > 0.08) { SC.ustawL(L); SC.rysujSciane(L); SC.rysujSzuflade(L); }      // woda na ścianie i w szufladzie = bieżące lustro (maszyna czasu, spuszczanie)
      const st = SC.ustawLupe(f); SC.mF.visible = q > 0.02;
      SC.naLupie(st, SC.FX / 2, SC.F1 + 0.35, etFM.v); etFM.ukryj = q < 1; SC.GEO.concat(SC.SKALA).forEach(o => { o.ukryj = p < 1 || !!o.brak; });
      etDaty.forEach(o => { SC.naLupie(st, o.g.t.x, o.g.z, o.v); o.ukryj = q < 1; });
    }
    const dataTekst = t => { if (t.kal_napis) return t.kal_napis; const l = t.wiek_bp; return l < 1000 ? 'ok. ' + l + ' lat temu' : 'ok. ' + (Math.round(l / 100) / 10).toFixed(1).replace('.', ',') + ' tys. lat temu'; };
    const odcieta = v => CI.wl && CI.d != null && v.x * U.uCiecie.value.x + v.z * U.uCiecie.value.y > CI.d;
    function kameraCiecia() {      // kadr na ścianę z SW (zachód po lewej): cała kopalna dolina z krawędziami i wstawka [FM] przy Wyspie z kutrem (nr 3), w pionie 0–160 m n.p.m.
      if (!budujCiecie()) return null; const w = scena.clientWidth / Math.max(1, scena.clientHeight), tel = w < 0.9, tg = Math.tan(16 * Math.PI / 180);
      // telefon: od osi doliny do zachodniej krawędzi i wstawki [FM] (wąsko – podpisy muszą zostać czytelne); komputer: obie krawędzie doliny i wstawka [FM]
      const sA = tel ? SC.sM - 250 : SC.sE - 200, sB = Math.max(SC.sZ, LP_X1()) + (tel ? 120 : 250), pol = (sB - sA) / 2000, zc = tel ? 108 : 205;      // cel nad środkiem ściany: ściana w dolnej części kadru, nad nią model (jak blokdiagram)
      const p2 = SC.naS((sA + sB) / 2), c = naModel(p2[0], p2[1], zc - LUSTRO), wysPol = 0.5 * 175 * PRZEW / 1000;
      const r = Math.min(6, Math.max(1.2, Math.max(pol * 1.04 / (tg * w), wysPol * 1.12 / tg)));
      SC.ustawSkale(sB - (sB - sA) * (tel ? 0.06 : 0.035)); SC.kotwice(sA, sB);
      CI.kadr = [r, c]; lupaKadr(r, c);
      return {x: c.x, y: c.y, z: c.z, th: Math.atan2(SC.nx, SC.nz), ph: tel ? 1.3 : 1.24, r};
    }
    const LP_X1 = () => PR.lupawsko.zakres_x[1];
    // lupa [FM] pod kadr (kamera w odległości r od celu c, patrzy prostopadle na ścianę): ok. 70 % szerokości płótna, najwyżej 340 px; środek nad swoim wycinkiem ściany,
    // dosunięty tak, by nie wyjść za kadr, na podziałkę ani (telefon) pod słupek przycisków; spód do 30 px nad ścianą (na niskim płótnie mniej – tytuł ma się zmieścić pod wykresem lustra). Wołane przy wejściu w przekrój i po zmianie rozmiaru płótna (pokaz pełnoekranowy).
    function lupaKadr(r, c) { const cw = scena.clientWidth, ch = Math.max(1, scena.clientHeight), mpx = 2000 * r * Math.tan(16 * Math.PI / 180) / ch, LU = SC.LU, FX = SC.FX, sSr = SC.sModelu(c), szer = Math.min(340, Math.max(200, cw * 0.7)) * mpx;
      const lo = sSr - cw / 2 * mpx + (cw < 600 ? 74 : 12) * mpx + szer / 2, hi = Math.min(sSr + cw / 2 * mpx - 10 * mpx, SC.sSkali() == null ? 1e9 : SC.sSkali() - 14 * mpx) - szer / 2;
      LU.k = szer / FX; LU.sC = lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, FX / 2)); LU.zB = SC.F1 + Math.min(30, ch * 0.06) * mpx / PRZEW; }
    const rz = new THREE.Vector3(); let lupaEkr = null;      // lupaEkr: prostokąt lupy na ekranie z ostatniej klatki (do testów)
    // Podpisy na modelu (po recenzji C1–C3): zachłanne rozmieszczanie według priorytetu. Podpis, który nachodzi na już postawiony (albo na wstęgę,
    // przyciski czy podpowiedź), znika – numer wyspy najpierw próbuje wersji krótkiej. Podpis wychodzący za kadr: ważne (prio ≤ 1) dosuwamy do krawędzi,
    // pozostałe chowamy. Wymiary podpisu mierzymy raz dla danego tekstu (bez odczytu układu w każdej klatce).
    const PRZESZK = ['wstega', 'podpowiedz', 'ciecie-podp', 'prolog-podp', 'prolog-napis', 'pokaz-zamknij'].map(id => document.getElementById(id)).concat([document.querySelector('.mapa-przyciski')]);
    const wymiar = (o, t) => { let q = o.wym[t]; if (!q) { if (o.e.textContent !== t) o.e.textContent = t; const d = o.e.style.display; o.e.style.display = ''; q = o.wym[t] = [o.e.offsetWidth, o.e.offsetHeight]; o.e.style.display = d; } return q; };
    const zachodzi = (a, L) => L.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
    function podpisy() { const w = scena.clientWidth, h = scena.clientHeight, daleko = O.r > (w < 600 ? 6.5 : 9);      // z daleka same numery wysp, bez głębin i wraku – żeby podpisy się nie zlewały
      const kr = etyk.getBoundingClientRect(), zaj = [];
      // widoczność przeszkody sprawdzamy przez getClientRects, nie offsetParent: stos przycisków na telefonie jest position:fixed
      PRZESZK.forEach(e => { if (!e || e.hidden || !e.getClientRects().length) return; const r = e.getBoundingClientRect(); if (r.width && r.height) zaj.push([r.left - kr.left - 4, r.top - kr.top - 4, r.right - kr.left + 4, r.bottom - kr.top + 4]); });
      let lupaR = null;      // lupa [FM] na ekranie: obce podpisy pod nią znikają, jej własne (tytuł, chorągiewki dat) zostają
      if (CI.wl && SC && SC.mF.visible) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9, ok = true; SC.ROGI.forEach(v => { rz.copy(v).project(kam); if (rz.z >= 1) ok = false; const x = (rz.x + 1) / 2 * w, y = (1 - rz.y) / 2 * h; a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); if (ok) lupaR = [[a - 3, b - 3, c + 3, d + 3]]; }
      lupaEkr = lupaR ? lupaR[0].map(Math.round) : null;
      const kand = [];
      ET.forEach(o => { if (o === pomiar && o.e.hidden) return; o.wid = false;
        if (o.ukryj || (o.dzis && dawne) || (bezWysp && o.pelny) || (!o.ciecie && odcieta(o.v))) return;
        rz.copy(o.v).project(kam); if (!(rz.z < 1 && Math.abs(rz.x) < 1.05 && Math.abs(rz.y) < 1.05 && (o.klasa !== 'gl' || (!daleko && (K.poziom() > 0.5 || O.r < 7))) && !(o.blisko && daleko))) return;
        o.x = (rz.x + 1) / 2 * w; o.y = (1 - rz.y) / 2 * h; kand.push(o); });
      kand.sort((a, b) => a.prio - b.prio);
      // wyspa niższa niż bieżące lustro (sceny 113,5 m i 116 m; poziom < 0 = woda wyżej niż dziś): sam numer z dopiskiem „pod wodą”, przyciemniony; pod lodem (prolog) wody nie ma
      kand.forEach(o => { o.zal = o.wys != null && !bezLasu && -K.poziom() > o.wys + 0.02; const warianty = o.pelny ? (o.zal ? [o.krotki + ' · pod wodą'] : daleko ? [o.krotki] : [o.pelny, o.krotki]) : [o.e.textContent];
        for (const t of warianty) { const [ww, hh] = wymiar(o, t); let x0 = o.lewo ? o.x + 9 : o.wlewo ? o.x + (o.pod ? 5 : -7) - ww : o.x - ww / 2, y0 = o.lewo ? o.y - hh / 2 : o.pod ? o.y : o.wlewo ? o.y - hh / 2 : o.y - 1.3 * hh;      // wlewo: chorągiewka daty – podpis po lewej stronie nóżki (pod: pod kotwicą)
          const mg = o.lupa || o.geo ? 8 : 2;      // podpisy przekroju i lupy: co najmniej 8 px od krawędzi ekranu
          if (x0 < mg || y0 < 2 || x0 + ww > w - mg || y0 + hh > h - 2) { if (o.prio > 1 && !o.geo) continue; x0 = Math.min(w - mg - ww, Math.max(mg, x0)); y0 = Math.min(h - 2 - hh, Math.max(2, y0)); }
          const r = [x0, y0, x0 + ww, y0 + hh]; if (o.prio > 0 && (zachodzi(r, zaj) || (lupaR && !o.lupa && zachodzi(r, lupaR)))) continue;
          zaj.push(r); o.wid = true; o.tx = t; o.x0 = x0; o.y0 = y0; break; } });
      ET.forEach(o => { if (o === pomiar && o.e.hidden) return; if (!o.wid) { if (o.e.style.display !== 'none') o.e.style.display = 'none'; return; }
        if (o.e.textContent !== o.tx) o.e.textContent = o.tx; if (o.e.style.display) o.e.style.display = ''; const op = o.zal ? '0.55' : ''; if (o.e.style.opacity !== op) o.e.style.opacity = op; o.e.style.transform = 'translate(' + o.x0.toFixed(1) + 'px,' + o.y0.toFixed(1) + 'px)'; }); }
    function rysuj() { if (prChce !== prJest) { prJest = prChce; ren.setPixelRatio(PR_BAZ * prJest); }      // gest: mniej pikseli; po geście ostra klatka
      kam.position.set(O.cel.x + O.r * Math.sin(O.ph) * Math.sin(O.th), Math.max(0.15, O.cel.y + O.r * Math.cos(O.ph)), O.cel.z + O.r * Math.sin(O.ph) * Math.cos(O.th)); kam.lookAt(O.cel); okolicaStan(); ren.render(sc, kam); podpisy(); }
    const obsRozm = new ResizeObserver(() => { rozmiar(); if (K.wolnoRysowac()) rysuj(); }); obsRozm.observe(scena);
    // obracanie i pomiar: jeden palec albo mysz – obrót; dwa palce albo kółko – przybliżenie; krótkie dotknięcie – głębokość w tym miejscu
    const pal = new Map(), promien = new THREE.Raycaster(); let rozst = 0, start = null;
    scena.addEventListener('pointerdown', e => { K.dotyk(); scena.setPointerCapture(e.pointerId); pal.set(e.pointerId, [e.clientX, e.clientY]); start = [e.clientX, e.clientY, performance.now()]; scena.style.cursor = 'grabbing'; });
    scena.addEventListener('pointermove', e => { if (!pal.has(e.pointerId)) return; K.dotyk(); const st = pal.get(e.pointerId); pal.set(e.pointerId, [e.clientX, e.clientY]);
      if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) { start = null; O.ruszona = true; K.przerwijLoty(); podp.hidden = true; prChce = PR_GEST; }
      if (start) return;
      if (pal.size === 1) { O.th -= (e.clientX - st[0]) * 0.006; O.ph = Math.min(1.45, Math.max(0.12, O.ph - (e.clientY - st[1]) * 0.005)); }
      else { const p = [...pal.values()], dl = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); if (rozst) O.r = Math.min(26, Math.max(1.4, O.r * rozst / dl)); rozst = dl; } });
    const koniec = e => { pal.delete(e.pointerId); rozst = 0; scena.style.cursor = 'grab'; if (!pal.size) prChce = 1; K.dotyk();
      if (start && performance.now() - start[2] < 500) K.stukniecie();
      if (start && performance.now() - start[2] < 500) { const b = scena.getBoundingClientRect(); promien.setFromCamera({x: (e.clientX - b.left) / b.width * 2 - 1, y: -((e.clientY - b.top) / b.height * 2 - 1)}, kam); const cele = CI.wl && SC ? [SC.mF, SC.mS, teren] : [teren];
        const tr = promien.intersectObjects(cele).find(q => q.object.visible && (q.object !== teren || !odcieta(q.point))), f1 = x => x.toFixed(1).replace('.', ',');
        let tekst = null;
        if (tr && tr.object !== teren) { const w = tr.object === SC.mF ? SC.trafSzuflada(tr) : SC.trafSciana(tr);      // ściana przekroju: nazwa warstwy i wysokość
          if (w) tekst = w.w[1].nazwa + (tr.object === SC.mS && /^P_/.test(w.w[0]) ? ' · przekrój uproszczony' : '') + '\nok. ' + f1(w.z) + ' m n.p.m.' + (w.w[1].zrodlo ? ' · ' + w.w[1].zrodlo.split(',')[0] : ''); }
        else if (tr) { const k = Math.round(tr.uv.x * MD.w - 0.5), r = Math.round((1 - tr.uv.y) * MD.h - 0.5), [h, jez] = wysok(k, r), zn = LUSTRO + h;      // trzy liczby: głębokość, dno m n.p.m., do dna dawnej doliny
          tekst = jez && wPrzesmyku(k, r) ? 'przesmyk pod mostem · ok. 30–40 cm (pomiar ekajaki.pl)' : jez ? 'głębokość ' + f1(-h) + ' m · dno ' + f1(zn) + ' m n.p.m.' : (h < 10 ? f1(Math.max(0, h)) : h.toFixed(0)) + ' m nad jeziorem · ' + zn.toFixed(0) + ' m n.p.m.';      // nisko (wyspy, brzeg) z dokładnością 0,1 m
          if (dolinaZ && (U.uPrzezr.value > 0.2 || CI.wl)) { const zg = dolinaZ(k, r); tekst += '\n' + (zg < 66 ? 'do dna dawnej doliny' : 'do stropu trzeciorzędu') + ' ok. ' + Math.max(5, Math.round((zn - zg) / 5) * 5) + ' m · schemat'; } }
        if (tekst) { pomiar.v.copy(tr.point); pomiar.e.hidden = false; pomiar.e.textContent = tekst; clearTimeout(pomiar.t); pomiar.t = setTimeout(() => { pomiar.e.hidden = true; K.odswiez(100); }, 7000); O.ruszona = true; podp.hidden = true; } }
      start = null; };
    scena.addEventListener('pointerup', koniec); scena.addEventListener('pointercancel', e => { start = null; koniec(e); });
    scena.addEventListener('wheel', e => { e.preventDefault(); K.dotyk(); O.ruszona = true; K.przerwijLoty(); O.r = Math.min(26, Math.max(1.4, O.r * Math.exp(e.deltaY * 0.0012))); }, {passive: false});
    rozmiar();
    // --- „Rejs przez czas” (R-460, ETAP 3): render z kamery dopasowanej do zdjęcia z drona ---
    // NARZĘDZIE skryptu skrypty/czas_rendery.js (gotowe obrazy w img/czas/); strona sama tego nie woła.
    // k = {c: [E, N, h wzgl. dzisiejszego lustra, m], f: [kierunek E, N, U], u: [góra E, N, U], vfov: stopnie, w, h: piksele, poziom: lustro m n.p.m.}
    // Teren w skali rzeczywistej (scena ściśnięta w pionie 1:PRZEW, bez przewyższenia ×5). Poza modelem tło przezroczyste. Zwraca PNG jako dataURL.
    function zdjecie(k) {
      const v3 = a => new THREE.Vector3(a[0], a[2], -a[1]), kz = new THREE.PerspectiveCamera(k.vfov, k.w / k.h, 0.005, 90);
      kz.position.copy(naModel(k.c[0], k.c[1], 0)); kz.position.y = k.c[2] / 1000; kz.up.copy(v3(k.u)).normalize(); kz.lookAt(kz.position.clone().add(v3(k.f)));
      const st = {p: U.uPoziom.value, pr: U.uPrzezr.value, dno: mDno && mDno.visible, r: ren.getPixelRatio()};
      epoka(null); if (mDno) mDno.visible = false; U.uPoziom.value = LUSTRO - k.poziom; U.uPrzezr.value = 0; U.uFoto.value = 1; sc.scale.y = 1 / PRZEW; lasWoda(LUSTRO - k.poziom, false);
      ren.setPixelRatio(1); ren.setSize(k.w, k.h, false); ren.render(sc, kz); const url = scena.toDataURL('image/png');
      sc.scale.y = 1; U.uFoto.value = 0; U.uPoziom.value = st.p; U.uPrzezr.value = st.pr; if (mDno) mDno.visible = st.dno; lasWoda(st.p, st.pr > 0.001); ren.setPixelRatio(st.r); rozmiar();
      return url;
    }
    // animuje(): czy scena sama się zmienia (przesuwanie płaszczyzny cięcia i wysuwanie szuflady trwają 1,8 s) – pętla strony rysuje wtedy bez przerwy
    const animuje = () => CI.wl && !spokojnie && performance.now() - CI.t0 < 2000;
    // zwolnij(): po utracie kontekstu WebGL strona buduje model od nowa na nowym płótnie (A15) – stary renderer oddaje zasoby
    const zwolnij = () => { try { obsRozm.disconnect(); clearTimeout(pomiar.t); ren.dispose(); } catch (e) {} };
    return {U, O, rysuj, rozmiar, epoka, pod, ciecie, ciecieKlatka, kameraCiecia, zdjecie, dopasuj, kadr, dom, animuje, zwolnij, LOD_GORA: LOD_DOL + LOD_WYS, LOD_DOL, przekroje: !!PR, lupaEkran: () => lupaEkr, okolica: () => okolInfo};
};
