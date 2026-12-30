/* Il volto: carica la mappa scolpita e ne ricava trame, punti e pezzi di shader. */
import dati, { MAX } from './mappa-volto.js';
import { LARGO as W, ALTO as H, TESTA, raggioDi, GLSL_MAPPA } from './mappa.js';

const respira = () => new Promise((r) => setTimeout(r, 0));

export async function caricaVolto(THREE) {
  const zip = Uint8Array.from(atob(dati), (c) => c.charCodeAt(0));
  const b = new Uint8Array(await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = W * H;
  const sedici = (da) => { const o = new Uint16Array(n); for (let i = 0; i < n; i++) { const z = (b[da + i] << 8) | b[da + n + i], v = (z >> 1) ^ -(z & 1); o[i] = ((i % W ? o[i - 1] : i ? o[i - W] : 0) + v) & 65535; } return o; };
  const otto = (k) => { const o = new Uint8Array(n), d = (4 + k) * n; for (let i = 0; i < n; i++) o[i] = ((i % W ? o[i - 1] : 0) + b[d + i]) & 255; return o; };
  const ra = sedici(0), dc = sedici(2 * n), rc = ra.map((v, i) => (v + dc[i]) & 65535);
  const [ao, lab, sop, cap, occ] = [0, 1, 2, 3, 4].map(otto);
  await respira();

  /* posizioni e normali, a occhi aperti e chiusi */
  const D = new Float32Array(n * 3), O = new Float32Array(n * 3); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const [o, d] = raggioDi(x, y); O.set(o, i * 3); D.set(d, i * 3); }
  await respira();
  const pos = (r) => { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const m = r[i] / 65535 * MAX; for (let k = 0; k < 3; k++) p[i * 3 + k] = O[i * 3 + k] + D[i * 3 + k] * m; } return p; };
  const mezza = THREE.DataUtils.toHalfFloat;
  const norm = (p) => { const o = new Uint16Array(n * 4), uno = mezza(1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, a = (x < W - 1 ? i + 1 : i) * 3, c = (x ? i - 1 : i) * 3, e = (y < H - 1 && y !== TESTA - 1 ? i + W : i) * 3, f = (y && y !== TESTA ? i - W : i) * 3;
      let ax = p[a] - p[c], ay = p[a + 1] - p[c + 1], az = p[a + 2] - p[c + 2]; const bx = p[e] - p[f], by = p[e + 1] - p[f + 1], bz = p[e + 2] - p[f + 2];
      if (!x) { ay = 0; az = 0; }
      let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const l = Math.hypot(nx, ny, nz) || 1;
      o[i * 4] = mezza(nx / l); o[i * 4 + 1] = mezza(ny / l); o[i * 4 + 2] = mezza(nz / l); o[i * 4 + 3] = uno;
    } return o; };
  const pa = pos(ra), na = norm(pa); await respira(); const nc = norm(pos(rc)); await respira();
  const R = new Uint16Array(n * 4), M = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { R[i * 4] = mezza(ra[i] / 65535 * MAX); R[i * 4 + 1] = mezza(rc[i] / 65535 * MAX); R[i * 4 + 2] = mezza(ao[i] / 255); R[i * 4 + 3] = mezza(occ[i] / 255); M[i * 4] = cap[i]; M[i * 4 + 1] = lab[i]; M[i * 4 + 2] = sop[i]; M[i * 4 + 3] = occ[i]; }
  const tr = (d, tipo) => { const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, tipo); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const trame = { tR: { value: tr(R, THREE.HalfFloatType) }, tNa: { value: tr(na, THREE.HalfFloatType) }, tNc: { value: tr(nc, THREE.HalfFloatType) }, tM: { value: tr(M, THREE.UnsignedByteType) } };
  await respira();

  /* griglia: s.x da -1 (nuca, destra) a 1, s.y dalla cima al fondo */
  const griglia = (nx, ny) => {
    const g = new THREE.BufferGeometry(), nc = 14, a = new Float32Array((nx + 1) * (ny + 1 + nc + 1) * 3), ix = [];
    for (let y = 0, i = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { a[i++] = x / nx * 2 - 1; a[i++] = y / ny; a[i++] = 0; }
    for (let y = 0, i = (nx + 1) * (ny + 1) * 3; y <= nc; y++) for (let x = 0; x <= nx; x++) { a[i++] = x / nx * 2 - 1; a[i++] = 1.0008 + y / nc * 0.1484; a[i++] = 0; }
    for (let y = 0; y < ny + 1 + nc; y++) if (y !== ny) for (let x = 0; x < nx; x++) { const i = y * (nx + 1) + x, j = i + nx + 1; ix.push(i, j, i + 1, i + 1, j, j + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(ix); return g;
  };

  /* punti sparsi sulla pelle, più fitti dove il volto parla */
  const punti = (quanti) => {
    const cum = new Float64Array(n); let tot = 0;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      if (x && y && x < W - 1 && y < H - 1 && y !== TESTA && y !== TESTA - 1) {
        const a = i * 3, dx = Math.hypot(pa[a + 3] - pa[a - 3], pa[a + 4] - pa[a - 2], pa[a + 5] - pa[a - 1]), dy = Math.hypot(pa[a + W * 3] - pa[a - W * 3], pa[a + W * 3 + 1] - pa[a - W * 3 + 1], pa[a + W * 3 + 2] - pa[a - W * 3 + 2]);
        const X = pa[a], Y = pa[a + 1], Z = pa[a + 2]; let p = Math.min(dx, 0.5) * Math.min(dy, 0.5);
        p *= Y < -19 ? 0 : Z < -9 ? 0.4 : 1; p *= 1 + 1.8 * Math.exp(-((X - 3.2) ** 2 / 4 + Y * Y / 3)) + 1.6 * Math.exp(-(X * X / 7 + (Y + 7.1) ** 2 / 2.5)) + 0.8 * Math.exp(-(X * X / 5 + (Y + 3.5) ** 2 / 8)) + sop[i] / 255 * 2.2;
        if (occ[i] === 255) p *= 0.12; tot += p;
      } cum[i] = tot;
    }
    const a = new Float32Array(quanti * 3), c = new Float32Array(quanti * 2);
    for (let k = 0; k < quanti; k++) {
      const v = Math.random() * tot; let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < v ? (lo = m + 1) : (hi = m); }
      a[k * 3] = ((lo % W) + Math.random()) / W * (Math.random() < 0.5 ? -1 : 1); a[k * 3 + 1] = (Math.floor(lo / W) + Math.random()) / TESTA; a[k * 3 + 2] = Math.random(); c[k * 2] = Math.random(); c[k * 2 + 1] = Math.random();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('caso', new THREE.BufferAttribute(c, 2)); return g;
  };
  return { trame, griglia, punti };
}

/* ---- pezzi di shader ---- */

export const RUMORE = `
float ca1(float n){ return fract(sin(n)*43758.5453); }
float ca3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ru3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(ca3(i),ca3(i+vec3(1,0,0)),f.x),mix(ca3(i+vec3(0,1,0)),ca3(i+vec3(1,1,0)),f.x),f.y),mix(mix(ca3(i+vec3(0,0,1)),ca3(i+vec3(1,0,1)),f.x),mix(ca3(i+vec3(0,1,1)),ca3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;

export const V_VOLTO = `
uniform sampler2D tR,tNa,tNc,tM;
${GLSL_MAPPA}
/* posizione del volto: s sulla mappa, ciglia = quanto sono chiusi gli occhi; w dice se qui c'è la palpebra */
vec3 puntoVolto(vec2 s,float ciglia,out float w){
  vec2 m=tm(s); vec4 r=texture2D(tR,m); vec3 d,o; raggioMappa(vec2(abs(s.x),s.y),o,d); vec3 a=o+d*r.x;
  float riga=mix(.8,-.85,ciglia)+.09*(a.x-3.2)*(a.x-3.2); w=smoothstep(riga-.07,riga+.07,a.y);
  a=o+d*mix(r.x,r.y,w); if(s.x<0.) a.x=-a.x; return a; }
vec3 normaleVolto(vec2 s,float w){ vec2 m=tm(s); vec3 n=normalize(mix(texture2D(tNa,m).xyz,texture2D(tNc,m).xyz,w)); if(s.x<0.) n.x=-n.x; return n; }
/* un volto vero non è simmetrico */
vec3 storto(vec3 p){ float f=smoothstep(-13.,-9.,p.y); p.y+=f*(.035*p.x*exp(-(p.y-2.)*(p.y-2.)/9.)-.025*p.x*exp(-(p.y+7.2)*(p.y+7.2)/2.)); p.x+=f*(.10*exp(-(p.y+4.)*(p.y+4.)/5.)-.06*exp(-(p.y+10.)*(p.y+10.)/6.)); return p; }
/* età e proporzioni: mandibola, lunghezza, cranio, guance */
vec3 varia(vec3 p,vec4 a){ float g=smoothstep(-2.,-9.,p.y)*smoothstep(-19.,-11.,p.y); p.x*=1.+a.x*g; p.y+=a.y*min(0.,p.y+1.5)*step(-12.,p.y)+a.y*step(p.y,-12.)*-10.5;
  p.xy*=vec2(1.+a.z*.5*smoothstep(1.,8.,p.y),1.+a.z*smoothstep(1.5,9.,p.y)); vec2 q=vec2(abs(p.x)-4.7,p.y+4.8); float c=exp(-dot(q,q)/5.)*step(-9.,p.z); p.x-=sign(p.x)*a.w*c; p.z-=a.w*c*.8; return p; }
`;

export const F_VOLTO = `
vec2 tm(vec2 s){ return vec2(abs(s.x),s.y*${(TESTA / H).toFixed(6)}); }
uniform sampler2D tR,tNa,tNc,tM;
vec3 normaleVolto(vec2 s,float w){ vec2 m=tm(s); vec3 n=normalize(mix(texture2D(tNa,m).xyz,texture2D(tNc,m).xyz,w)); if(s.x<0.) n.x=-n.x; return n; }
/* occhio: p nello spazio del volto, g direzione dello sguardo; torna colore (rgb) e lucido (a) */
vec4 occhio(vec3 p,vec3 g,vec3 iride,float pup){
  vec3 q=(p-vec3(p.x<0.?-3.2:3.2,0.,-1.76))/1.29; float r=length(q-g*dot(q,g)); vec3 e1=normalize(cross(vec3(0,1,0),g)),e2=cross(g,e1); float an=atan(dot(q,e2),dot(q,e1));
  float fib=.55+.45*sin(an*23.+3.*sin(an*7.)+r*9.)*sin(an*41.+1.7); float R=.47;
  vec3 scl=vec3(.55,.53,.54)*(1.-.25*smoothstep(.75,1.,abs(q.x)));
  vec3 ir=iride*(.35+1.1*fib*smoothstep(R,.16,r)+.7*smoothstep(.30,.18,r)); ir*=1.-.85*smoothstep(R-.10,R-.005,r); ir*=smoothstep(pup-.015,pup+.02,r);
  vec3 c=mix(ir,scl,smoothstep(R-.02,R+.03,r)); c*=1.-.62*smoothstep(-.02,.5,q.y+.12*q.x*q.x); return vec4(c,1.-smoothstep(R-.05,R+.05,r)*.6); }
`;
