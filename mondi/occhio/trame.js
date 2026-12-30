/* Trame dell'occhio, tutte generate all'avvio: rilievo e colore dell'iride
   (in coordinate polari), pelle, vasi, ciglia, paesaggio della retina. */

const VERT = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';

const BASE = `
varying vec2 vUv;
#define TAU 6.2831853
float h1(float n){ return fract(sin(n*12.9898+4.1)*43758.5453); }
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
/* rumore periodico in x (periodo P celle) */
float np(vec2 p,float P){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  float a=mod(i.x,P),b=mod(i.x+1.,P);
  return mix(mix(h2(vec2(a,i.y)),h2(vec2(b,i.y)),f.x),mix(h2(vec2(a,i.y+1.)),h2(vec2(b,i.y+1.)),f.x),f.y); }
float fp(vec2 p,float P){ float s=0.,k=.5; for(int i=0;i<5;i++){ s+=k*np(p,P); p*=2.; P*=2.; k*=.5; } return s; }`;

const IRIDE = `${BASE}
/* corde: fibre radiali che ondeggiano e si scavalcano */
float corde(float a,float v,float N,float seme,float lar,float onda){
  float x=a*N, k=0.; float c0=floor(x);
  for(float j=-2.;j<=2.;j++){
    float c=c0+j, id=mod(c,N)+seme*71.;
    float r1=h1(id),r2=h1(id+31.7),r3=h1(id+77.3);
    float cen=c+.5+(r1-.5)*.7+onda*(sin(v*(5.+9.*r2)+r1*TAU)*.6+sin(v*(17.+12.*r3)+r2*TAU)*.25);
    float w=lar*(.6+.8*r3)*(1.-.25*sin(v*9.+r2*6.));
    float d=abs(x-cen)/w; float al=.5+.5*r2; al*=.75+.25*sin(v*(7.+8.*r1)+r3*TAU);
    k=max(k,sqrt(max(0.,1.-d*d))*al);
  } return k; }
/* cripte: losanghe scavate fra le fibre; x = profondità, y = orlo */
vec2 cripte(float a,float v,float N,float M,float seme,float quante){
  vec2 p=vec2(a*N,v*M), i=floor(p); vec2 o=vec2(0.);
  for(float y=-1.;y<=1.;y++) for(float x=-1.;x<=1.;x++){
    vec2 c=i+vec2(x,y); vec2 id=vec2(mod(c.x,N),c.y)+seme;
    float e=h2(id); if(e>quante) continue;
    vec2 q=p-c-.5-(vec2(h2(id+3.1),h2(id+7.7))-.5)*.7;
    q.x+=sin(q.y*4.+e*40.)*.08;
    vec2 g=vec2(.30+.25*h2(id+9.),.45+.35*h2(id+5.));
    float d=pow(abs(q.x)/g.x,1.25)+pow(abs(q.y)/g.y,1.5);
    o.x=max(o.x,smoothstep(1.,.62,d)); o.y=max(o.y,smoothstep(1.5,1.03,d)*smoothstep(.75,1.,d));
  } return o; }
void main(){
  float a=vUv.x, v=vUv.y;
  float a0=a; a+=(fp(vec2(a*14.,v*3.),14.)-.48)*.017*smoothstep(0.,.35,v);
  float zig=.27+.07*(fp(vec2(a0*22.,3.),22.)-.5)*2.+.035*(abs(fract(a0*37.)*2.-1.)-.5);
  float fuori=smoothstep(zig-.03,zig+.05,v);
  float l1=corde(a,v,56.,1.,.46,.75), l2=corde(a,v,110.,2.,.44,.9), l3=corde(a,v,210.,3.,.45,.8), l4=corde(a,v,420.,4.,.46,.6), l5=corde(a,v,900.,5.,.48,.4);
  float h=max(l1*.92,max(l2*.74,l3*.55)); h=max(h,l4*.42); h=h*.86+l4*.09+l5*.05;
  float dentro=corde(a,v,150.,6.,.45,.35)*.45+corde(a,v,330.,7.,.45,.3)*.22+l5*.05;
  h=mix(dentro,h,fuori);
  /* colletto: la cresta a zig zag */
  float cr=exp(-pow((v-zig)/.045,2.)); h=max(h,cr*(.72+.35*l3)); 
  vec2 c1=cripte(a,v,34.,3.2,1.,.27), c2=cripte(a,v,64.,9.,5.,.22);
  float zona=smoothstep(zig-.02,zig+.05,v)*(1.-smoothstep(.62,.86,v));
  h=h*(1.-c1.x*.88*zona)+c1.y*.16*zona; h=h*(1.-c2.x*.65*zona)+c2.y*.07*zona;
  /* solchi concentrici */
  float s=0.; for(float i=0.;i<4.;i++){ float ce=.60+i*.095+.03*(fp(vec2(a0*9.+0.,i*7.),9.)-.5)*2.6; s=max(s,exp(-pow((v-ce)/.020,2.))*smoothstep(.45,.8,np(vec2(a0*12.,i*3.+.5),12.))); }
  h*=1.-.30*s;
  /* orlo pigmentato della pupilla, a perline */
  float per=pow(abs(sin(a0*TAU*42.+2.*np(vec2(a0*30.,1.),30.))),.6); float orlo=1.-smoothstep(.018,.045+.012*per,v);
  h=mix(h,.35+.35*per,orlo);
  h*=1.-.55*smoothstep(.86,1.,v);
#ifdef RILIEVO
  gl_FragColor=vec4(h,c1.x*zona,orlo,1.);
#else
  float m1=fp(vec2(a0*10.,v*4.+3.),10.), m2=fp(vec2(a*60.,v*2.),60.);
  vec3 ambra=mix(vec3(.42,.085,.008),vec3(.95,.36,.05),h*1.1);
  vec3 verde=mix(vec3(.004,.075,.095),vec3(.10,.52,.47),pow(h,1.3)*1.15);
  vec3 blu=mix(vec3(.006,.03,.10),vec3(.10,.30,.55),pow(h,1.4));
  float raggi=smoothstep(.0,.30,v-zig-.02-.42*pow(m2,1.6)*1.3+.10);
  vec3 c=mix(ambra,verde,raggi);
  c=mix(c,blu,smoothstep(.52,.95,v+(m1-.5)*.45));
  c=mix(c,vec3(.95,.62,.22)*(.35+h),smoothstep(.56,.72,m1)*.38*smoothstep(.2,.4,v)*(1.-smoothstep(.7,.9,v)));  /* macchie dorate */
  c=mix(c,vec3(.60,.85,.70)*h,pow(l3,6.)*.28*fuori);
  c=mix(c,vec3(.055,.012,.035),max(c1.x*.9,c2.x*.7)*zona);
  c+=vec3(.35,.12,.02)*c1.y*zona*.6;
  c=mix(c,vec3(.045,.012,.006)*(.5+per),orlo);
  c*=.35+.9*h;
  c*=1.-.93*smoothstep(.80,1.,v+(m1-.5)*.08);
  gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),1.);
#endif
}`;

