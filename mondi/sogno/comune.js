/* Pezzi condivisi dalle visioni del sogno: rumore, tavolozza, maschere di passaggio. */
export const VERT = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';

export const BASE = `
precision highp float; precision highp sampler3D;
varying vec2 vUv;
uniform float uT,uAsp,uKi,uKo;
uniform sampler3D tR;
#define PI 3.14159265
float sq(float x){ return x*x; }
float h1(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
mat2 gira(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float rum(vec3 p){ return texture(tR,p).r; }
vec3 pal(float t){ return .5+.5*cos(6.28318*(t+vec3(0.,.33,.67))); }
/* maschere: negativo = dentro la visione nuova */
float mFiore(vec2 q,float k){ float r=length(q),a=atan(q.y,q.x);
  float R=k*k*1.75; float o=.5+.5*cos(a*8.+k*3.); return r-R*(.55+.45*sqrt(o)); }
float mSpira(vec2 q,float k){ float r=length(q)+1e-4,a=atan(q.y,q.x);
  return (log(r)+mix(5.2,-1.2,k)+.55*sin(a*4.+log(r)*7.))*r*.6; }
`;

/* rumore in volume che si ripete: quattro ottave già sommate, così costa una sola lettura */
export function volume(THREE) {
  const N = 64, d = new Uint8Array(N * N * N), v = new Float32Array(N * N * N);
  let amp = 0.5, seme = 20261;
  const caso = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };   // sempre la stessa luna
  for (const f of [4, 8, 16, 32]) {
    const g = new Float32Array(f * f * f).map(caso);
    const s = N / f, i0 = new Int32Array(N), i1 = new Int32Array(N), w = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = i / s, a = Math.floor(x), t = x - a; i0[i] = a % f; i1[i] = (a + 1) % f; w[i] = t * t * (3 - 2 * t); }
    let n = 0;
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) {
      const a = (i0[z] * f + i0[y]) * f, b = (i0[z] * f + i1[y]) * f, c = (i1[z] * f + i0[y]) * f, e = (i1[z] * f + i1[y]) * f, wy = w[y], wz = w[z];
      for (let x = 0; x < N; x++, n++) {
        const p = i0[x], q = i1[x], t = w[x];
        const A = g[a + p] + (g[a + q] - g[a + p]) * t, B = g[b + p] + (g[b + q] - g[b + p]) * t;
        const C = g[c + p] + (g[c + q] - g[c + p]) * t, D = g[e + p] + (g[e + q] - g[e + p]) * t;
        const U = A + (B - A) * wy, V = C + (D - C) * wy;
        v[n] += (U + (V - U) * wz) * amp;
      }
    }
    amp *= 0.5;
  }
  for (let i = 0; i < v.length; i++) d[i] = Math.max(0, Math.min(255, ((v[i] / 0.9375 - 0.5) * 1.7 + 0.5) * 255));
  const t = new THREE.Data3DTexture(d, N, N, N);
  t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.unpackAlignment = 1;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.needsUpdate = true; return t;
}
