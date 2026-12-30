/* Kręgi: obraz. Jedno płótno WebGL2.
 * Epoki są narysowane z tego samego miejsca co zdjęcie z drona (ta sama kamera), więc cały widok da się
 * potraktować jak malowidło rozpięte na tafli jeziora: promień z ekranu trafia w taflę, tafla faluje,
 * a kolor bierzemy z miejsca, w które promień trafił. Dzięki temu fala naprawdę podnosi wodę, las i wieś.
 * Układ: x na wschód, y na północ, h w górę (metry), początek pod kamerą na poziomie jeziora.
 */
'use strict';
const Obraz = (() => {
  // Kamera wyliczona ze zdjęcia (24 X, dron): kierunek, góra, prawo, wysokość nad jeziorem, kąt widzenia.
  const F = [0.3515670338194661, 0.8982679415644305, -0.26365759213226403];
  const U = [0.08701740739580599, 0.24906143285191637, 0.9645705642802205];
  const P = [0.9321097529483826, -0.3620540123011362, 0.009396841764870267];
  const H0 = 321.4314, TH = Math.tan(33.147875592 * Math.PI / 180), V0 = 0.625, E0 = 408175.3257, N0 = 712557.5311;
  const HOR = 14000, STOPIEN = 133;                    // dalej niż HOR „odległość” liczymy kątem na niebie
  const dl = Math.hypot(P[0], P[1]), PG = [P[0] / dl, P[1] / dl];           // prawo na ziemi
  const df = Math.hypot(F[0], F[1]), FG = [F[0] / df, F[1] / df];           // przód na ziemi
  const naZiemi = (E, N) => [E - E0, N - N0];

  const WIERZCH = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;

  const SCENA = `#version 300 es
precision highp float; precision highp int; precision mediump sampler2DArray;
out vec4 wynik;
uniform vec2 uR; uniform vec4 uK; uniform vec3 uO; uniform float uT;
uniform sampler2D uA,uB,uMA,uMB,uLA,uLB,uSz,uDno,uNap,uLat,uGl,uTaf;
uniform sampler2DArray uSloje;
uniform vec4 uW;      // środek fali, promień czoła, wysokość
uniform vec4 uW2;     // długość fali, przejście (0/1), siła krawędzi, chropowatość czoła
uniform vec3 uKraw;   // barwa krawędzi
uniform vec3 uSl;     // skąd świeci słońce (kierunek poziomy, siła)
uniform vec4 uDrob[5];// drobne kręgi: środek, wiek, siła
uniform vec4 uWodaA,uWodaB;   // ruch odbić, iskry, migotanie jasnych smug, azymut iskier
uniform vec3 uIskA,uIskB;
uniform vec4 uMglaA,uMglaB;   // barwa i gęstość mgły, która płynie
uniform vec2 uCien;   // cienie chmur (A,B)
uniform vec4 uSwA[8],uSwB[8]; // światła: środek w obrazie, promień, jasność
uniform vec2 uIleSw; uniform vec4 uDia; uniform vec3 uDiaK;
uniform vec4 uNapis;  // środek na wodzie, szerokość, jasność
uniform vec4 uNapis2; // wysokość napisu, 0,0,0
uniform vec4 uLata; uniform float uLataSila;
uniform vec4 uFin;    // środek, faza, siła
uniform float uFinIle; uniform float uJasn; uniform vec2 uDryf;
uniform vec4 uPoz;    // opadająca woda: o ile metrów niżej, w którym gnieździe (1=A, 2=B), poziomice, świeżo odsłonięty brzeg
uniform vec4 uGrA,uGrB; // barwienie obrazu A i B: mnożnik i nasycenie
uniform vec2 uWy;     // wyspy: jak mocno przygasić resztę w obrazie A i B
uniform vec3 uWyS;    // wybrana wyspa: środek i promień
const vec3 F=vec3(${F}),U=vec3(${U}),P=vec3(${P});
const float H0=${H0}, TH=${TH}, V0=${V0}, HOR=${HOR}., ST=${STOPIEN}.;
const vec2 PG=vec2(${PG}),FG=vec2(${FG});
vec2 rzut(vec3 q){ float z=dot(q,F); return vec2(.5+dot(q,P)/z/(2.*TH), V0-dot(q,U)/z/(1.5*TH)); }
float ksztalt(float s){ return s<0. ? exp(-s*s*7.) : exp(-s*s*1.35/(1.+.55*s))*cos(s*4.6); }
float fala(float r){ return uW.w*ksztalt((uW.z-r)/uW2.x); }
float szum(vec2 p){ return texture(uSz,p).r; }
float swiatla(vec2 uv,vec4 s[8],int n){ float w=0.; for(int i=0;i<8;i++){ if(i>=n) break; vec2 d=(uv-s[i].xy)*vec2(1.,.75); w=max(w,s[i].w*smoothstep(s[i].z,s[i].z*.35,length(d))); } return w; }
// gd: x = prawdziwa głębokość dna widocznego w tym pikselu [m], y = czy na zdjęciu jest tu woda, z = wyspa
vec3 zalej(vec3 k,vec2 uv,vec2 prz,vec4 gd,vec2 p,float odl,float fg){
  float L=uPoz.x+((szum(p/64.)-.5)*.26+(szum(p/17.)-.5)*.05)*smoothstep(.2,1.5,uPoz.x),d=gd.x-L; vec3 taf=texture(uTaf,uv+prz*1.4).rgb; if(uPoz.x<2.5) taf=mix(uPoz.y<1.5?texture(uB,uv+prz).rgb:texture(uA,uv+prz).rgb,taf,smoothstep(.15,2.4,uPoz.x));
  vec3 s=k*mix(1.,mix(.52,.97,smoothstep(0.,3.4,-d)),step(d,0.)*(.35+.65*uPoz.w));
  float q=gd.x/5.,fw=max(fg,1e-4),li=(1.-smoothstep(.55,1.7,abs(fract(q+.5)-.5)/fw))*smoothstep(.55,.12,fw)*step(.5,q); s+=vec3(.80,.82,.74)*li*uPoz.z*.30*step(d,0.);
  float g=max(d,0.),t=1.-exp(-g*.62); vec3 w=mix(k*vec3(.60,.80,.78),taf,clamp(t*.96+.04,0.,1.)); w+=vec3(.95,.97,1.)*exp(-pow((d-.07)/.09,2.))*.20*smoothstep(3800.,700.,odl)*(.4+.6*uPoz.w);
  return mix(k,mix(s,w,smoothstep(-.02,.05,d)),gd.y); }
vec3 barwa(vec3 k,vec4 g){ float l=dot(k,vec3(.2126,.7152,.0722)); return mix(vec3(l),k,g.a)*g.rgb; }
float glebia(vec2 p){ vec2 q=(p-vec2(24.7,42.5))/vec2(2560.); return texture(uDno,vec2(q.x,1.-q.y)).r*25.5; }
void main(){
  vec2 e=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)/uR, uv=uK.xy+(e-.5)*uK.zw;
  vec3 d=normalize(F+(uv.x-.5)*2.*TH*P+(V0-uv.y)*1.5*TH*U);
  float H=H0+uO.z; bool ziemia=d.z<-.0021; vec2 p=vec2(0.); float r=0.,s=-9.,h=0.,nach=0.; vec2 uz=uv; float odl=60000.;
  vec2 kr=vec2(0.);
  if(ziemia){
    float t=-H/d.z; p=uO.xy+d.xy*t;
    if(uW.w>.01){
      float a=uW.w*1.03,t0=(H-a)/-d.z,t1=(H+a*.72)/-d.z; vec2 p0=uO.xy+d.xy*t0,p1=uO.xy+d.xy*t1;
      vec2 v=p1-p0,w0=uW.xy-p0; float kk=clamp(dot(w0,v)/dot(v,v),0.,1.),rmin=length(w0-v*kk),rmax=max(length(uW.xy-p0),length(uW.xy-p1));
      if(rmax>uW.z-uW2.x*4.5 && rmin<uW.z+uW2.x*1.1){
        float tp=t0,tt=t0,krok=(t1-t0)/22.; bool traf=false;
        for(int i=0;i<22;i++){ tt+=krok; if(H+d.z*tt<fala(length(uO.xy+d.xy*tt-uW.xy))){ traf=true; break; } tp=tt; }
        if(traf){ for(int i=0;i<5;i++){ float m=(tp+tt)*.5; if(H+d.z*m<fala(length(uO.xy+d.xy*m-uW.xy))) tt=m; else tp=m; } t=(tp+tt)*.5; p=uO.xy+d.xy*t; }
      }
    }
    odl=length(vec3(p-uO.xy,H)); vec2 dr=p-uW.xy; r=length(dr); kr=dr/max(r,.01);
    if(uW.w>.01){ float q=uW2.x*.03; nach=(fala(r+q)-fala(r-q))/(2.*q); }
    uz=rzut(vec3(p,-H0)); r=min(r,HOR);
  } else {
    vec2 k=normalize(uW.xy+vec2(1e-4)); float ang=degrees(acos(clamp(dot(d,vec3(k,0.)),-1.,1.))); r=HOR+ang*ST;
  }
  float wsk=szum(p/210.)-.5+(szum(p/61.+.3)-.5)*.6;
  s=(uW.z-r)/uW2.x; float m=uW2.y>1.5 ? uW2.y-2. : uW2.y>.5 ? smoothstep(-.05,.05,s+wsk*uW2.w*(ziemia?1.:0.)) : 0.;   // y>1.5: spokojne przenikanie zamiast fali
  if(!ziemia && uW2.y>.5 && uW2.y<1.5) m=smoothstep(-1.,1.,(uW.z-r)/420.);
  vec4 gd=vec4(0.); float mA=ziemia?texture(uMA,uz).r:0.,mB=ziemia&&uW2.y>.5?texture(uMB,uz).r:0.;
  if((uPoz.y>.5||uWy.x+uWy.y>0.)&&ziemia) gd=texture(uGl,uz); float fg=fwidth(gd.x*.2); if(uPoz.y>.5&&ziemia){ float pw=gd.y*smoothstep(0.,.8,gd.x-uPoz.x); if(uPoz.y<1.5) mA=pw; else mB=pw; }
  float mw=ziemia ? mix(mA,mB,m) : 0.;
  vec4 woda=mix(uWodaA,uWodaB,m);
  // woda: odbicia pływają, kręgi rozchodzą się po tafli
  vec2 prz=vec2(0.); float bl=0.,drob=0.;
  if(mw>.01){
    vec2 n1=texture(uSz,p/52.+uT*vec2(.010,.006)).rg-.5,n2=texture(uSz,p/19.-uT*vec2(.012,.017)).rg-.5; vec2 n=n1+n2*.6;
    prz=vec2(n.x*.28,n.y)*woda.x*.0021*(700./odl);
    for(int i=0;i<5;i++){ if(uDrob[i].w<=0.) continue; vec2 dd=p-uDrob[i].xy; float rr=length(dd),w=uDrob[i].z,front=15.+24.*w,sz=12.+9.*w; float ob=exp(-pow((rr-front*.72)/(sz+front*.42),2.))*smoothstep(front+8.,front-10.,rr)*uDrob[i].w*exp(-w*.34);
      float fz=rr*(.52/(1.+w*.10))-w*7.2; float sl=cos(fz)*ob; drob+=sl; prz+=vec2(dot(dd/max(rr,1.),PG)*.5,-dot(dd/max(rr,1.),FG))*sl*.0030*(700./odl); }
    float az=atan(d.x,d.y)*57.2958; float a1=texture(uSz,p/9.+uT*vec2(.05,.03)).b,a2=texture(uSz,p/13.-uT*vec2(.04,.055)).b; float isk=smoothstep(.62,.95,a1*a2*1.9)*smoothstep(2600.,500.,odl); bl=isk*woda.y*(.25+.75*exp(-pow((az-woda.w)/9.,2.)));
    prz*=mw;
  }
  vec2 ua=uz+prz,ub=ua; if(!ziemia){ float w=smoothstep(.30,.10,uv.y); ua.x=(ua.x-.5)*.985+.5+uDryf.x*w; ub.x=(ub.x-.5)*.985+.5+uDryf.y*w; ua.x=mix(uv.x,ua.x,w); ub.x=mix(uv.x,ub.x,w); }
  vec3 kA=texture(uA,ua).rgb,k; 
  if(uLataSila>0.){ vec2 q=(uz-uLata.xz)/(uLata.yw-uLata.xz); vec2 g=min(q,1.-q); float w=smoothstep(0.,.05,min(g.x,g.y))*uLataSila; vec3 l=texture(uLat,clamp(q,0.,1.)).rgb; kA=mix(kA,l,w*(uLata.w>0.?1.:0.)); }
  if(uPoz.y>.5&&uPoz.y<1.5&&ziemia) kA=zalej(kA,uz,prz,gd,p,odl,fg);
  kA=barwa(kA,uGrA);
  if(uIleSw.x>.5) kA+=texture(uLA,uz+prz*1.6).rgb*swiatla(uz,uSwA,int(uIleSw.x));
  k=kA;
  if(uW2.y>.5){
    vec3 kB; if(ziemia&&abs(s)<1.4){ vec2 ds=vec2(dot(kr,PG),-dot(kr,FG))*nach*.0016*(700./odl); kB=vec3(texture(uB,ub+ds).r,texture(uB,ub).g,texture(uB,ub-ds).b); } else kB=texture(uB,ub).rgb;
    if(uPoz.y>1.5&&ziemia) kB=zalej(kB,uz,prz,gd,p,odl,fg);
    kB=barwa(kB,uGrB);
    if(uIleSw.y>.5) kB+=texture(uLB,uz+prz*1.6).rgb*swiatla(uz,uSwB,int(uIleSw.y));
    k=mix(kA,kB,m);
  }
  float wyp=mix(uWy.x,uWy.y,m)*(1.-.62*smoothstep(.345,.04,uv.y)); if(wyp>0.){ float sel=uWyS.z>1.?smoothstep(uWyS.z*1.25,uWyS.z*.8,length(p-uWyS.xy)):1.; float l=dot(k,vec3(.2126,.7152,.0722)); vec3 c=mix(vec3(l),k,.42)*vec3(.46,.53,.64); k=mix(k,mix(c,k*(1.05+.22*sel),(ziemia?gd.z:0.)*(uWyS.z>1.?.30+.70*sel:1.)),wyp); }
  // cienie chmur i mgła, która płynie
  float cie=mix(uCien.x,uCien.y,m); if(ziemia&&cie>0.){ float c=smoothstep(.42,.72,szum(p/2600.+uT*vec2(.0022,.0012))*.65+szum(p/900.+uT*vec2(.0022,.0012))*.35); k*=1.-cie*c*smoothstep(9000.,2500.,odl); }
  vec3 mk=mix(uMglaA.rgb,uMglaB.rgb,m); float mg=mix(uMglaA.a,uMglaB.a,m);
  if(mg>0.){ float g; if(ziemia){ float n=szum(p/1500.+uT*vec2(.0035,.0011))*.52+szum(p/520.-uT*vec2(.0042,-.002))*.33+szum(p/170.+uT*vec2(.006,.004))*.15; float dal=smoothstep(500.,4200.,odl); n=mix(n,.56,smoothstep(1100.,3400.,odl)); g=smoothstep(.78-mg*.62,1.02-mg*.42,n+dal*mg*.42); g=max(g,mg*mg*.35); }
    else g=clamp(mg*1.15*smoothstep(.07,.265,uv.y),0.,1.); k=mix(k,mk*(.93+.14*mix(szum(p/700.-uT*.004),.5,ziemia?smoothstep(1100.,3400.,odl):0.)),clamp(g*min(mg*1.6,1.),0.,.985)); }
  // światło na dnie: promień załamuje się w wodzie i trafia w prawdziwe dno z planu batymetrycznego
  if(uDia.w>0.&&ziemia&&mw>.01){
    vec2 pf=p+(texture(uSz,p/23.+uT*vec2(.021,.013)).rg-.5)*5.; vec3 zd=refract(d,vec3(0.,0.,1.),.752); vec2 tg=zd.xy/-zd.z; float g=glebia(pf); for(int i=0;i<4;i++) g=glebia(pf+tg*g); vec2 q=pf+tg*g;
    float ee=7.; vec2 gr=vec2(glebia(q+vec2(ee,0.))-glebia(q-vec2(ee,0.)),glebia(q+vec2(0.,ee))-glebia(q-vec2(0.,ee)))/(2.*ee); vec3 nn=normalize(vec3(gr*2.6,1.)),L=vec3(uDia.xy-q,g-uDia.z); float rr=length(L); L/=rr;
    float dn=szum(q/31.)*.6+szum(q/9.)*.4; vec3 alb=mix(vec3(.62,.55,.38),vec3(.20,.34,.20),smoothstep(.45,.62,dn)); alb*=.7+.6*texture(uSz,q/4.).b;
    float I=1./(1.+pow(rr/26.,2.))*exp(-rr*.010)*exp(-g*.028); vec3 dno=alb*(max(dot(nn,L),0.)*1.25+.10)*I*4.6*uDiaK;
    vec3 a0=vec3(uDia.xy-pf,-uDia.z); float tt=max(dot(a0,zd),0.); float dm=length(a0-zd*tt); vec3 poswiata=uDiaK*(.95/(1.+pow(dm/7.,2.))+.32*exp(-dm/34.))*exp(-tt*.012);
    k+=(dno*vec3(.80,1.,.92)+poswiata)*uDia.w*mw;
  }
  // napis ułożony z odblasków na wodzie
  if(uNapis.w>0.&&ziemia){ vec2 q=p-uNapis.xy; vec2 t=vec2(dot(q,PG)/uNapis.z+.5,.5-dot(q,FG)/uNapis2.x); if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){ vec2 zn=(texture(uSz,p/37.+uT*vec2(.02,.012)).rg-.5)*vec2(.012,.05); float l=texture(uNap,t+zn).r; float a1=texture(uSz,p/6.3+uT*vec2(.045,.03)).b,a2=texture(uSz,p/8.9-uT*vec2(.03,.05)).b; float g=smoothstep(.10,.55,a1*a2*1.6); k+=mix(uIskA,uIskB,m)*l*(g*1.15+.20)*uNapis.w*mw; } }
  k+=mix(uIskA,uIskB,m)*bl*mw; k*=1.+drob*mw*.42; k+=max(drob,0.)*mw*.05*mix(uIskA,uIskB,m);
  if(mw>.01&&woda.z>0.){ float mig=texture(uSz,p/15.+uT*vec2(.03,.045)).g-.5; k+=k*k*mig*woda.z*mw*smoothstep(3500.,600.,odl); }
  // finał: wszystkie czasy naraz, jak słoje na wodzie; niebo zostaje dzisiejsze, a ostatni krąg zmywa wszystko do dziś
  if(uFin.w>0.&&ziemia){
    float rf=min(length(p-uFin.xy),HOR),g=log(1.+rf/150.)*uFinIle/log(1.+HOR/150.)+(szum(p/260.)-.5)*.10,w=uFin.z-g,j=floor(w),u=w-j;
    vec2 kf=normalize(p-uFin.xy+.01); float gz=exp(-u*u*90.)-exp(-(1.-u)*(1.-u)*90.); vec2 uf=uz+prz+vec2(dot(kf,PG)*.4,-dot(kf,FG))*gz*.004;
    vec3 kf3=j>=0.&&j<uFinIle ? texture(uSloje,vec3(uf,j)).rgb : k; float br=exp(-pow(min(u,1.-u)/.018,2.)); kf3*=1.+gz*.30; kf3+=uKraw*br*.55*smoothstep(HOR,HOR*.35,rf); kf3=mix(kf3,texture(uA,vec2(uz.x,.322)).rgb*.93,smoothstep(HOR*.16,HOR,rf)*.80); if(w<-.05) kf3=k;
    k=mix(k,kf3,uFin.w*(uW2.y>.5?1.-m:1.)); }
  // światło na zboczach fali i jasna krawędź
  if(ziemia&&uW.w>.01){ vec3 n=normalize(vec3(-nach*kr,1.)); float cs=1.+dot(n.xy,uSl.xy)*uSl.z; k*=mix(1.,clamp(cs,.32,2.1),.86); k+=pow(max(dot(n.xy,uSl.xy),0.),3.)*uKraw*.22*(.35+.65*mw); }
  if(uW2.z>0.){ float w=ziemia?s+wsk*uW2.w:(uW.z-r)/900.; float kra=exp(-pow(w/.050,2.))*.85+exp(-pow(max(w,0.)/.30,2.))*step(0.,w)*.20; k+=uKraw*kra*uW2.z*(ziemia?1.:.35); }
  k*=uJasn; k+=(texture(uSz,gl_FragCoord.xy/256.).a-.5)/210.;
  wynik=vec4(k,1.);
}`;

  const DUSZKI_W = `#version 300 es
in vec2 a; in vec2 b; in vec4 c; out vec2 vU; out vec4 vK; void main(){ vU=b; vK=c; gl_Position=vec4(a,0.,1.); }`;
  const DUSZKI = `#version 300 es
precision mediump float; in vec2 vU; in vec4 vK; out vec4 o; uniform sampler2D uAt; void main(){ vec4 t=texture(uAt,vU); o=vec4(t.rgb*vK.rgb,t.a*vK.a); }`;

  let gl, plotno, prog, pd, loc = {}, vao, vaoD, bufD, dane, ile = 0, atlas, okna = {}, W = 1, H = 1;
  const MAKS = 1400;
  const tex = {};
  const u = {                                  // wszystko, co silnik ustawia w każdej klatce
    K: [.5, .5, .33, .97], O: [0, 0, 0], T: 0, W: [0, 700, 0, 0], W2: [100, 0, 0, .1], Kraw: [1, .96, .88], Sl: [-.7, .4, 1.1],
    Drob: new Float32Array(20), WodaA: [1, .3, .3, 20], WodaB: [1, .3, .3, 20], IskA: [1, .95, .85], IskB: [1, .95, .85],
    MglaA: [.8, .8, .8, 0], MglaB: [.8, .8, .8, 0], Cien: [0, 0], SwA: new Float32Array(32), SwB: new Float32Array(32), IleSw: [0, 0],
    Dia: [0, 0, 5, 0], DiaK: [1, .92, .7], Napis: [0, 0, 100, 0], Napis2: [40, 0, 0, 0], Lata: [0, 0, 0, 0], LataSila: 0,
    Fin: [0, 700, 0, 0], FinIle: 11, Jasn: 1, Dryf: [0, 0], Poz: [0, 0, 0, 0], GrA: [1, 1, 1, 1], GrB: [1, 1, 1, 1], Wy: [0, 0], WyS: [0, 0, 0]
  };

  function program(w, f) {
    const p = gl.createProgram();
    for (const [t, z] of [[gl.VERTEX_SHADER, w], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(t); gl.shaderSource(s, z); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('program: ' + gl.getProgramInfoLog(p));
    return p;
  }
  function tekstura(zrodlo, o = {}) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const fw = o.jeden ? gl.R8 : gl.RGBA8, f = o.jeden ? gl.RED : gl.RGBA;
    if (zrodlo.dane) gl.texImage2D(gl.TEXTURE_2D, 0, fw, zrodlo.w, zrodlo.h, 0, f, gl.UNSIGNED_BYTE, zrodlo.dane);
    else gl.texImage2D(gl.TEXTURE_2D, 0, fw, f, gl.UNSIGNED_BYTE, zrodlo);
    const z = o.powtarzaj ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, z); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, z);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (o.mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  }
  function pomiary(w, h, dane3) {              // liczby zmiennoprzecinkowe: głębokość [m], woda, wyspa
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, dane3);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); return t;
  }
  const pusta = () => tekstura({ dane: new Uint8Array([0, 0, 0, 255]), w: 1, h: 1 });
  const usun = t => { if (t && t !== tex.zero) gl.deleteTexture(t); };

  function szumy() {           // szum bez szwów 256x256: r,g gładkie chmury, b drobne ziarno, a biały szum
    const n = 256, d = new Uint8Array(n * n * 4); let z = 12345; const los = () => ((z = (z * 1664525 + 1013904223) >>> 0) / 4294967296);
    const chm = okt => {
      const o = new Float32Array(n * n); let sila = 1, suma = 0;
      for (let c = okt[0]; c <= okt[1]; c *= 2) {
        const s = new Float32Array(c * c).map(los);
        for (let y = 0; y < n; y++) { const fy = y * c / n, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % c;
          for (let x = 0; x < n; x++) { const fx = x * c / n, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % c;
            o[y * n + x] += sila * ((s[y0 * c + x0] * (1 - sx) + s[y0 * c + x1] * sx) * (1 - sy) + (s[y1 * c + x0] * (1 - sx) + s[y1 * c + x1] * sx) * sy); } }
        suma += sila; sila *= .55;
      }
      let a = 9, b = -9; for (const v of o) { if (v < a) a = v; if (v > b) b = v; }
      return o.map(v => (v - a) / (b - a));
    };
    const r = chm([4, 64]), g = chm([5 * 1, 80]), b = chm([64, 128]);
    for (let i = 0; i < n * n; i++) { d[i * 4] = r[i] * 255; d[i * 4 + 1] = g[i] * 255; d[i * 4 + 2] = b[i] * 255; d[i * 4 + 3] = los() * 255; }
    return tekstura({ dane: d, w: n, h: n }, { powtarzaj: true, mip: true });
  }

  function start(el) {
    plotno = el;
    gl = el.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return false;
    zbuduj(); return true;
  }
  function zbuduj() {
    prog = program(WIERZCH, SCENA); pd = program(DUSZKI_W, DUSZKI);
    loc = {}; for (const k of ['R', 'K', 'O', 'T', 'A', 'B', 'MA', 'MB', 'LA', 'LB', 'Sz', 'Dno', 'Nap', 'Lat', 'Sloje', 'W', 'W2', 'Kraw', 'Sl', 'Drob', 'WodaA', 'WodaB', 'IskA', 'IskB', 'MglaA', 'MglaB', 'Cien', 'SwA', 'SwB', 'IleSw', 'Dia', 'DiaK', 'Napis', 'Napis2', 'Lata', 'LataSila', 'Fin', 'FinIle', 'Jasn', 'Dryf', 'Gl', 'Taf', 'Poz', 'GrA', 'GrB', 'Wy', 'WyS']) loc[k] = gl.getUniformLocation(prog, 'u' + k);
    vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const la = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
    vaoD = gl.createVertexArray(); gl.bindVertexArray(vaoD); bufD = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufD); dane = new Float32Array(MAKS * 48); gl.bufferData(gl.ARRAY_BUFFER, dane.byteLength, gl.DYNAMIC_DRAW);
    [['a', 2, 0], ['b', 2, 8], ['c', 4, 16]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(pd, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 32, o); });
    gl.bindVertexArray(null);
    tex.zero = pusta(); tex.Sz = szumy(); for (const k of ['A', 'B', 'MA', 'MB', 'LA', 'LB', 'Dno', 'Nap', 'Lat', 'Gl', 'Taf']) tex[k] = tex.zero;
    tex.Sloje = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex.Sloje); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, 4, 4, 1);
    if (atlasZrodlo) atlas = tekstura(atlasZrodlo, { mip: true });
  }
  let atlasZrodlo = null;
  function ustawAtlas(cv, o) { atlasZrodlo = cv; okna = o; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); atlas = tekstura(cv, { mip: true }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
  function sloje(w, h, n) { gl.deleteTexture(tex.Sloje); tex.Sloje = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex.Sloje); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, w, h, n); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.CLAMP_TO_EDGE); }
  function sloj(i, cv) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex.Sloje); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, cv.width, cv.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, cv); }

  function rozmiar(w, h) { if (plotno.width !== w || plotno.height !== h) { plotno.width = w; plotno.height = h; } W = w; H = h; }

  // ---- geometria po stronie JS (duszki, dotyk) ----
  const kszt = s => s < 0 ? Math.exp(-s * s * 7) : Math.exp(-s * s * 1.35 / (1 + .55 * s)) * Math.cos(s * 4.6);
  const wysFali = (x, y) => u.W[3] > .01 ? u.W[3] * kszt((u.W[2] - Math.hypot(x - u.W[0], y - u.W[1])) / u.W2[0]) : 0;
  function rzut(x, y, h = 0) {                 // punkt świata -> piksel płótna, skala [px/m], głębia
    const q = [x - u.O[0], y - u.O[1], h - H0 - u.O[2]], z = q[0] * F[0] + q[1] * F[1] + q[2] * F[2]; if (z < 5) return null;
    const uu = .5 + (q[0] * P[0] + q[1] * P[1] + q[2] * P[2]) / z / (2 * TH), vv = V0 - (q[0] * U[0] + q[1] * U[1] + q[2] * U[2]) / z / (1.5 * TH);
    return [((uu - u.K[0]) / u.K[2] + .5) * W, ((vv - u.K[1]) / u.K[3] + .5) * H, W / u.K[2] / (2 * TH) / z, z];
  }
  const obrazNaEkran = (uu, vv) => [((uu - u.K[0]) / u.K[2] + .5) * W, ((vv - u.K[1]) / u.K[3] + .5) * H];
  function naTafle(ex, ey) {                   // piksel płótna -> punkt na tafli (albo null, gdy niebo)
    const uu = u.K[0] + (ex / W - .5) * u.K[2], vv = u.K[1] + (ey / H - .5) * u.K[3], a = (uu - .5) * 2 * TH, b = (V0 - vv) * 1.5 * TH;
    const d = [F[0] + a * P[0] + b * U[0], F[1] + a * P[1] + b * U[1], F[2] + a * P[2] + b * U[2]]; if (d[2] > -.004) return null;
    const t = -(H0 + u.O[2]) / d[2]; return [u.O[0] + d[0] * t, u.O[1] + d[1] * t];
  }
  const wObrazie = (x, y) => { const z = x * F[0] + y * F[1] - H0 * F[2]; return [.5 + (x * P[0] + y * P[1] - H0 * P[2]) / z / (2 * TH), V0 - (x * U[0] + y * U[1] - H0 * U[2]) / z / (1.5 * TH)]; };
  const zObrazu = (uu, vv) => { const a = (uu - .5) * 2 * TH, b = (V0 - vv) * 1.5 * TH, d = [F[0] + a * P[0] + b * U[0], F[1] + a * P[1] + b * U[1], F[2] + a * P[2] + b * U[2]], t = -H0 / d[2]; return [d[0] * t, d[1] * t]; };

  // ---- duszki ----
  const pomin = () => { ile = 0; };             // klatka bez rysowania (przewijanie w testach)
  function duszek(nazwa, ex, ey, sw, sh, o = {}) {            // środek w pikselach płótna, rozmiar w pikselach
    if (ile >= MAKS || ex < -sw * 2 || ey < -sh * 2 || ex > W + sw * 2 || ey > H + sh * 2) return;
    const k = okna[nazwa]; if (!k) return; const a = o.a === undefined ? 1 : o.a, kol = o.kol || [1, 1, 1], dod = o.dod ? 0 : 1, c = Math.cos(o.obr || 0), s = Math.sin(o.obr || 0), lustro = o.lustro ? -1 : 1, ax = o.ax || 0, ay = o.ay || 0;
    let x0 = -.5, u0 = k[0]; if (o.lewo !== undefined) { const c = (o.lewo - ex) / sw + .5; if (c >= 1) return; if (c > 0) { x0 += c; u0 += (k[2] - k[0]) * c; } }      // lewo: na lewo od tej kolumny duszka nic nie widać (chowa się za wyspą)
    const rog = (x, y, uu, vv, i) => { const X = (x + ax) * sw * lustro, Y = (y + ay) * sh, j = (ile * 6 + i) * 8; dane[j] = (ex + X * c - Y * s) / W * 2 - 1; dane[j + 1] = 1 - (ey + X * s + Y * c) / H * 2; dane[j + 2] = uu; dane[j + 3] = vv; dane[j + 4] = kol[0] * a; dane[j + 5] = kol[1] * a; dane[j + 6] = kol[2] * a; dane[j + 7] = a * dod; };
    rog(x0, -.5, u0, k[1], 0); rog(.5, -.5, k[2], k[1], 1); rog(x0, .5, u0, k[3], 2); rog(x0, .5, u0, k[3], 3); rog(.5, -.5, k[2], k[1], 4); rog(.5, .5, k[2], k[3], 5); ile++;
  }
  function duszekS(nazwa, x, y, h, szer, wys, o = {}) {       // to samo w metrach świata
    const p = rzut(x, y, h + (o.bezFali ? 0 : wysFali(x, y))); if (!p) return null; const m = p[2] * (o.powieksz || 1); const k = Math.max(1, (o.min || 0) / (szer * m)); duszek(nazwa, p[0], p[1], szer * m * k, wys * m * k, o); return p;
  }

  function rysuj() {
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.useProgram(prog); gl.bindVertexArray(vao);
    let i = 0; for (const k of ['A', 'B', 'MA', 'MB', 'LA', 'LB', 'Sz', 'Dno', 'Nap', 'Lat', 'Gl', 'Taf']) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.uniform1i(loc[k], i++); }
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex.Sloje); gl.uniform1i(loc.Sloje, i);
    gl.uniform2f(loc.R, W, H); gl.uniform1f(loc.T, u.T); gl.uniform1f(loc.LataSila, u.LataSila); gl.uniform1f(loc.FinIle, u.FinIle); gl.uniform1f(loc.Jasn, u.Jasn);
    for (const k of ['K', 'W', 'W2', 'WodaA', 'WodaB', 'MglaA', 'MglaB', 'Dia', 'Napis', 'Napis2', 'Lata', 'Fin', 'Poz', 'GrA', 'GrB']) gl.uniform4fv(loc[k], u[k]);
    for (const k of ['O', 'Kraw', 'Sl', 'IskA', 'IskB', 'DiaK', 'WyS']) gl.uniform3fv(loc[k], u[k]);
    for (const k of ['Cien', 'IleSw', 'Dryf', 'Wy']) gl.uniform2fv(loc[k], u[k]);
    gl.uniform4fv(loc.Drob, u.Drob); gl.uniform4fv(loc.SwA, u.SwA); gl.uniform4fv(loc.SwB, u.SwB);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (ile && atlas) {
      gl.useProgram(pd); gl.bindVertexArray(vaoD); gl.bindBuffer(gl.ARRAY_BUFFER, bufD); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dane.subarray(0, ile * 48));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(gl.getUniformLocation(pd, 'uAt'), 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, ile * 6);
    }
    gl.bindVertexArray(null); ile = 0;
  }
  return { start, zbuduj, u, tex, tekstura, pomiary, pomin, usun, sloje, sloj, ustawAtlas, rozmiar, rzut, obrazNaEkran, naTafle, wObrazie, zObrazu, wysFali, duszek, duszekS, rysuj, naZiemi, PG, FG, H0, HOR, STOPIEN, get W() { return W; }, get H() { return H; }, get gl() { return gl; } };
})();