const PELLE = `${BASE}
float n2p(vec2 p,float P){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=mod(i,P),b=mod(i+1.,P);
  return mix(mix(h2(a),h2(vec2(b.x,a.y)),f.x),mix(h2(vec2(a.x,b.y)),h2(b),f.x),f.y); }
float vor(vec2 p,float P){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.;
  for(float y=-1.;y<=1.;y++) for(float x=-1.;x<=1.;x++){ vec2 g=vec2(x,y), id=mod(i+g,P); vec2 o=vec2(h2(id+.3),h2(id+5.9)); float d=length(g+o-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; }
  return b-a; }
float alt(vec2 u){
  vec2 w=u+.02*vec2(n2p(u*8.,8.),n2p(u*8.+3.,8.));
  float c=smoothstep(0.,.35,vor(w*vec2(26.,38.),2600.+0.)); 
  float g=smoothstep(0.,.3,vor(w*13.,13.));
  float r=n2p(u*vec2(3.,24.)+n2p(u*4.,4.)*vec2(0.,2.),24.);
  return c*.35+g*.3+r*.35+n2p(u*90.,90.)*.12; }
void main(){ vec2 e=vec2(1./1024.,0.); float h=alt(vUv);
  float m=n2p(vUv*5.,5.)*.6+n2p(vUv*17.,17.)*.4;
  gl_FragColor=vec4(h,(alt(vUv+e)-h)*18.,(alt(vUv+e.yx)-h)*18.,m); }`;

