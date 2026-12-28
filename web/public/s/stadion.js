"use strict";
// Stadion 3D di belakang halaman (WebGL2, tanpa pustaka). Hanya hiasan: tanpa file ini isi halaman tetap lengkap.
// Dua adegan: "atas" (halaman utama) dan "lapangan" (halaman laga). Kamera terbang di antaranya.
// Hemat: berhenti saat tidak terlihat, menurunkan ketajaman lalu jadi gambar diam bila perangkat lambat atau minta "kurangi gerakan".
const Stadion = {
  diam: matchMedia("(prefers-reduced-motion: reduce)"), k: null, gl: null, mode: "mati", adegan: "", skala: Math.min(devicePixelRatio || 1, 1.75),
  t: 0, w: 0, kemajuan: 0, buka: 9, cat: null, az: 0, azTuju: 0, tikus: [0, 0], arah: [0, 0], warna: null, tuju: [[.1, .25, .66], [.6, .1, .15]], sasaran: [0, 0, 1, 1], geser: null, main: null, sorak: [0, 0],          // main = bola yang bisa dimainkan (bola.js), sorak = penonton tuan rumah / tamu

  VS: `#version 300 es
in vec3 p,n;in vec2 u;in float m;uniform mat4 V;uniform vec3 C,B;uniform vec2 G;uniform float R,F,Q;out vec3 P,N;out vec2 U;flat out float I;
void main(){vec3 q=p;N=n;U=u;I=m;
  if(m==5.){q=p*R+B;N=p;}
  if(m==6.){q=mix(p,n,u.y);vec3 a=normalize(n-p),b=normalize(cross(a,C-q));q+=b*u.x*mix(1.2,17.,u.y);}
  if(m>9.5&&u.y>50.){float k=max(0.,abs(B.x)+R-abs(q.x))*step(0.,B.x*q.x);q.x+=sign(q.x)*min(k,3.)*exp(-dot(q.yz-B.yz,q.yz-B.yz)/9.);}
  P=q;gl_Position=V*vec4(q,1);
  if(m==7.)gl_Position.xy+=u*vec2(F/Q,F)*9.;
  gl_Position.xy+=G*gl_Position.w;}`,
  FS: `#version 300 es
precision highp float;in vec3 P,N;in vec2 U;flat in float I;uniform vec3 C,B,H,A;uniform float T,R;uniform vec2 M,X;uniform float Z;uniform mat3 K;uniform vec2 E;out vec4 O;
float ac(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*91.7);}
float ko(vec2 p,vec2 c,vec2 s){vec2 d=abs(p-c)-s;return max(d.x,d.y);}
vec3 pu(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
float W;float gr(float d,float l){return smoothstep(l+W,l,abs(d))*min(1.,l*2./W);}
vec3 bola(vec3 v){vec3 a=abs(v);const float F=1.618034,I=.618034;float s1=0.,s2=0.,k=0.,x;
  #define Z(c,l,j) x=dot(a,normalize(c))/l;if(x>s1){s2=s1;s1=x;k=j;}else if(x>s2)s2=x;
  Z(vec3(0,1,F),2.3274,1.)Z(vec3(F,0,1),2.3274,1.)Z(vec3(1,F,0),2.3274,1.)Z(vec3(1,1,1),2.2673,0.)Z(vec3(I,0,F),2.2673,0.)Z(vec3(F,I,0),2.2673,0.)Z(vec3(0,F,I),2.2673,0.)
  Z(vec3(-I,0,F),2.2673,0.)Z(vec3(F,-I,0),2.2673,0.)Z(vec3(0,F,-I),2.2673,0.)
  return mix(vec3(.28,.31,.4),k>.5?vec3(.04,.05,.13):vec3(.96,.97,1.),smoothstep(.0,.012,s1-s2));}
void main(){
  vec2 fu=fwidth(U),fp=fwidth(P.xz);float al=1.;float ka=dot(P.xz,X);vec3 c=vec3(0),L=mix(H,A,smoothstep(-22.,22.,ka)),v=normalize(C-P);
  if(I>8.5){if(I<9.5)c=vec3(.93,.95,1.)*(.55+.45*max(0.,dot(normalize(N),normalize(vec3(-.3,.85,.45)))));       // gawang & jaring
    else{float f=max(fu.x,fu.y);vec2 g=abs(fract(U)-.5);if(f>.45?mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),3.)>.5:max(g.x,g.y)<.44-min(f*.35,.12))discard;c=vec3(.62,.67,.78);}}
  else if(I<.5){c=vec3(.10,.115,.17)+L*.10;}
  else if(I<1.5){                                                    // tribun: kursi warna klub + penonton
    vec2 g=vec2(U.x/.95,U.y/1.05),i=floor(g);float r=ac(i),d=smoothstep(1.1,.25,max(fu.x/.95,fu.y/1.05));
    vec3 k=L*(.55+.6*r);k=mix(k,vec3(.82,.85,.95)*(.4+.6*fract(r*7.)),step(.86,r)*.75);k=mix(k,vec3(.05,.06,.1),step(r,.16)*.7);
    k=mix(L*.78+.035,k,d);k*=1.-.4*d*smoothstep(.34,.5,abs(fract(g.y)-.5));
    float j=abs(fract(U.x/15.)-.5)*15.;k=mix(k,vec3(.3,.33,.42),smoothstep(7.1-fu.x,7.1+fu.x,j)*.8);
    c=k*(1.2-U.y*.011);float so=mix(E.x,E.y,smoothstep(-22.,22.,ka));c+=(L*.55+.12)*so*max(0.,sin(T*10.+r*40.+U.x*.12))*d;c+=vec3(1.)*step(.9986-so*.012,ac(i+floor(T*2.5+r*9.)*17.))*d*1.4;}
  else if(I<2.5){float b=step(U.y,.09);c=mix(vec3(.045,.055,.1)+L*.07+.05*smoothstep(.44,.5,abs(fract(U.x/9.)-.5)),vec3(.86,.92,1.)*(.55+.45*step(.3,fract(U.x/6.))),b);}
  else if(I<3.5){float s=smoothstep(.30,.42,abs(fract(U.x/5.)-.5));c=vec3(.03,.036,.07)+L*(.12+.75*s*exp(-U.y*2.2))+vec3(.75,.6,.35)*step(.9,ac(floor(vec2(U.x/2.5,U.y*7.))))*step(.12,U.y)*.35;}
  else if(I<4.5){                                                    // lapangan
    vec2 q=P.xz;W=max(fp.x,fp.y)*1.1+1e-3;float d=ko(q,vec2(0),vec2(54,35.5)),in_=smoothstep(.4,-.4,d);
    vec3 r=mix(vec3(.045,.26,.125),vec3(.065,.345,.16),smoothstep(-W,W,sin(q.x*.5984)*2.));r=mix(vec3(.035,.13,.10),r,in_);
    r*=.72+.5*exp(-dot(q,q)/1500.);r+=H*.16*exp(-dot(q+X*34.,q+X*34.)/600.)+A*.16*exp(-dot(q-X*34.,q-X*34.)/600.);
    r*=.93+.14*ac(floor(q*5.))*smoothstep(.3,.05,W);
    vec2 s=vec2(abs(q.x),q.y);float l=gr(ko(q,vec2(0),vec2(52.5,34)),.09);l=max(l,gr(q.x,.09)*step(abs(q.y),34.));l=max(l,gr(length(q)-9.15,.09));l=max(l,smoothstep(.35,.2,length(q)));
    l=max(l,gr(ko(s,vec2(44.25,0),vec2(8.25,20.15)),.09));l=max(l,gr(ko(s,vec2(49.75,0),vec2(2.75,9.15)),.09));l=max(l,gr(length(s-vec2(41.5,0))-9.15,.09)*step(s.x,36.));
    c=mix(r,vec3(.9,.95,1.),l*.8*in_);
    float h=B.y-R,sh=length(q-B.xz)/(R*(1.+h*.02));c*=1.-.62*smoothstep(1.35,.15,sh)/(1.+h*.05);}
  else if(I<5.5){                                                    // bola
    vec3 n=normalize(N),w=pu(pu(n,normalize(vec3(.25,1,.15)),-T*.6-M.x*.6),vec3(1,0,0),.45);if(dot(K[2],K[2])>.5)w=K*n;c=bola(w);vec3 l=normalize(vec3(-.3,.85,.45));
    c*=.24+.86*max(dot(n,l),0.);float e=pow(1.-max(dot(n,v),0.),2.4);c+=e*(H*1.6*max(-dot(n.xz,X)+.2,0.)+A*1.6*max(dot(n.xz,X)+.2,0.)+vec3(.05,.2,.1)*max(-n.y,0.));c+=pow(max(dot(reflect(-l,n),v),0.),30.)*.3;}
  else if(I<6.5){float e=1.-abs(U.x);c=(mix(H,A,smoothstep(-8.,8.,dot(N.xz,X)))*.8+.18)*e*e*pow(1.-U.y,1.5)*.34;al=0.;}
  else if(I<7.5){float d=length(U);c=(vec3(1.)*exp(-d*d*70.)+(mix(H,A,smoothstep(-20.,20.,ka))*.7+.3)*exp(-d*5.)*.5)*smoothstep(1.,.6,d);al=0.;}
  else{float d=length(P.xz*vec2(.82,1.));vec2 g=floor(P.xz/6.);float r=ac(g);al=1.-smoothstep(80.,172.,d);
    c=vec3(.018,.026,.06)+L*.20*exp(-max(d-88.,0.)*.045);c+=vec3(.9,.8,.6)*step(.90,r)*smoothstep(1.1,.3,length(P.xz-(g+.5)*6.))*.55*step(104.,d);c*=al;}
  float nyala=smoothstep(0.,.35,Z*1.4-clamp(ka/130.+.5,0.,1.));if(I>5.5&&I<7.5)c*=nyala*nyala;else if(I<5.5||I>7.5)c*=mix(I>3.5&&I<4.5?.10:.16,1.,nyala);
  O=vec4(c,al);}`,

  // ---- bentuk stadion: profil tribun diputar mengikuti persegi bersudut bulat
  bentuk() {
    const D = [], lebar = 60, dalam = 42, sudut = 15, titik = (p, n, u, m) => D.push(...p, ...n, ...u, m);
    const kel = [];                                                  // titik keliling: arah keluar + jarak tempuh
    for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 14; i++) { const a = (a0 + i / 14) * Math.PI / 2; kel.push([sx * (lebar - sudut), sz * (dalam - sudut), Math.cos(a), Math.sin(a)]); }
    const di = (k, d, y) => [k[0] + k[2] * (sudut + d), y, k[1] + k[3] * (sudut + d)], n = kel.length;
    const cincin = (d0, y0, d1, y1, m, t0, t1) => {
      const g = Math.hypot(d1 - d0, y1 - y0) || 1; let s = 0;
      for (let i = 0; i < n; i++) {
        const a = kel[i], b = kel[(i + 1) % n], p = [di(a, d0, y0), di(b, d0, y0), di(b, d1, y1), di(a, d1, y1)], L = Math.hypot(...di(b, 20, 0).map((x, j) => x - di(a, 20, 0)[j])); if (L < 1e-6) continue;
        const nr = k => [-k[2] * (y1 - y0) / g, (d1 - d0) / g, -k[3] * (y1 - y0) / g], [na, nb] = [nr(a), nr(b)], q = [[p[0], na, [s, t0]], [p[1], nb, [s + L, t0]], [p[2], nb, [s + L, t1]], [p[3], na, [s, t1]]];
        for (const j of [0, 1, 2, 0, 2, 3]) titik(...q[j], m); s += L;
      }
    };
    cincin(0, 0, 0, 1.4, 0, 0, 1); cincin(.2, 1.4, 17, 9.6, 1, 0, 18.7); cincin(17, 9.6, 17, 12.2, 0, 0, 1); cincin(17, 12.2, 36, 28, 1, 20, 44.7); cincin(36, 28, 36, 30.5, 0, 0, 1);
    cincin(27, 34.6, 43, 37.4, 2, 0, 1); cincin(43, 37.4, 43, 35.6, 2, .5, 1); cincin(43, 35.6, 27, 34.1, 2, .5, 1); cincin(27, 34.1, 27, 34.6, 2, 0, .08);
    cincin(41, 35.8, 40, 0, 3, 1, 0);
    const kotak = (x, z, y, m) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) titik([a * x, y, b * z], [0, 1, 0], [a, b], m); };
    kotak(175, 175, -.15, 8); kotak(61, 43, 0, 4);
    const b = (i, j) => { const a = i / 40 * 2 * Math.PI, c = j / 24 * Math.PI; return [Math.sin(c) * Math.cos(a), Math.cos(c), Math.sin(c) * Math.sin(a)]; };
    for (let i = 0; i < 40; i++) for (let j = 0; j < 24; j++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const p = b(i + x, j + y); titik(p, p, [0, 0], 5); }
    // gawang: tiang, mistar, jaring (jaring belakang berpetak supaya bisa terdorong bola; u.y + 100 = penandanya)
    const balok = (a, b) => { for (let i = 0; i < 3; i++) for (const s of [0, 1]) { const j = (i + 1) % 3, l = (i + 2) % 3, n = [0, 0, 0]; n[i] = s ? 1 : -1; for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const p = []; p[i] = s ? b[i] : a[i]; p[j] = x ? b[j] : a[j]; p[l] = y ? b[l] : a[l]; titik(p, n, [x, y], 9); } } };
    const jala = (p, a, b, na, nb, t) => { for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const s = (i + x) / na, r = (j + y) / nb; titik(p.map((v, k) => v + a[k] * s + b[k] * r), [0, 1, 0], [s * Math.hypot(...a) / .9, r * Math.hypot(...b) / .9 + t], 10); } };
    for (const s of [-1, 1]) {
      const x = s * 52.5, u = .25; for (const z of [-9, 9]) balok([x - u, 0, z - u], [x + u, 7.25, z + u]); balok([x - u, 7 - u, -9], [x + u, 7 + u, 9]);
      jala([x + s * 6, 0, -9], [0, 0, 18], [0, 7, 0], 16, 7, 100); jala([x, 7, -9], [0, 0, 18], [s * 6, 0, 0], 1, 1, 0); for (const z of [-9, 9]) jala([x, 0, z], [s * 6, 0, 0], [0, 7, 0], 1, 1, 0);
    }
    const padat = D.length / 9;                                      // sesudah ini cahaya, digambar menyala di atas yang padat
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const p = [x * 74, 47, z * 57], q = [x * 22, 0, z * 6];
      for (const [a, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) titik(p, q, [a, t], 6);
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) titik(p, [0, 0, 0], [a, c], 7);
    }
    return [new Float32Array(D), padat];
  },

  siap() {
    if (Stadion.k) return !!Stadion.gl;
    const k = Stadion.k = document.getElementById("stadion"), gl = k?.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: "low-power" }); if (!gl) return false;
    const buat = (j, s) => { const x = gl.createShader(j); gl.shaderSource(x, s); gl.compileShader(x); return x; }, g = gl.createProgram(), sh = [buat(gl.VERTEX_SHADER, Stadion.VS), buat(gl.FRAGMENT_SHADER, Stadion.FS)];
    sh.forEach(x => gl.attachShader(g, x)); gl.linkProgram(g); if (!gl.getProgramParameter(g, gl.LINK_STATUS)) { console.warn("stadion 3D tidak didukung", ...sh.map(x => gl.getShaderInfoLog(x))); return false; }
    gl.useProgram(g); const [d, n] = Stadion.bentuk(); Stadion.n = [n, d.length / 9]; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    for (const [a, z, o] of [["p", 3, 0], ["n", 3, 12], ["u", 2, 24], ["m", 1, 32]]) { const i = gl.getAttribLocation(g, a); if (i < 0) continue; gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, z, gl.FLOAT, false, 36, o); }
    Stadion.u = Object.fromEntries([..."VCBGRFQHATMXZKE"].map(x => [x, gl.getUniformLocation(g, x)])); Stadion.gl = gl; gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    k.addEventListener("webglcontextlost", () => Stadion.gagal());
    new ResizeObserver(() => Stadion.ukur()).observe(k); addEventListener("scroll", () => Stadion.gulir(), { passive: true });
    document.addEventListener("visibilitychange", () => Stadion.jalan()); Stadion.diam.addEventListener("change", () => Stadion.jalan());
    addEventListener("pointermove", e => { if (e.pointerType === "mouse") Stadion.tikus = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; }, { passive: true });
    return true;
  },
  gagal() { Stadion.gl = null; Stadion.mode = "mati"; cancelAnimationFrame(Stadion.raf); Stadion.raf = 0; document.documentElement.classList.remove("gl"); },

  // sumber = elemen dengan warna klub (--h, --a); di dalamnya .slot menandai tempat stadion / bola
  pasang(adegan, sumber, putar = 0) {
    if (!document.documentElement.classList.contains("gl")) return;
    if (!adegan) { Stadion.main = null; Stadion.adegan = ""; document.documentElement.dataset.adegan = ""; Stadion.jalan(); return; }
    Stadion.main = null; const pertama = !Stadion.k; Stadion.sumber = sumber; Stadion.cat = null; Stadion.baruW = 0; Stadion.lihat = null; Stadion.azTuju += putar * Math.PI; document.documentElement.dataset.adegan = adegan;
    const f = () => {
      if (!Stadion.siap()) return Stadion.gagal(); const lama = Stadion.adegan; Stadion.adegan = adegan; if (!lama) { Stadion.w = adegan !== "lapangan" ? 0 : pertama ? .55 : Stadion.w; Stadion.geser = null; }
      Stadion.buka = adegan === "film" && !Stadion.sudahBuka && !Stadion.diam.matches ? 0 : adegan === "film" && lama === "film" ? Stadion.buka : 9; if (adegan === "film") Stadion.sudahBuka = true;                 // lampu menyala sekali per kunjungan
      Stadion.ukur(); Stadion.gulir(); Stadion.jalan(); if (!Stadion.raf) for (const ms of [0, 300, 1000, 2200]) setTimeout(() => { if (!Stadion.raf) { Stadion.warna = null; Stadion.baruW = 0; Stadion.gambar(0); } }, ms);
    };
    pertama ? (window.requestIdleCallback || (g => setTimeout(g, 60)))(f, { timeout: 400 }) : f();                                              // angka tampil dulu, 3D menyusul
  },
  ukur() {
    const k = Stadion.k, s = Stadion.skala; if (!k?.clientWidth || !Stadion.gl) return; const w = Math.round(k.clientWidth * s), h = Math.round(k.clientHeight * s); if (k.width !== w || k.height !== h) { k.width = w; k.height = h; }
    const r = Stadion.sumber?.querySelector(".slot")?.getBoundingClientRect(), W = k.clientWidth, H = k.clientHeight;
    const atas = Stadion.adegan === "film" ? -Stadion.sumber.querySelector(".lengket").getBoundingClientRect().top : scrollY;
    if (r?.width) Stadion.sasaran = [(r.left + r.width / 2) / W * 2 - 1, 1 - (r.top + atas + r.height / 2) / H * 2, Math.max(.12, r.height / H), Math.max(.2, r.width / W)];
    if (!Stadion.raf) Stadion.gambar(0);
  },
  gulir() {
    let y = Math.max(0, 1 - scrollY / (innerHeight * .95)), l = !!Stadion.adegan && y > 0;
    if (Stadion.adegan === "film" && Stadion.sumber?.isConnected) { const r = Stadion.sumber.getBoundingClientRect(); Stadion.kemajuan = r.height <= innerHeight + 9 ? 0 : Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight))); l = r.bottom > 0; if (l && Stadion.gl && !Stadion.raf && Stadion.lihat) Stadion.gambar(0); }
    if (Stadion.k) { Stadion.k.style.opacity = Stadion.adegan === "lapangan" ? y.toFixed(3) : ""; Stadion.k.style.translate = Stadion.adegan === "atas" ? `0 ${-scrollY}px` : ""; } if (l !== Stadion.lihat) { Stadion.lihat = l; Stadion.jalan(); } },
  rgb(v) { const n = (v.match(/[\d.]+/g) || [27, 63, 168]).slice(0, 3).map(Number); return v.startsWith("color(") ? n : n.map(x => x / 255); },
  gambar(dt) {
    const S = Stadion, { gl, k, u } = S; if (!gl || !S.adegan || !k.width) return;
    const sw = S.cat?.isConnected ? S.cat : S.sumber; if (!(S.baruW++ % 12) && sw?.isConnected) { const g = getComputedStyle(sw); S.tuju = ["--h", "--a"].map(x => { const c = S.rgb(g.getPropertyValue(x).trim()), t = Math.max(...c); return t < .5 ? c.map(y => y * .5 / Math.max(t, .08)) : c; }); }
    S.warna ??= S.tuju.map(x => [...x]); const a = 1 - Math.exp(-dt * 5); S.warna.forEach((c, i) => c.forEach((x, j) => { c[j] += (S.tuju[i][j] - x) * a; }));
    const film = S.adegan === "film", ke = film ? Math.max(0, Math.min(1, (S.kemajuan - .1) / .72)) : S.adegan === "atas" ? 0 : 1; S.buka = dt ? S.buka + dt : S.diam.matches || S.lambat ? 9 : S.buka; S.w = film ? S.w + (ke - S.w) * (dt ? 1 - Math.exp(-dt * 6) : 1) : dt ? S.w < ke ? Math.min(ke, S.w + dt / 1.7) : Math.max(ke, S.w - dt / 1.3) : ke; S.az += (S.azTuju - S.az) * (dt ? 1 - Math.exp(-dt * 3.2) : 1);
    S.arah.forEach((x, i) => { S.arah[i] += (S.tikus[i] - x) * (1 - Math.exp(-dt * 4)); }); S.geser ??= [...S.sasaran]; S.geser.forEach((x, i) => { S.geser[i] += (S.sasaran[i] - x) * (dt ? 1 - Math.exp(-dt * 4) : 1); });
    const x = S.w, e = film ? x * x * (3 - 2 * x) : x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, sb = 1 - Math.min(1, S.buka / 2.8), awal = sb ** 3, mix = (p, q, t) => p + (q - p) * t, hal = (p, q, t) => { t = Math.max(0, Math.min(1, (t - p) / (q - p))); return t * t * (3 - 2 * t); };
    const J = S.main; if (J) Bola.detik(J, dt); S.sorak.forEach((x, i) => { S.sorak[i] = dt ? x * Math.exp(-dt * .75) : 0; });
    const asp = k.width / k.height, F = 1 / Math.tan(mix(30, 50, e) * Math.PI / 360), F0 = 1 / Math.tan(15 * Math.PI / 180), [gx, gy, th, tl] = S.geser;
    const r0 = Math.max(62 * F0 / th, 100 * F0 / (asp * Math.min(tl * 1.12, 1.2))), r1 = Math.max(21, 9 / (th * .9)), r = r0 ** (1 - e) * r1 ** e * (1 + awal * .55) * (J ? 1 + (J.jarak - 1) * e : 1), el = (J ? J.naik * e : 0) + mix(film ? .66 : .6, .085, hal(film ? .3 : .45, 1, e)) + awal * .5 + S.arah[1] * mix(.05, .025, e), az = J ? Math.PI / 2 + J.putar + J.oto - S.arah[0] * .05 : Math.PI / 2 + (film ? Math.sin(Math.min(1, e * 1.0) * Math.PI) * 1.25 - awal * 1.1 : 0) + S.az * (1 - e) + mix(Math.sin(S.t * .12) * .34, Math.sin(S.t * .15) * .16 - .3, e) - S.arah[0] * mix(.12, .07, e);
    const R = mix(8.5, 1.75, e), tj = Math.max(0, S.buka - .5), pantul = film && S.buka < 4.6 ? S.jatuh(tj) : null, dasar = mix(23, 2.3, e) + Math.sin(S.t * 1.5) * mix(1, .16, e), by = pantul == null ? dasar : pantul + (dasar - pantul) * hal(2.7, 4.1, S.buka) * 1, q = J ? J.b.p : [0, by, 0], T = J ? [J.kam[0] * e, mix(8, 2.6, e) + J.kam[1] * e, J.kam[2] * e] : [0, mix(8, 2.6, e), 0], C = [T[0] + r * Math.cos(el) * Math.cos(az), T[1] + r * Math.sin(el), T[2] + r * Math.cos(el) * Math.sin(az)];
    const luar = Math.max(Math.abs(C[2]) - 42, Math.abs(C[0]) - 60) + 7; if (luar > 0) C[1] = Math.max(C[1], 4 + luar * 1.02);                    // jangan menembus tribun
    const nor = v => { const l = Math.hypot(...v); return v.map(y => y / l); }, sil = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const z = nor(C.map((y, i) => y - T[i])), sx = nor(sil([0, 1, 0], z)), sy = sil(z, sx), n = Math.max(.4, r * .02), f = 1400, p = [F / asp, F, (f + n) / (n - f), 2 * f * n / (n - f)], V = [];
    for (let i = 0; i < 3; i++) V.push(sx[i] * p[0], sy[i] * p[1], z[i] * p[2], -z[i]); V.push(-dot(sx, C) * p[0], -dot(sy, C) * p[1], -dot(z, C) * p[2] + p[3], dot(z, C));
    gl.viewport(0, 0, k.width, k.height); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u.V, false, V); gl.uniform3f(u.C, ...C); gl.uniform3f(u.B, q[0] * e, by + (q[1] - by) * e, q[2] * e); gl.uniformMatrix3fv(u.K, false, J ? J.b.m : [0, 0, 0, 0, 0, 0, 0, 0, 0]); gl.uniform2f(u.E, ...S.sorak); gl.uniform2f(u.G, gx, gy); gl.uniform1f(u.R, R); gl.uniform1f(u.F, F); gl.uniform1f(u.Q, asp); gl.uniform3f(u.H, ...S.warna[0]); gl.uniform3f(u.A, ...S.warna[1]); { const l = Math.hypot(sx[0], sx[2]); if (J) { gl.uniform2f(u.X, 1, 0); J.kanan = [sx[0] / l, sx[2] / l]; const d = Math.hypot(z[0], z[2]) || 1; J.depan = [-z[0] / d, -z[2] / d]; } else gl.uniform2f(u.X, sx[0] / l, sx[2] / l); } gl.uniform1f(u.Z, Math.max(0, Math.min(1, (S.buka - .25) / 1.9))); gl.uniform1f(u.T, S.t); gl.uniform2f(u.M, ...S.arah);
    gl.drawArrays(gl.TRIANGLES, 0, S.n[0]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, S.n[0], S.n[1] - S.n[0]); k.classList.add("tampak"); if (J) Bola.letak(J, V, [gx, gy], F, dt);
  },
  // bola jatuh dari langit lalu memantul: pantulan pertama tinggi, berikutnya makin rendah
  jatuh(t) { const g = 95, y0 = 85, R = 8.5; let t0 = Math.sqrt(2 * y0 / g); if (t < t0) return R + y0 - g * t * t / 2; t -= t0; let v = g * t0 * .62; for (let i = 0; i < 6; i++) { const T = 2 * v / g; if (t < T) return R + v * t - g * t * t / 2; t -= T; v *= .6; } return R; },
  jalan() {
    const S = Stadion, boleh = S.gl && S.adegan && S.lihat && !document.hidden && !S.diam.matches && !S.lambat; S.mode = !S.gl ? "mati" : boleh ? "gerak" : "diam";
    if (!boleh) { cancelAnimationFrame(S.raf); S.raf = 0; if (S.gl && S.adegan && S.lihat) S.gambar(0); return; } if (S.raf) return; let lama = 0, n = 0, jml = 0;
    const f = t => {
      S.raf = requestAnimationFrame(f); const d = t - lama; if (lama && d < 12) return; const dt = lama ? Math.min(d, 60) / 1000 : .016; lama = t;                           // paling banyak ~60 gambar per detik
      if (d > 0 && d < 1000 && ++n > 8) { jml += d; if (n === 48) { if (jml / 40 > 30) S.pelan(); n = jml = 0; } } S.t += dt; S.gambar(dt);
    };
    S.raf = requestAnimationFrame(f);
  },
  pelan() { const S = Stadion; if (S.skala > .8) { S.skala = S.skala > 1 ? 1 : .7; S.ukur(); } else { S.lambat = true; S.jalan(); } },
};
if (window.WebGL2RenderingContext) document.documentElement.classList.add("gl");