function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

/* vasi: alberi che si assottigliano verso l'alto, ripetibili sui due assi */
function vasi(n) {
  const [c, g] = tela(n, n); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.lineCap = 'round';
  const tratto = (x0, y0, x1, y1, w, l) => {
    g.lineWidth = w; g.strokeStyle = `rgba(255,255,255,${l})`;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const X = i * n, Y = j * n;
      if (Math.max(x0, x1) + X < -9 || Math.min(x0, x1) + X > n + 9 || Math.max(y0, y1) + Y < -9 || Math.min(y0, y1) + Y > n + 9) continue;
      g.beginPath(); g.moveTo(x0 + X, y0 + Y); g.lineTo(x1 + X, y1 + Y); g.stroke();
    }
  };
  const ramo = (x, y, d, w, vita) => {
    let piega = 0;
    while (vita-- > 0 && w > 0.45) {
      piega = piega * 0.82 + (Math.random() - 0.5) * 0.34; d += piega; d += (Math.PI / 2 - d) * 0.05;
      const L = 5 + w * 1.1, X = x + Math.cos(d) * L, Y = y - Math.sin(d) * L;
      x = ((x % n) + n) % n; y = ((y % n) + n) % n;
      const X2 = x + Math.cos(d) * L, Y2 = y - Math.sin(d) * L;
      tratto(x, y, X2, Y2, w, Math.min(1, 0.32 + w * 0.13)); x = X2; y = Y2; w *= 0.991;
      if (Math.random() < 0.085) { const v = Math.random() < 0.5 ? 1 : -1; ramo(x, y, d + v * (0.5 + Math.random() * 0.5), w * (0.45 + Math.random() * 0.3), 14 + Math.random() * 50); w *= 0.88; d -= v * 0.18; }
    }
  };
  for (let i = 0; i < 9; i++) ramo((i + Math.random() * 0.8) / 9 * n, Math.random() * n, Math.PI / 2, 4 + Math.random() * 5.5, 150);
  for (let i = 0; i < 26; i++) ramo(Math.random() * n, Math.random() * n, Math.random() * 6.3, 0.9 + Math.random() * 0.9, 60);
  return c;
}

/* ciglia: radice in basso, punta in alto; x copre da -2,8 a 2,8 raggi di iride */
function ciglia(w, h) {
  const [c, g] = tela(w, h); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
  const u = w / 5.6;
  for (let giro = 0; giro < 2; giro++) for (let x = -2.7; x < 2.7; x += 0.036 + Math.random() * 0.03) {
    const ciuffo = Math.round(x / 0.17) * 0.17, L = h * (0.5 + 0.42 * Math.random()) * (1 - 0.35 * Math.pow(Math.abs(x) / 2.8, 2)) * (giro ? 0.62 : 1);
    const x0 = (x + 2.8) * u, y0 = h, dx = ((ciuffo - x) * 0.55 + x * 0.3 + (Math.random() - 0.5) * 0.12) * u, x1 = x0 + dx, y1 = h - L;
    const cx = x0 + dx * 0.15, cy = h - L * 0.55, r = u * (0.0105 + Math.random() * 0.006);
    g.beginPath(); g.moveTo(x0 - r, y0); g.quadraticCurveTo(cx - r * 0.9, cy, x1, y1); g.quadraticCurveTo(cx + r * 0.9, cy, x0 + r, y0); g.fill();
  }
  return c;
}

/* ciò che l'occhio vede: un tramonto sul mare, un albero, una persona */
function paesaggio(w, h) {
  const [c, g] = tela(w, h), or = h * 0.62;
  let f = g.createLinearGradient(0, 0, 0, or);
  f.addColorStop(0, '#3a35c8'); f.addColorStop(0.35, '#7a2aa8'); f.addColorStop(0.68, '#ff4f5e'); f.addColorStop(1, '#ffb23e'); g.fillStyle = f; g.fillRect(0, 0, w, or);
  f = g.createLinearGradient(0, or, 0, h); f.addColorStop(0, '#ff8a4a'); f.addColorStop(0.25, '#1f8f9e'); f.addColorStop(1, '#062a66'); g.fillStyle = f; g.fillRect(0, or, w, h);
  const sx = w * 0.60, sy = or - h * 0.13;
  f = g.createRadialGradient(sx, sy, 0, sx, sy, h * 0.42); f.addColorStop(0, 'rgba(255,240,190,.95)'); f.addColorStop(0.3, 'rgba(255,190,90,.6)'); f.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = f; g.fillRect(0, 0, w, or);
  g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(sx, sy, h * 0.115, 0, 7); g.fill();
  for (let i = 0; i < 26; i++) { const y = or + 2 + i * (h - or) / 27, l = w * (0.04 + 0.05 * Math.random() + i * 0.002); g.fillStyle = `rgba(255,${215 - i * 3},${150 - i * 3},${0.95 - i * 0.026})`; g.fillRect(sx - l + (Math.random() - 0.5) * 12, y, l * 2, 2); }
  g.fillStyle = '#2a1a5c'; g.beginPath(); g.moveTo(0, h * 0.60); g.bezierCurveTo(w * 0.2, h * 0.58, w * 0.36, h * 0.74, w * 0.5, h * 0.86); g.lineTo(w * 0.56, h); g.lineTo(0, h); g.fill();
  /* albero */
  const ramo = (x, y, d, L, s) => {
    const X = x + Math.cos(d) * L, Y = y - Math.sin(d) * L; g.lineWidth = s; g.strokeStyle = '#000'; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke();
    if (s < 2) { g.beginPath(); g.arc(X, Y, h * (0.020 + 0.022 * Math.random()), 0, 7); g.fill(); return; }
    for (const k of [-0.52, 0.04, 0.5]) ramo(X, Y, d + k + (Math.random() - 0.5) * 0.25, L * (0.62 + Math.random() * 0.16), s * 0.58);
  };
  ramo(w * 0.27, h * 0.68, 1.6, h * 0.17, h * 0.042); g.fillStyle = '#000';
  /* persona */
  const px = w * 0.42, py = h * 0.84, a = h * 0.36;
  g.beginPath(); g.arc(px, py - a, a * 0.115, 0, 7); g.fill(); g.lineWidth = a * 0.19; g.beginPath(); g.moveTo(px, py - a * 0.75); g.lineTo(px, py - a * 0.42); g.stroke();
  g.lineWidth = a * 0.09; g.beginPath(); g.moveTo(px - a * 0.03, py - a * 0.42); g.lineTo(px - a * 0.11, py + 4); g.moveTo(px + a * 0.03, py - a * 0.42); g.lineTo(px + a * 0.12, py + 4); g.moveTo(px, py - a * 0.78); g.lineTo(px + a * 0.24, py - a * 0.5); g.moveTo(px, py - a * 0.78); g.lineTo(px - a * 0.22, py - a * 0.48); g.stroke();
  return g.getImageData(0, 0, w, h).data;
}

export function trame(THREE, r, telefono) {
  const scena = new THREE.Scene(), cam = new THREE.Camera(), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(geo); quad.frustumCulled = false; scena.add(quad);
  const cuoci = (frag, w, h, tipo, ripT, def = {}) => {
    const b = new THREE.WebGLRenderTarget(w, h, { type: tipo, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: ripT });
    b.texture.anisotropy = 4;
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, defines: def, depthTest: false, depthWrite: false });
    quad.material = m; const prima = r.getRenderTarget(); r.setRenderTarget(b); r.render(scena, cam); r.setRenderTarget(prima); m.dispose(); return b;
  };
  const L = telefono ? 2048 : 4096;
  const rilievo = cuoci(IRIDE, L, 1024, THREE.HalfFloatType, THREE.MirroredRepeatWrapping, { RILIEVO: 1 });
  const colore = cuoci(IRIDE, L, 1024, THREE.UnsignedByteType, THREE.MirroredRepeatWrapping);
  const pelle = cuoci(PELLE, 1024, 1024, THREE.HalfFloatType, THREE.RepeatWrapping);
  geo.dispose();
  const daTela = (c, rip) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = rip ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t; };
  const tVasi = daTela(vasi(1024), true), tCiglia = daTela(ciglia(2048, 512), false);
  return { rilievo: rilievo.texture, colore: colore.texture, pelle: pelle.texture, vasi: tVasi, ciglia: tCiglia, larga: L, paesaggio,
    libera() { [rilievo, colore, pelle, tVasi, tCiglia].forEach((x) => x.dispose()); } };
}
